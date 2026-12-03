-- ============================================================================
-- Q332 — Cảnh báo định kỳ: hạn dùng, ngân sách, đồ vải (M12)
--   Quét mỗi ngày (pg_cron, 07:45 giờ Việt Nam) từng khách sạn và tạo cảnh báo:
--   * STOCK_EXPIRY   — có lô đã hết hạn (đỏ) hoặc còn ≤ 7 ngày (vàng), còn tồn.
--   * BUDGET_OVER    — khoản mục chi phí tháng này dùng ≥ 80% ngân sách (vàng) hoặc vượt (đỏ).
--   * LINEN_BELOW_PAR / LINEN_UNEXPLAINED — lần đếm đồ vải gần nhất dưới par / hao hụt
--     chưa giải thích ≥ 3% (vàng) hoặc ≥ 10% (đỏ) số đếm trước.
--   Chống trùng: mỗi cảnh báo chỉ tạo một lần cho cùng ngày / tháng + khoản mục + mức / lần đếm.
--   Chỉ tạo cảnh báo, không đổi dữ liệu nghiệp vụ. Quyền nhận: alert.receive.<mã>.
-- ============================================================================

insert into public.permissions (code, module, name_vi, description_vi, risk_level, sort_order)
values
  ('alert.receive.stock_expiry', 'Cảnh báo', 'Nhận cảnh báo hàng hết hạn',
   'Nhận cảnh báo khi có lô hàng đã hết hạn hoặc sắp hết hạn còn tồn.', 'normal', 1597),
  ('alert.receive.budget_over', 'Cảnh báo', 'Nhận cảnh báo ngân sách chi phí',
   'Nhận cảnh báo khi khoản mục chi phí dùng gần hết hoặc vượt ngân sách tháng.', 'normal', 1598),
  ('alert.receive.linen_below_par', 'Cảnh báo', 'Nhận cảnh báo đồ vải dưới par',
   'Nhận cảnh báo khi lần đếm đồ vải gần nhất thấp hơn mức par.', 'normal', 1599),
  ('alert.receive.linen_unexplained', 'Cảnh báo', 'Nhận cảnh báo hao hụt đồ vải chưa giải thích',
   'Nhận cảnh báo khi hao hụt đồ vải giữa hai lần đếm vượt phần đã khai báo khi nhận giặt.', 'normal', 1600)
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_code)
select r.id, g.code
from public.roles r
join (values
  ('gm', 'alert.receive.stock_expiry'), ('owner', 'alert.receive.stock_expiry'),
  ('sm_manager', 'alert.receive.stock_expiry'), ('storekeeper', 'alert.receive.stock_expiry'),
  ('chef', 'alert.receive.stock_expiry'), ('cost_controller', 'alert.receive.stock_expiry'),
  ('gm', 'alert.receive.budget_over'), ('owner', 'alert.receive.budget_over'),
  ('sm_manager', 'alert.receive.budget_over'), ('cost_controller', 'alert.receive.budget_over'),
  ('chief_accountant', 'alert.receive.budget_over'),
  ('gm', 'alert.receive.linen_below_par'), ('owner', 'alert.receive.linen_below_par'),
  ('sm_manager', 'alert.receive.linen_below_par'), ('hk_supervisor', 'alert.receive.linen_below_par'),
  ('gm', 'alert.receive.linen_unexplained'), ('owner', 'alert.receive.linen_unexplained'),
  ('sm_manager', 'alert.receive.linen_unexplained'), ('hk_supervisor', 'alert.receive.linen_unexplained'),
  ('internal_audit', 'alert.receive.linen_unexplained')
) as g(role_code, code) on g.role_code = r.code
where r.is_system
on conflict do nothing;

-- Tính bảng tồn đồ vải (dùng chung cho báo cáo và quét cảnh báo; không kiểm quyền).
create or replace function public._linen_stock_items(p_property uuid)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_items jsonb;
begin
  with items as (
    select * from public._linen_items(p_property)
  ),
  ranked as (
    select l.item_id, c.id as count_id, c.business_date, l.qty,
      row_number() over (partition by l.item_id order by c.business_date desc, c.counted_at desc) as rn
    from public.linen_count_lines l
    join public.linen_counts c on c.id = l.count_id
    where c.property_id = p_property and c.status = 'submitted'
  ),
  calc as (
    select i.id as item_id, i.code, i.name, i.uom,
      pl.par_qty,
      r1.qty as last_qty, r1.business_date as last_date,
      r2.qty as prev_qty, r2.business_date as prev_date,
      (select coalesce(sum(bl.qty_missing), 0) from public.linen_batch_lines bl
        join public.linen_batches b on b.id = bl.batch_id
        where bl.item_id = i.id and b.property_id = p_property and b.status = 'received'
          and b.business_date > r2.business_date and b.business_date <= r1.business_date) as missing,
      (select coalesce(sum(bl.qty_damaged), 0) from public.linen_batch_lines bl
        join public.linen_batches b on b.id = bl.batch_id
        where bl.item_id = i.id and b.property_id = p_property and b.status = 'received'
          and b.business_date > r2.business_date and b.business_date <= r1.business_date) as damaged
    from items i
    left join public.linen_par_levels pl on pl.property_id = p_property and pl.item_id = i.id
    left join ranked r1 on r1.item_id = i.id and r1.rn = 1
    left join ranked r2 on r2.item_id = i.id and r2.rn = 2
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'item_id', item_id, 'code', code, 'name', name, 'uom', uom,
      'par_qty', par_qty,
      'last_qty', last_qty, 'last_date', last_date,
      'prev_qty', prev_qty, 'prev_date', prev_date,
      'shortfall', case when par_qty is not null and last_qty is not null
        then greatest(par_qty - last_qty, 0) end,
      'change', case when prev_qty is not null then last_qty - prev_qty end,
      'reported_missing', case when prev_qty is not null then missing end,
      'reported_damaged', case when prev_qty is not null then damaged end,
      'unexplained', case when prev_qty is not null
        then (prev_qty - last_qty) - (missing + damaged) end,
      'status', case
        when last_qty is null then 'no_count'
        when par_qty is null then 'no_par'
        when last_qty < par_qty then 'below_par'
        else 'ok' end
    ) order by name), '[]'::jsonb)
  into v_items
  from calc;
  return v_items;
