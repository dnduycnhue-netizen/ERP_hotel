-- ============================================================================
-- Q334 — AvT hằng ngày (Thực tế so với Lý thuyết) bằng tiền (M06f)
--   Gộp chênh lệch của kiểm kê cuối ngày Key Items (Q324) và cân rượu (Q310) trong một ngày,
--   quy ra tiền theo giá vốn bình quân (item_costs): chênh dương = dùng nhiều hơn lý thuyết (hao hụt).
--   * Báo cáo theo ngày + xu hướng N ngày; chỉ ĐỌC, không đổi dữ liệu.
--   * Cảnh báo AVT_DAILY (đỏ) khi tổng hao hụt của ngày hôm qua ≥ ngưỡng của luật AVT_DAILY
--     (mặc định 2.000.000 đ) — chỉ khi luật đang BẬT (admin bật theo Q100).
--   * Quyền: avt.view.
-- ============================================================================

insert into public.permissions (code, module, name_vi, description_vi, risk_level, sort_order)
values
  ('avt.view', 'Nhà hàng', 'Xem AvT hằng ngày',
   'Xem tổng chênh lệch thực tế so với lý thuyết (Key Items, cân rượu) theo ngày, quy ra tiền.', 'sensitive', 393)
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_code)
select r.id, g.code
from public.roles r
join (values
  ('gm', 'avt.view'), ('owner', 'avt.view'), ('cost_controller', 'avt.view'),
  ('internal_audit', 'avt.view'), ('sm_manager', 'avt.view'), ('sm_owner', 'avt.view')
) as g(role_code, code) on g.role_code = r.code
where r.is_system
on conflict do nothing;

-- Dòng chênh lệch của các phiếu đã nộp (không phải mốc gốc, không hủy) trong khoảng ngày.
create or replace function public._avt_lines_range(p_property uuid, p_from date, p_to date)
returns table (
  business_date date, source text, session_id uuid, warehouse_id uuid, warehouse_name text,
  item_id uuid, item_code text, item_name text, uom text,
  variance numeric, theoretical numeric, actual numeric, over_threshold boolean,
  unit_cost numeric, value numeric, reason_code text
)
language sql stable security definer set search_path = public, auth, pg_temp
as $$
  with prop as (select legal_entity_id from public.properties where id = p_property)
  select s.business_date, 'keyitem'::text, s.id, s.warehouse_id, w.name,
    l.item_id, i.code, i.name, i.stock_uom,
    l.variance_qty, l.theoretical_qty, l.actual_qty, l.over_threshold,
    c.avg_cost,
    case when c.avg_cost is not null then round(l.variance_qty * c.avg_cost, 2) end,
    l.reason_code
  from public.keyitem_count_sessions s
  join public.keyitem_count_lines l on l.session_id = s.id
  join public.items i on i.id = l.item_id
  join public.warehouses w on w.id = s.warehouse_id
  left join public.item_costs c on c.item_id = l.item_id
    and c.legal_entity_id = (select legal_entity_id from prop)
  where s.property_id = p_property and s.status = 'submitted' and not s.is_baseline
    and s.business_date between p_from and p_to and l.variance_qty is not null
  union all
  select s.business_date, 'spirit'::text, s.id, s.warehouse_id, w.name,
    l.item_id, i.code, i.name, 'ml'::text,
    l.variance_ml, l.theoretical_ml, l.actual_ml, l.over_threshold,
    case when i.stock_to_recipe > 0 then round(c.avg_cost / i.stock_to_recipe, 6) end,
    case when c.avg_cost is not null and i.stock_to_recipe > 0
      then round(l.variance_ml * c.avg_cost / i.stock_to_recipe, 2) end,
    null::text
  from public.spirit_weigh_sessions s
  join public.spirit_weigh_lines l on l.session_id = s.id
  join public.items i on i.id = l.item_id
  join public.warehouses w on w.id = s.warehouse_id
  left join public.item_costs c on c.item_id = l.item_id
    and c.legal_entity_id = (select legal_entity_id from prop)
  where s.property_id = p_property and s.status = 'submitted' and not s.is_baseline
    and s.business_date between p_from and p_to and l.variance_ml is not null
$$;
revoke all on function public._avt_lines_range(uuid, date, date) from public, anon, authenticated;

-- AvT một ngày: dòng chi tiết + tổng.
create or replace function public.avt_daily(p_property uuid, p_date date default null)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_date date := coalesce(p_date, (now() at time zone 'Asia/Ho_Chi_Minh')::date - 1);
  v_rows jsonb;
  v_loss numeric;
  v_gain numeric;
  v_over integer;
  v_unknown integer;
  v_n integer;
