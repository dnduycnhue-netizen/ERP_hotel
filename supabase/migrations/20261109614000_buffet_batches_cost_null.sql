-- ===========================================================================
-- Q327 — Buffet theo mẻ: khi không món nào đã nấu có giá vốn, các ô giá vốn
-- trả NULL (giao diện hiện "—") thay vì 0 đ (Muse BF-02).
-- ===========================================================================

create or replace function public.buffet_session_batches_get(
  p_property_id uuid, p_session_id uuid
)
returns jsonb
language plpgsql stable security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_session public.buffet_sessions%rowtype;
  v_lines jsonb;
  v_batches jsonb;
  v_cost_cooked numeric;
  v_cost_waste numeric;
  v_cooked numeric;
  v_leftover numeric;
  v_unknown boolean;
  v_leftover_known boolean;
  v_revenue numeric;
begin
  perform public.require_perm(p_property_id, 'restaurant.view');

  select * into v_session from public.buffet_sessions
  where id = p_session_id and property_id = p_property_id;
  if not found then raise exception 'ERR_INVALID_VALUE'; end if;

  with t as (
    select d.recipe_id, r.name as recipe_name, d.planned_qty,
      coalesce(b.portions, 0) as cooked, coalesce(b.n, 0) as batches,
      l.leftover_portions as leftover, f.foodcost as unit_cost,
      coalesce(f.has_unknown_cost, true) as unknown
    from public.buffet_session_dishes d
    join public.recipes r on r.id = d.recipe_id
    left join lateral (
      select sum(bb.portions) as portions, count(*)::integer as n
      from public.buffet_batches bb
      where bb.session_id = d.session_id and bb.recipe_id = d.recipe_id
        and bb.status = 'active'
    ) b on true
    left join public.buffet_leftovers l
      on l.session_id = d.session_id and l.recipe_id = d.recipe_id
    left join public._restaurant_foodcost_list(p_property_id) f
      on f.recipe_id = d.recipe_id
    where d.session_id = p_session_id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'recipe_id', recipe_id,
      'recipe_name', recipe_name,
      'planned_qty', planned_qty,
      'cooked_portions', cooked,
      'batch_count', batches,
      'leftover_portions', leftover,
      'eaten_portions', case when leftover is null then null
        else cooked - leftover end,
      'unit_cost', unit_cost,
      'cost_cooked', case when unit_cost is null then null
        else round(cooked * unit_cost, 2) end,
      'cost_waste', case when unit_cost is null or leftover is null then null
        else round(leftover * unit_cost, 2) end,
      'has_unknown_cost', unknown
    ) order by recipe_name), '[]'::jsonb),
    coalesce(sum(round(cooked * unit_cost, 2)), 0),
    coalesce(sum(round(leftover * unit_cost, 2)), 0),
    coalesce(sum(cooked), 0),
    coalesce(sum(leftover), 0),
    coalesce(bool_or(unknown and cooked > 0), false),
    coalesce(bool_and(leftover is not null) filter (where cooked > 0), false)
  into v_lines, v_cost_cooked, v_cost_waste, v_cooked, v_leftover,
    v_unknown, v_leftover_known
  from t;

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', bb.id,
      'recipe_id', bb.recipe_id,
      'recipe_name', r.name,
      'portions', bb.portions,
      'note', bb.note,
      'status', bb.status,
      'void_reason', bb.void_reason,
      'made_at', bb.created_at
    ) order by bb.created_at), '[]'::jsonb)
  into v_batches
  from public.buffet_batches bb
  join public.recipes r on r.id = bb.recipe_id
  where bb.session_id = p_session_id;

  select coalesce(sum(amount), 0) into v_revenue
  from public.dish_sales
  where source = 'buffet' and ref_id = p_session_id and voided_at is null;

  return jsonb_build_object(
    'ok', true,
    'session_id', p_session_id,
    'status', v_session.status,
    'guest_count', v_session.guest_count,
    'lines', v_lines,
    'batches', v_batches,
    'total_cooked_portions', v_cooked,
    'total_leftover_portions', v_leftover,
    'cost_cooked', case when v_cost_cooked = 0 and v_unknown then null
      else v_cost_cooked end,
    'cost_waste', case when v_cost_cooked = 0 and v_unknown then null
      else v_cost_waste end,
    'has_unknown_cost', v_unknown,
    'leftover_complete', v_leftover_known,
    'waste_pct', case when v_cost_cooked > 0 and v_leftover_known
      then round(v_cost_waste / v_cost_cooked * 100, 1) end,
    'cost_per_guest', case when v_session.guest_count > 0
      and not (v_cost_cooked = 0 and v_unknown)
      then round(v_cost_cooked / v_session.guest_count, 2) end,
    'revenue', v_revenue,
    'foodcost_pct', case when v_revenue > 0 and not v_unknown
      then round(v_cost_cooked / v_revenue * 100, 1) end
  );
end;
$$;

revoke all on function public.buffet_session_batches_get(uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.buffet_session_batches_get(uuid, uuid)
  to authenticated;
