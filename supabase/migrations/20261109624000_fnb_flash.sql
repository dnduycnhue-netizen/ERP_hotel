-- ============================================================================
-- Q337 — Flash cost F&B ngày (M06h)
--   Doanh thu F&B, giá vốn lý thuyết và % giá vốn của MỘT ngày và lũy kế tháng, kèm phần
--   chênh AvT (hao hụt quy ra tiền) để ước giá vốn thực tế:
--     giá vốn lý thuyết = Σ (số phần bán × giá vốn/phần công thức) + giá vốn buffet theo mẻ (Q325);
--     giá vốn ước tính thực tế = lý thuyết + AvT ròng (Q334).
--   Phân tách theo nguồn (bán tay, buffet, tiệc) và theo nhóm món (recipes.group_name).
--   Dòng không biết giá vốn không vào tổng giá vốn (đếm riêng). Chỉ ĐỌC, quyền report.view.rpt_fnb_revenue.
-- ============================================================================

-- Tính cho một khoảng ngày (dùng cho ngày và lũy kế tháng). VOLATILE vì dùng bảng tạm.
create or replace function public._fnb_flash_range(p_property uuid, p_from date, p_to date)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_by_source jsonb;
  v_by_group jsonb;
  v_revenue numeric;
  v_cost numeric;
  v_unknown integer;
  v_rev_known numeric;
  v_avt_net numeric;
begin
  create temporary table if not exists _ff_costed (
    source text, group_name text, amount numeric, cost numeric, unknown boolean
  ) on commit drop;
  delete from _ff_costed;

  insert into _ff_costed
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
  )
  select s.source, r.group_name, s.amount,
    case
      when s.source = 'buffet' then bc.cost
      when coalesce(f.has_unknown_cost, true) or f.foodcost is null then null
      else round(s.qty * f.foodcost, 2) end,
    case
      when s.source = 'buffet' then bc.session_id is null or bc.has_unknown
      else coalesce(f.has_unknown_cost, true) or f.foodcost is null end
  from public.dish_sales s
  left join public.recipes r on r.id = s.recipe_id
  left join fc f on f.recipe_id = s.recipe_id
  left join buffet_cost bc on s.source = 'buffet' and bc.session_id = s.ref_id
  where s.property_id = p_property and s.voided_at is null
    and s.business_date between p_from and p_to;

  select coalesce(sum(amount), 0),
    coalesce(sum(cost) filter (where not unknown), 0),
    count(*) filter (where unknown)::integer,
    coalesce(sum(amount) filter (where not unknown), 0)
  into v_revenue, v_cost, v_unknown, v_rev_known
  from _ff_costed;

  select coalesce(jsonb_object_agg(src, x), '{}'::jsonb) into v_by_source from (
    select source as src, jsonb_build_object(
      'revenue', sum(amount),
      'cost', coalesce(sum(cost) filter (where not unknown), 0),
      'unknown_lines', count(*) filter (where unknown),
      'cost_pct', case when coalesce(sum(amount) filter (where not unknown), 0) > 0
        then round(coalesce(sum(cost) filter (where not unknown), 0)
          / sum(amount) filter (where not unknown) * 100, 1) end) as x
    from _ff_costed group by source) q;

  select coalesce(jsonb_agg(x order by (x ->> 'revenue')::numeric desc), '[]'::jsonb) into v_by_group from (
    select jsonb_build_object(
      'group_name', coalesce(group_name, ''),
      'revenue', sum(amount),
      'cost', coalesce(sum(cost) filter (where not unknown), 0),
      'unknown_lines', count(*) filter (where unknown),
      'cost_pct', case when coalesce(sum(amount) filter (where not unknown), 0) > 0
        then round(coalesce(sum(cost) filter (where not unknown), 0)
          / sum(amount) filter (where not unknown) * 100, 1) end) as x
    from _ff_costed where source <> 'buffet' group by group_name) q;

  select coalesce(sum(value), 0) into v_avt_net from public._avt_lines_range(p_property, p_from, p_to);

  return jsonb_build_object(
    'revenue', v_revenue, 'cost', v_cost, 'unknown_lines', v_unknown,
    'cost_pct', case when v_rev_known > 0 then round(v_cost / v_rev_known * 100, 1) end,
    'avt_net', v_avt_net,
    'est_actual_cost', v_cost + v_avt_net,
    'est_actual_pct', case when v_rev_known > 0 then round((v_cost + v_avt_net) / v_rev_known * 100, 1) end,
    'by_source', v_by_source, 'by_group', v_by_group);
end;
$$;
revoke all on function public._fnb_flash_range(uuid, date, date) from public, anon, authenticated;

create or replace function public.fnb_flash(p_property uuid, p_date date default null)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_date date := coalesce(p_date, (now() at time zone 'Asia/Ho_Chi_Minh')::date - 1);
begin
  perform public.require_perm(p_property, 'report.view.rpt_fnb_revenue');
  return jsonb_build_object('ok', true, 'date', v_date,
    'month_from', date_trunc('month', v_date)::date,
    'day', public._fnb_flash_range(p_property, v_date, v_date),
    'mtd', public._fnb_flash_range(p_property, date_trunc('month', v_date)::date, v_date));
end;
$$;
revoke all on function public.fnb_flash(uuid, date) from public, anon, authenticated;
grant execute on function public.fnb_flash(uuid, date) to authenticated;