begin
  perform public.require_perm(p_property, 'avt.view');
  select coalesce(jsonb_agg(jsonb_build_object(
      'source', source, 'session_id', session_id, 'warehouse_name', warehouse_name,
      'item_id', item_id, 'item_code', item_code, 'item_name', item_name, 'uom', uom,
      'variance', variance, 'theoretical', theoretical, 'actual', actual,
      'over_threshold', over_threshold, 'unit_cost', unit_cost, 'value', value,
      'reason_code', reason_code
    ) order by coalesce(abs(value), 0) desc, item_name), '[]'::jsonb),
    coalesce(sum(value) filter (where value > 0), 0),
    coalesce(-sum(value) filter (where value < 0), 0),
    count(*) filter (where over_threshold)::integer,
    count(*) filter (where value is null)::integer,
    count(*)::integer
  into v_rows, v_loss, v_gain, v_over, v_unknown, v_n
  from public._avt_lines_range(p_property, v_date, v_date);
  return jsonb_build_object(
    'ok', true, 'date', v_date, 'rows', v_rows,
    'totals', jsonb_build_object(
      'loss_value', v_loss, 'gain_value', v_gain, 'net_value', v_loss - v_gain,
      'over_count', v_over, 'unknown_cost_count', v_unknown, 'lines', v_n));
end;
$$;
revoke all on function public.avt_daily(uuid, date) from public, anon, authenticated;
grant execute on function public.avt_daily(uuid, date) to authenticated;

-- Xu hướng N ngày gần nhất (kể cả ngày không có phiếu).
create or replace function public.avt_trend(p_property uuid, p_days integer default 14)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_to date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  perform public.require_perm(p_property, 'avt.view');
  if p_days is null or p_days < 1 or p_days > 60 then raise exception 'ERR_INVALID_VALUE'; end if;
  return jsonb_build_object('ok', true, 'days', coalesce((
    select jsonb_agg(jsonb_build_object(
        'date', d.day,
        'loss_value', coalesce(x.loss, 0), 'gain_value', coalesce(x.gain, 0),
        'net_value', coalesce(x.loss, 0) - coalesce(x.gain, 0),
        'over_count', coalesce(x.over_n, 0), 'lines', coalesce(x.n, 0)
      ) order by d.day desc)
    from generate_series(v_to - (p_days - 1), v_to, interval '1 day') as g(day_ts)
    cross join lateral (select g.day_ts::date as day) d
    left join (
      select business_date,
        sum(value) filter (where value > 0) as loss,
        -sum(value) filter (where value < 0) as gain,
        count(*) filter (where over_threshold) as over_n, count(*) as n
      from public._avt_lines_range(p_property, v_to - (p_days - 1), v_to)
      group by business_date) x on x.business_date = d.day
  ), '[]'::jsonb));
end;
$$;
revoke all on function public.avt_trend(uuid, integer) from public, anon, authenticated;
grant execute on function public.avt_trend(uuid, integer) to authenticated;

-- Cảnh báo AVT_DAILY cho ngày hôm qua (hoặc p_date): chỉ khi luật AVT_DAILY đang BẬT.
create or replace function public.ops_avt_alert_scan(p_property uuid, p_date date default null)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_date date := coalesce(p_date, (now() at time zone 'Asia/Ho_Chi_Minh')::date - 1);
  v_org uuid;
  v_threshold numeric;
  v_loss numeric;
  v_n integer;
begin
  select org_id into v_org from public.properties where id = p_property;
  select coalesce((r.threshold ->> 'amount_vnd')::numeric, 2000000) into v_threshold
  from public.alert_rules r
  where r.org_id = v_org and r.code = 'AVT_DAILY' and r.active
    and (r.property_id is null or r.property_id = p_property)
  order by r.property_id nulls last limit 1;
  if v_threshold is null then return jsonb_build_object('ok', true, 'avt_daily', 0); end if;

  select coalesce(sum(value) filter (where value > 0), 0), count(*)::integer
  into v_loss, v_n from public._avt_lines_range(p_property, v_date, v_date);
  if v_loss >= v_threshold and not exists (
    select 1 from public.alerts a where a.property_id = p_property and a.code = 'AVT_DAILY'
      and a.payload @> jsonb_build_object('date', v_date)) then
    perform public._create_alert(p_property, 'AVT_DAILY', 'red',
      'Lệch AvT ngày ' || v_date::text || ' vượt ngưỡng',
      jsonb_build_object('date', v_date, 'loss_value', v_loss, 'threshold', v_threshold, 'lines', v_n));
    return jsonb_build_object('ok', true, 'avt_daily', 1);
  end if;
  return jsonb_build_object('ok', true, 'avt_daily', 0);
end;
$$;
revoke all on function public.ops_avt_alert_scan(uuid, date) from public, anon, authenticated;

-- Quét hằng ngày: thêm AvT vào lượt quét chung.
create or replace function public.ops_alerts_scan_all()
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_prop record;
  v_n integer := 0;
  v_created integer := 0;
  v_r jsonb;
begin
  for v_prop in select id from public.properties loop
    v_r := public.ops_alerts_scan(v_prop.id, null);
    v_n := v_n + 1;
    v_created := v_created + (v_r ->> 'stock_expiry')::int + (v_r ->> 'budget_over')::int
      + (v_r ->> 'linen_below_par')::int + (v_r ->> 'linen_unexplained')::int;
    v_r := public.ops_avt_alert_scan(v_prop.id, null);
    v_created := v_created + (v_r ->> 'avt_daily')::int;
  end loop;
  return jsonb_build_object('ok', true, 'properties', v_n, 'alerts_created', v_created);
end;
$$;
revoke all on function public.ops_alerts_scan_all() from public, anon, authenticated;
