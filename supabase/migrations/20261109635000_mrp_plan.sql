-- ============================================================================
-- Q351 — Đề xuất nhu cầu vật tư (P3 "MRP")
--   Nhu cầu N ngày tới (kể từ hôm nay, giờ VN), tính theo công thức đang hiệu lực:
--     (a) tiệc đã xác nhận / đang diễn ra (banquets confirmed|in_progress, banquet_dishes.qty = số phần);
--     (b) phiên buffet đã lên lịch (planned|open, buffet_session_dishes.planned_qty);
--     (c) dự báo bán lẻ = trung bình ngày của 28 ngày trước (dish_sales manual, chưa hủy) × N.
--   Cộng tồn an toàn p_safety_pct % trên nhu cầu. Trừ tồn khả dụng (kho main/outlet/transit, bỏ lô đã hết hạn)
--   và hàng đang về (đơn mua approved|sent|partially_received, phần chưa nhận). Thiếu = max(0, cần − có − đang về).
--   Dòng công thức không quy đổi được đơn vị và món không có công thức hiệu lực được liệt kê riêng (không bỏ âm thầm).
--   Chỉ ĐỌC, không tạo đơn mua. Quyền mới mrp.view.
-- ============================================================================

insert into public.permissions (code, module, name_vi, description_vi, risk_level, sort_order)
values
  ('mrp.view', 'Thu mua', 'Xem đề xuất nhu cầu vật tư',
   'Xem nhu cầu nguyên liệu N ngày tới từ tiệc, buffet và sức bán, so với tồn kho và hàng đang về.', 'sensitive', 490)
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_code)
select r.id, g.code
from public.roles r
join (values
  ('purchaser', 'mrp.view'), ('sm_purchasing_store', 'mrp.view'), ('cost_controller', 'mrp.view'),
  ('gm', 'mrp.view'), ('sm_manager', 'mrp.view'), ('owner', 'mrp.view'), ('sm_owner', 'mrp.view'),
  ('chief_accountant', 'mrp.view')
) as g(role_code, code) on g.role_code = r.code
where r.is_system
on conflict do nothing;

create or replace function public.mrp_plan(p_property uuid, p_days integer default 7, p_safety_pct numeric default 0)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_org uuid;
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_to date;
  v_hist integer := 28;
  v_items jsonb;
  v_recipes jsonb;
  v_no_recipe jsonb;
  v_unconv jsonb;
  v_tentative integer;
  v_est numeric;
  v_unpriced integer;
begin
  perform public.require_perm(p_property, 'mrp.view');
  if p_days is null or p_days < 1 or p_days > 30 or p_safety_pct is null or p_safety_pct < 0 or p_safety_pct > 100 then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  v_to := v_today + p_days - 1;
  select org_id into v_org from public.properties where id = p_property;

  create temporary table if not exists _mrp_demand (recipe_id uuid, source text, portions numeric) on commit drop;
  delete from _mrp_demand;
  insert into _mrp_demand
  select d.recipe_id, 'banquet', sum(d.qty)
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
  group by recipe_id;

  create temporary table if not exists _mrp_total (recipe_id uuid, portions numeric, has_version boolean) on commit drop;
  delete from _mrp_total;
  insert into _mrp_total
  select d.recipe_id, sum(d.portions),
    exists (select 1 from public.recipe_versions v where v.recipe_id = d.recipe_id and v.status = 'active')
  from _mrp_demand d group by d.recipe_id having sum(d.portions) > 0;

  -- Nổ công thức theo tổng số phần của từng món (làm tròn lên theo mẻ trong _restaurant_expand_recipe).
  create temporary table if not exists _mrp_lines (item_id uuid, uom text, qty numeric) on commit drop;
  delete from _mrp_lines;
  insert into _mrp_lines
  select e.item_id, e.uom, e.qty
  from _mrp_total t cross join lateral public._restaurant_expand_recipe(t.recipe_id, t.portions) e
  where t.has_version;

  create temporary table if not exists _mrp_need (item_id uuid, need numeric) on commit drop;
  delete from _mrp_need;
  insert into _mrp_need
  select l.item_id, sum(case
      when l.uom = i.stock_uom then l.qty
      when l.uom = i.recipe_uom and i.stock_to_recipe > 0 then l.qty / i.stock_to_recipe
    end)
  from _mrp_lines l join public.items i on i.id = l.item_id
  where l.uom = i.stock_uom or (l.uom = i.recipe_uom and i.stock_to_recipe > 0)
  group by l.item_id;

  select coalesce(jsonb_agg(distinct jsonb_build_object('item_code', i.code, 'item_name', i.name, 'uom', l.uom)), '[]'::jsonb)
    into v_unconv
  from _mrp_lines l join public.items i on i.id = l.item_id
  where not (l.uom = i.stock_uom or (l.uom = i.recipe_uom and coalesce(i.stock_to_recipe, 0) > 0));

  with onhand as (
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
    from _mrp_need n
    join public.items i on i.id = n.item_id
    left join onhand o on o.item_id = n.item_id
    left join incoming inc on inc.item_id = n.item_id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'item_id', item_id, 'code', code, 'name', name, 'uom', uom,
      'need', need, 'safety', safety, 'on_hand', on_hand, 'expired', expired,
      'incoming', incoming, 'shortfall', shortfall, 'price', price,
      'est_value', case when price is not null then round(shortfall * price, 0) end
    ) order by (shortfall > 0) desc, round(shortfall * coalesce(price, 0), 0) desc, name), '[]'::jsonb),
    coalesce(sum(case when price is not null then round(shortfall * price, 0) end), 0),
    count(*) filter (where shortfall > 0 and price is null)::integer
  into v_items, v_est, v_unpriced
  from calc;

  select coalesce(jsonb_agg(jsonb_build_object(
      'recipe_code', r.code, 'recipe_name', r.name,
      'banquet', coalesce(x.banquet, 0), 'buffet', coalesce(x.buffet, 0), 'sales', coalesce(x.sales, 0),
      'total', x.total) order by x.total desc, r.code), '[]'::jsonb)
  into v_recipes
  from (select recipe_id,
      sum(portions) filter (where source = 'banquet') as banquet,
      sum(portions) filter (where source = 'buffet') as buffet,
      sum(portions) filter (where source = 'sales') as sales,
      sum(portions) as total
    from _mrp_demand group by recipe_id) x
  join public.recipes r on r.id = x.recipe_id;

  select coalesce(jsonb_agg(jsonb_build_object('recipe_code', r.code, 'recipe_name', r.name, 'portions', t.portions) order by r.code), '[]'::jsonb)
    into v_no_recipe
  from _mrp_total t join public.recipes r on r.id = t.recipe_id where not t.has_version;

  select count(*)::integer into v_tentative from public.banquets
  where property_id = p_property and status = 'new' and event_date between v_today and v_to;

  return jsonb_build_object('ok', true, 'from', v_today, 'to', v_to, 'days', p_days,
    'safety_pct', p_safety_pct, 'history_days', v_hist,
    'items', v_items, 'recipes', v_recipes, 'recipes_without_version', v_no_recipe,
    'unconvertible', v_unconv, 'tentative_banquets', v_tentative,
    'est_shortfall_value', v_est, 'unpriced_short_items', v_unpriced);
end;
$$;
revoke all on function public.mrp_plan(uuid, integer, numeric) from public, anon, authenticated;
grant execute on function public.mrp_plan(uuid, integer, numeric) to authenticated;