end;
$$;
revoke all on function public._linen_stock_items(uuid) from public, anon, authenticated;

-- Báo cáo tồn đồ vải = kiểm quyền + bảng tính chung.
create or replace function public.linen_stock_report(p_property uuid)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_last_date date;
  v_last_id uuid;
  v_last_by text;
begin
  if auth.uid() is null or not public._linen_can_see_stock(p_property) then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:linen.view';
  end if;
  select c.business_date, c.id, p.full_name into v_last_date, v_last_id, v_last_by
  from public.linen_counts c left join public.profiles p on p.id = c.counted_by
  where c.property_id = p_property and c.status = 'submitted'
  order by c.business_date desc, c.counted_at desc limit 1;
  return jsonb_build_object(
    'ok', true, 'last_count_date', v_last_date, 'last_count_id', v_last_id,
    'last_count_by', v_last_by,
    'can_void', public.has_perm(p_property, 'linen.manage'),
    'items', public._linen_stock_items(p_property));
end;
$$;

-- Trạng thái ngân sách tháng (không kiểm quyền) cho quét cảnh báo.
create or replace function public._budget_status_rows(p_property uuid, p_month text)
returns table (category_id uuid, name text, budget numeric, actual numeric, used_pct numeric, status text)
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_month date := public._budget_month(p_month);
  v_opex jsonb := public._report_opex(p_property, jsonb_build_object('month', p_month));
begin
  return query
  with actual as (
    select nullif(x ->> 'expense_category_id', '')::uuid as cid,
      sum((x ->> 'total_cost')::numeric) as amt
    from jsonb_array_elements(v_opex -> 'rows') x group by 1
  ),
  bud as (
    select expense_category_id as cid, ob.amount
    from public.opex_budgets ob where ob.property_id = p_property and ob.month = v_month
  )
  select b.cid, ec.name, b.amount, coalesce(a.amt, 0),
    case when b.amount > 0 then round(coalesce(a.amt, 0) / b.amount * 100, 1) end,
    case
      when b.amount = 0 and coalesce(a.amt, 0) > 0 then 'over'
      when b.amount > 0 and coalesce(a.amt, 0) > b.amount then 'over'
      when b.amount > 0 and coalesce(a.amt, 0) >= b.amount * 0.8 then 'warn'
      else 'ok' end
  from bud b
  left join actual a on a.cid = b.cid
  left join public.expense_categories ec on ec.id = b.cid;
end;
$$;
revoke all on function public._budget_status_rows(uuid, text) from public, anon, authenticated;

-- Quét một khách sạn; trả số cảnh báo mới tạo theo loại.
create or replace function public.ops_alerts_scan(p_property uuid, p_date date default null)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_today date := coalesce(p_date, (now() at time zone 'Asia/Ho_Chi_Minh')::date);
  v_month text := to_char(v_today, 'YYYY-MM');
  v_expired integer;
  v_near integer;
  v_n_exp integer := 0;
  v_n_bud integer := 0;
  v_n_par integer := 0;
  v_n_unx integer := 0;
  v_row record;
  v_level text;
  v_count record;
  v_items jsonb;
  v_below jsonb;
  v_unx jsonb;
  v_red_par boolean;
  v_sev text;
