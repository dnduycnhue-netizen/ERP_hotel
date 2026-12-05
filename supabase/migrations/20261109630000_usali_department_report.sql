-- ============================================================================
-- Q346 — Chi phí vận hành theo bộ phận USALI (P3 "báo cáo USALI", bản chi phí)
--   Gộp chi phí vận hành của RPT_OPEX (xuất mục đích + hủy + dịch vụ nghiệm thu + hóa đơn đã duyệt)
--   theo `cost_centers.usali_department`, kèm: tỷ trọng, tháng trước, % thay đổi, CPOR (chi phí ÷ đêm phòng bán)
--   và các khoản mục lớn nhất của từng bộ phận. Trung tâm chi phí chưa gán bộ phận → nhóm riêng (department rỗng).
--   Chỉ ĐỌC, dùng lại quyền report.view.rpt_opex (cùng nguồn số liệu với RPT_OPEX).
--   Chưa có doanh thu theo bộ phận (doanh thu phòng chưa vào hệ thống) nên chưa có "lợi nhuận bộ phận".
-- ============================================================================
create or replace function public.usali_report(p_property uuid, p_month text default null)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_month text := coalesce(p_month, to_char((now() at time zone 'Asia/Ho_Chi_Minh')::date, 'YYYY-MM'));
  v_prev text;
  v_cur jsonb;
  v_old jsonb;
  v_rows jsonb;
  v_total numeric;
  v_prev_total numeric;
  v_rs numeric;
  v_prs numeric;
begin
  perform public.require_perm(p_property, 'report.view.rpt_opex');
  if v_month !~ '^\d{4}-(0[1-9]|1[0-2])$' then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  v_prev := to_char(((v_month || '-01')::date - interval '1 month')::date, 'YYYY-MM');
  v_cur := public._report_opex(p_property, jsonb_build_object('month', v_month));
  v_old := public._report_opex(p_property, jsonb_build_object('month', v_prev));
  v_rs := coalesce((v_cur -> 'totals' ->> 'rooms_sold')::numeric, 0);
  v_prs := coalesce((v_old -> 'totals' ->> 'rooms_sold')::numeric, 0);
  v_total := coalesce((v_cur -> 'totals' ->> 'total_cost')::numeric, 0);
  v_prev_total := coalesce((v_old -> 'totals' ->> 'total_cost')::numeric, 0);

  with cur as (
    select coalesce(cc.usali_department, '') as dept,
      x ->> 'expense_category_name' as cat,
      (x ->> 'total_cost')::numeric as cost
    from jsonb_array_elements(v_cur -> 'rows') x
    left join public.cost_centers cc on cc.id = nullif(x ->> 'cost_center_id', '')::uuid
  ),
  old as (
    select coalesce(cc.usali_department, '') as dept, sum((x ->> 'total_cost')::numeric) as cost
    from jsonb_array_elements(v_old -> 'rows') x
    left join public.cost_centers cc on cc.id = nullif(x ->> 'cost_center_id', '')::uuid
    group by 1
  ),
  cur_dept as (select dept, sum(cost) as cost from cur group by dept),
  depts as (
    select dept from cur_dept union select dept from old
  ),
  cats as (
    select dept, jsonb_agg(jsonb_build_object('name', coalesce(cat, ''), 'total_cost', c) order by c desc) as items
    from (
      select dept, cat, sum(cost) as c, row_number() over (partition by dept order by sum(cost) desc) as rn
      from cur group by dept, cat
    ) q where rn <= 5 group by dept
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'department', d.dept,
      'total_cost', coalesce(cd.cost, 0),
      'share_pct', case when v_total > 0 then round(coalesce(cd.cost, 0) / v_total * 100, 1) end,
      'prev_cost', coalesce(o.cost, 0),
      'change_pct', case when coalesce(o.cost, 0) > 0
        then round((coalesce(cd.cost, 0) - o.cost) / o.cost * 100, 1) end,
      'cpor', case when v_rs > 0 then round(coalesce(cd.cost, 0) / v_rs, 2) end,
      'categories', coalesce(ct.items, '[]'::jsonb)
    ) order by coalesce(cd.cost, 0) desc, d.dept), '[]'::jsonb)
  into v_rows
  from depts d
  left join cur_dept cd on cd.dept = d.dept
  left join old o on o.dept = d.dept
  left join cats ct on ct.dept = d.dept;

  return jsonb_build_object('ok', true, 'month', v_month, 'prev_month', v_prev,
    'rooms_sold', v_rs, 'prev_rooms_sold', v_prs, 'rows', v_rows,
    'totals', jsonb_build_object('total_cost', v_total, 'prev_cost', v_prev_total,
      'change_pct', case when v_prev_total > 0 then round((v_total - v_prev_total) / v_prev_total * 100, 1) end,
      'cpor', case when v_rs > 0 then round(v_total / v_rs, 2) end));
end;
$$;
revoke all on function public.usali_report(uuid, text) from public, anon, authenticated;
grant execute on function public.usali_report(uuid, text) to authenticated;
