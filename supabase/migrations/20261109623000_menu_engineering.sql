-- ============================================================================
-- Q336 — Menu Engineering (M06g)
--   Phân loại món theo mức bán (độ phổ biến) và lãi gộp trên phần (Kasavana–Smith):
--   Star (bán chạy + lãi cao), Plowhorse (bán chạy + lãi thấp), Puzzle (bán ít + lãi cao),
--   Dog (bán ít + lãi thấp). Nguồn: dish_sales chưa void (bán tay + tiệc), giá vốn/phần
--   hiện hành của công thức. Chỉ ĐỌC, quyền report.view.rpt_fnb_revenue.
-- ============================================================================

create or replace function public.menu_engineering(p_property uuid, p_from date, p_to date)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_rows jsonb;
  v_n integer;
  v_qty_total numeric;
  v_margin_total numeric;
  v_qty_known numeric;
  v_pop_threshold numeric;
  v_cm_threshold numeric;
begin
  perform public.require_perm(p_property, 'report.view.rpt_fnb_revenue');
  if p_from is null or p_to is null or p_from > p_to or p_to - p_from > 366 then
    raise exception 'ERR_INVALID_VALUE';
  end if;

  create temporary table _me_rows on commit drop as
  select s.recipe_id, r.code, r.name, r.group_name,
    sum(s.qty) as qty, sum(s.amount) as revenue,
    f.foodcost as unit_cost, coalesce(f.has_unknown_cost, true) as unknown
  from public.dish_sales s
  join public.recipes r on r.id = s.recipe_id
  left join public._restaurant_foodcost_list(p_property) f on f.recipe_id = s.recipe_id
  where s.property_id = p_property and s.voided_at is null and s.recipe_id is not null
    and s.business_date between p_from and p_to and s.qty > 0
  group by s.recipe_id, r.code, r.name, r.group_name, f.foodcost, f.has_unknown_cost;

  select count(*), coalesce(sum(qty), 0) into v_n, v_qty_total from _me_rows;
  select coalesce(sum(qty), 0),
    coalesce(sum(revenue - unit_cost * qty), 0)
  into v_qty_known, v_margin_total
  from _me_rows where not unknown and unit_cost is not null;

  -- Ngưỡng: phổ biến cao khi tỷ lệ bán ≥ 70% × (1 / số món); lãi cao khi lãi/phần ≥ lãi/phần bình quân gia quyền.
  v_pop_threshold := case when v_n > 0 then 0.7 / v_n end;
  v_cm_threshold := case when v_qty_known > 0 then v_margin_total / v_qty_known end;

  select coalesce(jsonb_agg(jsonb_build_object(
      'recipe_id', recipe_id, 'code', code, 'name', name, 'group_name', group_name,
      'qty', qty, 'revenue', revenue,
      'avg_price', case when qty > 0 then round(revenue / qty, 2) end,
      'unit_cost', unit_cost,
      'cm', case when not unknown and unit_cost is not null and qty > 0
        then round(revenue / qty - unit_cost, 2) end,
      'margin_total', case when not unknown and unit_cost is not null
        then round(revenue - unit_cost * qty, 2) end,
      'share_pct', case when v_qty_total > 0 then round(qty / v_qty_total * 100, 1) end,
      'class', case
        when unknown or unit_cost is null then 'unknown'
        when qty / v_qty_total >= v_pop_threshold
          and (revenue / qty - unit_cost) >= v_cm_threshold then 'star'
        when qty / v_qty_total >= v_pop_threshold then 'plowhorse'
        when (revenue / qty - unit_cost) >= v_cm_threshold then 'puzzle'
        else 'dog' end
    ) order by qty desc, name), '[]'::jsonb)
  into v_rows from _me_rows;

  drop table if exists _me_rows;
  return jsonb_build_object('ok', true, 'from', p_from, 'to', p_to,
    'dishes', v_n, 'qty_total', v_qty_total,
    'pop_threshold_pct', case when v_pop_threshold is not null then round(v_pop_threshold * 100, 2) end,
    'cm_threshold', case when v_cm_threshold is not null then round(v_cm_threshold, 2) end,
    'rows', v_rows);
end;
$$;
revoke all on function public.menu_engineering(uuid, date, date) from public, anon, authenticated;
grant execute on function public.menu_engineering(uuid, date, date) to authenticated;