begin
  -- 1. Hạn dùng.
  select count(*) filter (where l.expiry_date < v_today),
         count(*) filter (where l.expiry_date >= v_today and l.expiry_date <= v_today + 7)
  into v_expired, v_near
  from public.stock_balances sb join public.lots l on l.id = sb.lot_id
  where sb.property_id = p_property and sb.qty > 0 and l.expiry_date is not null
    and l.expiry_date <= v_today + 7;
  if (v_expired > 0 or v_near > 0) and not exists (
    select 1 from public.alerts a where a.property_id = p_property and a.code = 'STOCK_EXPIRY'
      and (a.created_at at time zone 'Asia/Ho_Chi_Minh')::date = v_today) then
    perform public._create_alert(p_property, 'STOCK_EXPIRY',
      case when v_expired > 0 then 'red' else 'warn' end,
      case when v_expired > 0 then 'Có lô hàng đã hết hạn còn tồn' else 'Có lô hàng sắp hết hạn' end,
      jsonb_build_object('date', v_today, 'expired_lots', v_expired, 'near_lots', v_near));
    v_n_exp := 1;
  end if;

  -- 2. Ngân sách tháng hiện tại.
  for v_row in select * from public._budget_status_rows(p_property, v_month) where status in ('warn', 'over') loop
    v_level := v_row.status;
    if not exists (
      select 1 from public.alerts a where a.property_id = p_property and a.code = 'BUDGET_OVER'
        and a.payload @> jsonb_build_object('month', v_month, 'category_id', v_row.category_id, 'level', v_level)) then
      perform public._create_alert(p_property, 'BUDGET_OVER',
        case when v_level = 'over' then 'red' else 'warn' end,
        case when v_level = 'over' then 'Khoản mục "' || coalesce(v_row.name, '?') || '" đã vượt ngân sách tháng'
          else 'Khoản mục "' || coalesce(v_row.name, '?') || '" đã dùng gần hết ngân sách tháng' end,
        jsonb_build_object('month', v_month, 'category_id', v_row.category_id, 'level', v_level,
          'budget', v_row.budget, 'actual', v_row.actual, 'used_pct', v_row.used_pct));
      v_n_bud := v_n_bud + 1;
    end if;
  end loop;

  -- 3. Đồ vải: lần đếm gần nhất.
  select c.id, c.business_date into v_count
  from public.linen_counts c
  where c.property_id = p_property and c.status = 'submitted'
  order by c.business_date desc, c.counted_at desc limit 1;
  if v_count.id is not null then
    v_items := public._linen_stock_items(p_property);
    select coalesce(jsonb_agg(jsonb_build_object('name', x ->> 'name', 'par', x -> 'par_qty',
        'last', x -> 'last_qty', 'shortfall', x -> 'shortfall')), '[]'::jsonb),
      coalesce(bool_or((x ->> 'par_qty')::numeric > 0
        and (x ->> 'shortfall')::numeric >= (x ->> 'par_qty')::numeric * 0.2), false)
    into v_below, v_red_par
    from jsonb_array_elements(v_items) x where x ->> 'status' = 'below_par';
    if jsonb_array_length(v_below) > 0 and not exists (
      select 1 from public.alerts a where a.property_id = p_property and a.code = 'LINEN_BELOW_PAR'
        and a.payload @> jsonb_build_object('count_id', v_count.id)) then
      perform public._create_alert(p_property, 'LINEN_BELOW_PAR',
        case when v_red_par then 'red' else 'warn' end,
        'Đồ vải dưới mức par ở lần đếm ' || v_count.business_date::text,
        jsonb_build_object('count_id', v_count.id, 'date', v_count.business_date, 'items', v_below));
      v_n_par := 1;
    end if;

    select coalesce(jsonb_agg(jsonb_build_object('name', x ->> 'name',
        'prev', x -> 'prev_qty', 'unexplained', x -> 'unexplained')), '[]'::jsonb),
      case when coalesce(bool_or((x ->> 'unexplained')::numeric >= (x ->> 'prev_qty')::numeric * 0.1), false)
        then 'red' else 'warn' end
    into v_unx, v_sev
    from jsonb_array_elements(v_items) x
    where x -> 'prev_qty' is not null and jsonb_typeof(x -> 'prev_qty') <> 'null'
      and (x ->> 'prev_qty')::numeric > 0
      and (x ->> 'unexplained')::numeric >= (x ->> 'prev_qty')::numeric * 0.03;
    if jsonb_array_length(v_unx) > 0 and not exists (
      select 1 from public.alerts a where a.property_id = p_property and a.code = 'LINEN_UNEXPLAINED'
        and a.payload @> jsonb_build_object('count_id', v_count.id)) then
      perform public._create_alert(p_property, 'LINEN_UNEXPLAINED', v_sev,
        'Đồ vải hao hụt chưa giải thích ở lần đếm ' || v_count.business_date::text,
        jsonb_build_object('count_id', v_count.id, 'date', v_count.business_date, 'items', v_unx));
      v_n_unx := 1;
    end if;
  end if;

  return jsonb_build_object('ok', true, 'stock_expiry', v_n_exp, 'budget_over', v_n_bud,
    'linen_below_par', v_n_par, 'linen_unexplained', v_n_unx);
end;
$$;
revoke all on function public.ops_alerts_scan(uuid, date) from public, anon, authenticated;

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
  end loop;
  return jsonb_build_object('ok', true, 'properties', v_n, 'alerts_created', v_created);
end;
$$;
revoke all on function public.ops_alerts_scan_all() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    if not exists (select 1 from cron.job where jobname = 'ops-alerts-daily') then
      perform cron.schedule('ops-alerts-daily', '45 0 * * *', 'select public.ops_alerts_scan_all()');
    end if;
  end if;
end $$;
