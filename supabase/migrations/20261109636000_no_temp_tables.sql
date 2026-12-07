-- ============================================================================
-- Q356 — Bỏ bảng tạm khỏi `_fnb_flash_range` (Flash cost, so sánh khách sạn) và `mrp_plan` (MRP)
--   Muse báo (muse-report-wave2-verify): /restaurant/flash-cost, /chain-compare, /mrp "không tải được dữ liệu"
--   với MỌI tài khoản có quyền; gọi thẳng trong cơ sở dữ liệu (kể cả dưới role authenticated, nhiều giao dịch liên
--   tiếp) thì chạy đúng. Ba hàm này là hàm DUY NHẤT dùng `create temporary table if not exists ... on commit drop`
--   (menu_engineering dùng CTAS và chạy được). Viết lại thành MỘT câu truy vấn có CTE, không còn bảng tạm,
--   kết quả không đổi (cùng khóa JSON, cùng phép tính).
-- ============================================================================

create or replace function public._fnb_flash_range(p_property uuid, p_from date, p_to date)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_result jsonb;
begin
  with fc as (
    select recipe_id, foodcost, has_unknown_cost from public._restaurant_foodcost_list(p_property)
  ),
  buffet_cost as (
    -- giá vốn buffet = Σ phần đã nấu (mẻ còn hiệu lực) × giá vốn/phần, theo phiên buffet trong kỳ
    select b.session_id,
      sum(case when f.foodcost is not null then round(b.portions * f.foodcost, 2) end) as cost,
      bool_or(f.foodcost is null) as has_unknown
    from public.buffet_batches b
    join public.buffet_sessions bs on bs.id = b.session_id
    left join fc f on f.recipe_id = b.recipe_id
    where b.property_id = p_property and b.status = 'active'
      and bs.business_date between p_from and p_to
    group by b.session_id
  ),
  costed as (
    select s.source, r.group_name, s.amount,
      case
        when s.source = 'buffet' then bc.cost
        when coalesce(f.has_unknown_cost, true) or f.foodcost is null then null
        else round(s.qty * f.foodcost, 2) end as cost,
      case
        when s.source = 'buffet' then bc.session_id is null or bc.has_unknown
        else coalesce(f.has_unknown_cost, true) or f.foodcost is null end as unknown
    from public.dish_sales s
    left join public.recipes r on r.id = s.recipe_id
    left join fc f on f.recipe_id = s.recipe_id
    left join buffet_cost bc on s.source = 'buffet' and bc.session_id = s.ref_id
    where s.property_id = p_property and s.voided_at is null
      and s.business_date between p_from and p_to
  ),
  tot as (
    select coalesce(sum(amount), 0) as revenue,
      coalesce(sum(cost) filter (where not unknown), 0) as cost,
      count(*) filter (where unknown)::integer as unknown_lines,
      coalesce(sum(amount) filter (where not unknown), 0) as rev_known
    from costed
  ),
  avt as (
    select coalesce(sum(value), 0) as net from public._avt_lines_range(p_property, p_from, p_to)
  )
  select jsonb_build_object(
    'revenue', t.revenue, 'cost', t.cost, 'unknown_lines', t.unknown_lines,
    'cost_pct', case when t.rev_known > 0 then round(t.cost / t.rev_known * 100, 1) end,
    'avt_net', a.net,
    'est_actual_cost', t.cost + a.net,
    'est_actual_pct', case when t.rev_known > 0 then round((t.cost + a.net) / t.rev_known * 100, 1) end,
    'by_source', coalesce((
      select jsonb_object_agg(src, x) from (
        select source as src, jsonb_build_object(
          'revenue', sum(amount),
          'cost', coalesce(sum(cost) filter (where not unknown), 0),
          'unknown_lines', count(*) filter (where unknown),
          'cost_pct', case when coalesce(sum(amount) filter (where not unknown), 0) > 0
            then round(coalesce(sum(cost) filter (where not unknown), 0)
              / sum(amount) filter (where not unknown) * 100, 1) end) as x
        from costed group by source) q), '{}'::jsonb),
    'by_group', coalesce((
      select jsonb_agg(x order by (x ->> 'revenue')::numeric desc) from (
        select jsonb_build_object(
          'group_name', coalesce(group_name, ''),
          'revenue', sum(amount),
          'cost', coalesce(sum(cost) filter (where not unknown), 0),
          'unknown_lines', count(*) filter (where unknown),
          'cost_pct', case when coalesce(sum(amount) filter (where not unknown), 0) > 0
            then round(coalesce(sum(cost) filter (where not unknown), 0)
              / sum(amount) filter (where not unknown) * 100, 1) end) as x
        from costed where source <> 'buffet' group by group_name) q), '[]'::jsonb)
  ) into v_result
  from tot t cross join avt a;
  return v_result;
