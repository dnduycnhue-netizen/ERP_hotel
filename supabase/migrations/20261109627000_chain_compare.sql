-- ============================================================================
-- Q342 — So sánh chéo các khách sạn (08-REPORTS-ALERTS, P2)
--   Một bảng, mỗi khách sạn một dòng, cùng kỳ: công suất phòng, doanh thu F&B, % giá vốn lý thuyết,
--   % giá vốn ước tính thực tế (kèm AvT), mua hàng, hủy hàng, mua hàng trên phòng bán, cảnh báo đỏ chưa xử lý.
--   Chỉ ĐỌC. Quyền mới chain.compare.view kiểm TỪNG khách sạn: người dùng chỉ thấy các khách sạn mà họ có quyền này.
--   Không có quyền ở khách sạn nào → ERR_FORBIDDEN:chain.compare.view.
-- ============================================================================

insert into public.permissions (code, module, name_vi, description_vi, risk_level, sort_order)
values
  ('chain.compare.view', 'Báo cáo', 'So sánh chéo các khách sạn',
   'Xem bảng so sánh chỉ số vận hành (công suất, giá vốn F&B, mua hàng, hủy hàng, cảnh báo) giữa các khách sạn được cấp quyền.',
   'sensitive', 1400)
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_code)
select r.id, g.code
from public.roles r
join (values
  ('owner', 'chain.compare.view'), ('sm_owner', 'chain.compare.view'),
  ('internal_audit', 'chain.compare.view'), ('chief_accountant', 'chain.compare.view'),
  ('cost_controller', 'chain.compare.view'), ('gm', 'chain.compare.view'),
  ('sm_manager', 'chain.compare.view')
) as g(role_code, code) on g.role_code = r.code
where r.is_system
on conflict do nothing;

create or replace function public.chain_compare(p_from date, p_to date)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_rows jsonb := '[]'::jsonb;
  v_prop record;
  v_fnb jsonb;
  v_rooms_avail bigint;
  v_rooms_sold bigint;
  v_purchase numeric;
  v_waste numeric;
  v_red bigint;
  v_rev numeric;
  v_cost numeric;
  v_est numeric;
  v_n integer := 0;
  t_rev numeric := 0; t_cost numeric := 0; t_est numeric := 0;
  t_avail bigint := 0; t_sold bigint := 0; t_purchase numeric := 0; t_waste numeric := 0; t_red bigint := 0;
  v_rev_known numeric;
  t_rev_known numeric := 0;
begin
  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:chain.compare.view';
  end if;
  if p_from is null or p_to is null or p_from > p_to or p_to - p_from > 366 then
    raise exception 'ERR_INVALID_VALUE';
  end if;

  for v_prop in
    select p.id, p.code, p.name
    from public.properties p
    where p.id in (select public.my_property_ids())
      and public.has_perm(p.id, 'chain.compare.view')
    order by p.code
  loop
    v_n := v_n + 1;
    v_fnb := public._fnb_flash_range(v_prop.id, p_from, p_to);
    v_rev := coalesce((v_fnb ->> 'revenue')::numeric, 0);
    v_cost := coalesce((v_fnb ->> 'cost')::numeric, 0);
    v_est := coalesce((v_fnb ->> 'est_actual_cost')::numeric, 0);
    -- doanh thu của các dòng đã biết giá vốn = cost / cost_pct (khi có); dùng để gộp % toàn chuỗi đúng mẫu số
    v_rev_known := case when (v_fnb ->> 'cost_pct')::numeric > 0
      then round(v_cost / ((v_fnb ->> 'cost_pct')::numeric / 100), 2) else v_rev end;

    select coalesce(sum(rooms_available), 0), coalesce(sum(rooms_sold), 0)
      into v_rooms_avail, v_rooms_sold
    from public.pms_daily_stats
    where property_id = v_prop.id and business_date between p_from and p_to;

    select coalesce(sum(g.total_amount), 0) into v_purchase
    from public.goods_receipts g
    where g.property_id = v_prop.id and g.status = 'posted'
      and (g.received_at at time zone 'Asia/Ho_Chi_Minh')::date between p_from and p_to;

    select coalesce(sum(l.qty_stock * l.unit_cost), 0) into v_waste
    from public.waste_reports wr
    join public.waste_report_lines l on l.waste_report_id = wr.id
    where wr.property_id = v_prop.id and wr.status = 'posted'
      and wr.business_date between p_from and p_to;

    select count(*) into v_red
    from public.alerts a
    where a.property_id = v_prop.id and a.severity = 'red' and a.ack_at is null;

    t_rev := t_rev + v_rev; t_cost := t_cost + v_cost; t_est := t_est + v_est; t_rev_known := t_rev_known + v_rev_known;
    t_avail := t_avail + v_rooms_avail; t_sold := t_sold + v_rooms_sold;
    t_purchase := t_purchase + v_purchase; t_waste := t_waste + v_waste; t_red := t_red + v_red;

    v_rows := v_rows || jsonb_build_array(jsonb_build_object(
      'property_id', v_prop.id, 'code', v_prop.code, 'name', v_prop.name,
      'rooms_available', v_rooms_avail, 'rooms_sold', v_rooms_sold,
      'occupancy_pct', case when v_rooms_avail > 0 then round(v_rooms_sold::numeric / v_rooms_avail * 100, 1) end,
      'fnb_revenue', v_rev, 'fnb_cost', v_cost,
      'fnb_cost_pct', v_fnb -> 'cost_pct', 'fnb_est_actual_pct', v_fnb -> 'est_actual_pct',
      'avt_net', coalesce((v_fnb ->> 'avt_net')::numeric, 0),
      'fnb_unknown_lines', coalesce((v_fnb ->> 'unknown_lines')::integer, 0),
      'purchase', v_purchase, 'waste', v_waste,
      'waste_pct_of_fnb', case when v_rev > 0 then round(v_waste / v_rev * 100, 1) end,
      'purchase_per_room_sold', case when v_rooms_sold > 0 then round(v_purchase / v_rooms_sold, 0) end,
      'red_alerts_unacked', v_red));
  end loop;

  if v_n = 0 then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:chain.compare.view';
  end if;

  return jsonb_build_object('ok', true, 'from', p_from, 'to', p_to,
    'rows', v_rows,
    'totals', jsonb_build_object(
      'properties', v_n,
      'rooms_available', t_avail, 'rooms_sold', t_sold,
      'occupancy_pct', case when t_avail > 0 then round(t_sold::numeric / t_avail * 100, 1) end,
      'fnb_revenue', t_rev, 'fnb_cost', t_cost,
      'fnb_cost_pct', case when t_rev_known > 0 then round(t_cost / t_rev_known * 100, 1) end,
      'fnb_est_actual_pct', case when t_rev_known > 0 then round(t_est / t_rev_known * 100, 1) end,
      'purchase', t_purchase, 'waste', t_waste,
      'waste_pct_of_fnb', case when t_rev > 0 then round(t_waste / t_rev * 100, 1) end,
      'purchase_per_room_sold', case when t_sold > 0 then round(t_purchase / t_sold, 0) end,
      'red_alerts_unacked', t_red));
end;
$$;
revoke all on function public.chain_compare(date, date) from public, anon, authenticated;
grant execute on function public.chain_compare(date, date) to authenticated;