end;
$$;
revoke all on function public._fnb_flash_range(uuid, date, date) from public, anon, authenticated;

create or replace function public.mrp_plan(p_property uuid, p_days integer default 7, p_safety_pct numeric default 0)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_org uuid;
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_to date;
  v_hist integer := 28;
  v_tentative integer;
  v_result jsonb;
begin
  perform public.require_perm(p_property, 'mrp.view');
  if p_days is null or p_days < 1 or p_days > 30 or p_safety_pct is null or p_safety_pct < 0 or p_safety_pct > 100 then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  v_to := v_today + p_days - 1;
  select org_id into v_org from public.properties where id = p_property;
  select count(*)::integer into v_tentative from public.banquets
  where property_id = p_property and status = 'new' and event_date between v_today and v_to;

  with demand as (
    select d.recipe_id, 'banquet'::text as source, sum(d.qty) as portions
    from public.banquets b join public.banquet_dishes d on d.banquet_id = b.id
    where b.property_id = p_property and b.status in ('confirmed', 'in_progress')
      and b.event_date between v_today and v_to
    group by d.recipe_id
    union all
    select d.recipe_id, 'buffet', sum(d.planned_qty)
    from public.buffet_sessions s join public.buffet_session_dishes d on d.session_id = s.id
    where s.property_id = p_property and s.status in ('planned', 'open')
      and s.business_date between v_today and v_to
    group by d.recipe_id
    union all
    select recipe_id, 'sales', round(sum(qty) / v_hist * p_days, 4)
    from public.dish_sales
    where property_id = p_property and source = 'manual' and voided_at is null and recipe_id is not null
      and business_date between v_today - v_hist and v_today - 1
    group by recipe_id
  ),
  total as (
    select d.recipe_id, sum(d.portions) as portions,
      exists (select 1 from public.recipe_versions v where v.recipe_id = d.recipe_id and v.status = 'active') as has_version
    from demand d group by d.recipe_id having sum(d.portions) > 0
  ),
  lines as (
    -- Nổ công thức theo tổng số phần của từng món (làm tròn lên theo mẻ trong _restaurant_expand_recipe).
    select e.item_id, e.uom, e.qty
    from total t cross join lateral public._restaurant_expand_recipe(t.recipe_id, t.portions) e
    where t.has_version
  ),
  need as (
    select l.item_id, sum(case
        when l.uom = i.stock_uom then l.qty
        when l.uom = i.recipe_uom and i.stock_to_recipe > 0 then l.qty / i.stock_to_recipe
      end) as need
    from lines l join public.items i on i.id = l.item_id
    where l.uom = i.stock_uom or (l.uom = i.recipe_uom and i.stock_to_recipe > 0)
    group by l.item_id
  ),
  onhand as (
    select sb.item_id,
      sum(sb.qty) filter (where lt.expiry_date is null or lt.expiry_date >= v_today) as qty,
      sum(sb.qty) filter (where lt.expiry_date < v_today) as expired
    from public.stock_balances sb
    join public.warehouses w on w.id = sb.warehouse_id
    left join public.lots lt on lt.id = sb.lot_id
    where sb.property_id = p_property and w.kind in ('main', 'outlet', 'transit')
    group by sb.item_id
  ),
  incoming as (
    select l.item_id,
      sum(greatest(coalesce(l.qty_stock, case when l.uom = i.stock_uom then l.qty end, 0) - l.received_qty_stock, 0)) as qty
    from public.purchase_order_lines l
    join public.purchase_orders po on po.id = l.po_id
    join public.items i on i.id = l.item_id
    where po.property_id = p_property and po.status in ('approved', 'sent', 'partially_received')
    group by l.item_id
  ),
  calc as (
    select i.id as item_id, i.code, i.name, i.stock_uom as uom,
      round(n.need, 4) as need,
      round(n.need * p_safety_pct / 100, 4) as safety,
      coalesce(o.qty, 0) as on_hand, coalesce(o.expired, 0) as expired,
      coalesce(inc.qty, 0) as incoming,
      round(greatest(n.need * (1 + p_safety_pct / 100) - coalesce(o.qty, 0) - coalesce(inc.qty, 0), 0), 4) as shortfall,
      (select cp.price from public.ceiling_prices cp
        where cp.org_id = v_org and cp.item_id = i.id and cp.uom = i.stock_uom
          and (cp.property_id = p_property or cp.property_id is null)
          and cp.valid_from <= v_today and cp.valid_to >= v_today
        order by (cp.property_id is not null) desc, cp.valid_from desc limit 1) as price
    from need n
    join public.items i on i.id = n.item_id
    left join onhand o on o.item_id = n.item_id
    left join incoming inc on inc.item_id = n.item_id
  )
  select jsonb_build_object(
    'ok', true, 'from', v_today, 'to', v_to, 'days', p_days,
    'safety_pct', p_safety_pct, 'history_days', v_hist,
    'items', coalesce((select jsonb_agg(jsonb_build_object(
        'item_id', c.item_id, 'code', c.code, 'name', c.name, 'uom', c.uom,
        'need', c.need, 'safety', c.safety, 'on_hand', c.on_hand, 'expired', c.expired,
        'incoming', c.incoming, 'shortfall', c.shortfall, 'price', c.price,
        'est_value', case when c.price is not null then round(c.shortfall * c.price, 0) end
      ) order by (c.shortfall > 0) desc, round(c.shortfall * coalesce(c.price, 0), 0) desc, c.name) from calc c), '[]'::jsonb),
    'recipes', coalesce((select jsonb_agg(jsonb_build_object(
        'recipe_code', r.code, 'recipe_name', r.name,
        'banquet', coalesce(x.banquet, 0), 'buffet', coalesce(x.buffet, 0), 'sales', coalesce(x.sales, 0),
        'total', x.total) order by x.total desc, r.code)
      from (select recipe_id,
          sum(portions) filter (where source = 'banquet') as banquet,
          sum(portions) filter (where source = 'buffet') as buffet,
          sum(portions) filter (where source = 'sales') as sales,
          sum(portions) as total
        from demand group by recipe_id) x
      join public.recipes r on r.id = x.recipe_id), '[]'::jsonb),
    'recipes_without_version', coalesce((select jsonb_agg(jsonb_build_object(
        'recipe_code', r.code, 'recipe_name', r.name, 'portions', t.portions) order by r.code)
      from total t join public.recipes r on r.id = t.recipe_id where not t.has_version), '[]'::jsonb),
    'unconvertible', coalesce((select jsonb_agg(distinct jsonb_build_object(
        'item_code', i.code, 'item_name', i.name, 'uom', l.uom))
      from lines l join public.items i on i.id = l.item_id
      where not (l.uom = i.stock_uom or (l.uom = i.recipe_uom and coalesce(i.stock_to_recipe, 0) > 0))), '[]'::jsonb),
    'tentative_banquets', v_tentative,
    'est_shortfall_value', coalesce((select sum(case when c.price is not null then round(c.shortfall * c.price, 0) end) from calc c), 0),
    'unpriced_short_items', (select count(*) filter (where c.shortfall > 0 and c.price is null)::integer from calc c)
  ) into v_result;

  return v_result;
end;
$$;
revoke all on function public.mrp_plan(uuid, integer, numeric) from public, anon, authenticated;
grant execute on function public.mrp_plan(uuid, integer, numeric) to authenticated;
