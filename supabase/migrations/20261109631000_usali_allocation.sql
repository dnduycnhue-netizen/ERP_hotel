-- ============================================================================
-- Q347 — Phân bổ chi phí chung cho báo cáo USALI (P3 "phân bổ chi phí chung")
--   * Quy tắc phân bổ theo khách sạn: bộ phận nguồn (vd A&G, Utilities) chia X% chi phí về các bộ phận đích
--     (vd Rooms, F&B). Mỗi bộ phận nguồn: tổng % ≤ 100 (phần còn lại ở lại bộ phận nguồn).
--   * Một cấp: chi phí nhận được từ bộ phận khác KHÔNG được phân bổ tiếp (tránh vòng lặp).
--   * Tên bộ phận phải là bộ phận USALI đang có ở ít nhất một trung tâm chi phí của tổ chức.
--   * usali_report trả thêm allocated_out / allocated_in / after_cost cho từng bộ phận; tổng không đổi
--     (sai khác làm tròn tối đa vài đồng).
--   * Quyền mới usali.allocation.manage (đặt quy tắc); xem quy tắc dùng report.view.rpt_opex.
-- ============================================================================

insert into public.permissions (code, module, name_vi, description_vi, risk_level, sort_order)
values
  ('usali.allocation.manage', 'Báo cáo', 'Đặt quy tắc phân bổ chi phí chung',
   'Đặt tỷ lệ phân bổ chi phí của bộ phận chung (A&G, điện nước…) về các bộ phận kinh doanh trong báo cáo USALI.',
   'sensitive', 1401)
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_code)
select r.id, g.code
from public.roles r
join (values
  ('chief_accountant', 'usali.allocation.manage'), ('cost_controller', 'usali.allocation.manage'),
  ('owner', 'usali.allocation.manage'), ('sm_owner', 'usali.allocation.manage')
) as g(role_code, code) on g.role_code = r.code
where r.is_system
on conflict do nothing;

create table if not exists public.usali_allocations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  source_department text not null check (btrim(source_department) <> ''),
  target_department text not null check (btrim(target_department) <> ''),
  pct numeric(7,4) not null check (pct > 0 and pct <= 100),
  updated_by uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (property_id, source_department, target_department),
  check (source_department <> target_department)
);
create index if not exists usali_allocations_property_idx on public.usali_allocations (property_id);

alter table public.usali_allocations enable row level security;
drop policy if exists usali_allocations_select on public.usali_allocations;
create policy usali_allocations_select on public.usali_allocations for select to authenticated
  using (property_id in (select public.my_property_ids())
    and (select public.has_perm(property_id, 'report.view.rpt_opex')));
revoke all on public.usali_allocations from anon, authenticated;
grant select on public.usali_allocations to authenticated;

drop trigger if exists trg_usali_allocations_updated_at on public.usali_allocations;
create trigger trg_usali_allocations_updated_at before update on public.usali_allocations
  for each row execute function public.set_updated_at();
drop trigger if exists trg_usali_allocations_audit on public.usali_allocations;
create trigger trg_usali_allocations_audit after insert or update or delete on public.usali_allocations
  for each row execute function public.audit_trigger();

-- Danh sách quy tắc + bộ phận USALI đang có để chọn.
create or replace function public.usali_allocation_list(p_property uuid)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_org uuid;
begin
  perform public.require_perm(p_property, 'report.view.rpt_opex');
  select org_id into v_org from public.properties where id = p_property;
  return jsonb_build_object('ok', true,
    'editable', public.has_perm(p_property, 'usali.allocation.manage'),
    'departments', coalesce((select jsonb_agg(d order by d) from (
      select distinct btrim(usali_department) as d from public.cost_centers
      where org_id = v_org and nullif(btrim(usali_department), '') is not null) q), '[]'::jsonb),
    'sources', coalesce((select jsonb_agg(s order by (s ->> 'source_department')) from (
      select jsonb_build_object('source_department', source_department,
        'targets', jsonb_agg(jsonb_build_object('target_department', target_department, 'pct', pct) order by target_department)) as s
      from public.usali_allocations where property_id = p_property group by source_department) q), '[]'::jsonb));
end;
$$;
revoke all on function public.usali_allocation_list(uuid) from public, anon, authenticated;
grant execute on function public.usali_allocation_list(uuid) to authenticated;

-- Thay toàn bộ quy tắc của một bộ phận nguồn (p_lines rỗng = xóa).
create or replace function public.usali_allocation_save(p_property uuid, p_source text, p_lines jsonb)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_org uuid;
  v_src text := btrim(coalesce(p_source, ''));
  v_total numeric := 0;
  v_n integer;
  v_line jsonb;
  v_tgt text;
  v_pct numeric;
  v_seen text[] := '{}';
begin
  perform public.require_perm(p_property, 'usali.allocation.manage');
  select org_id into v_org from public.properties where id = p_property;
  if v_src = '' or p_lines is null or jsonb_typeof(p_lines) <> 'array' then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  if not exists (select 1 from public.cost_centers where org_id = v_org and btrim(usali_department) = v_src) then
    raise exception 'ERR_USALI_DEPARTMENT_UNKNOWN';
  end if;
  v_n := jsonb_array_length(p_lines);
  for v_line in select * from jsonb_array_elements(p_lines) loop
    v_tgt := btrim(coalesce(v_line ->> 'target_department', ''));
    begin
      v_pct := (v_line ->> 'pct')::numeric;
    exception when others then
      raise exception 'ERR_INVALID_VALUE';
    end;
    if v_tgt = '' or v_pct is null or v_pct <= 0 or v_pct > 100 or v_tgt = v_src or v_tgt = any(v_seen) then
      raise exception 'ERR_INVALID_VALUE';
    end if;
    if not exists (select 1 from public.cost_centers where org_id = v_org and btrim(usali_department) = v_tgt) then
      raise exception 'ERR_USALI_DEPARTMENT_UNKNOWN';
    end if;
    -- một cấp: đích không được là bộ phận nguồn của quy tắc khác
    if exists (select 1 from public.usali_allocations
      where property_id = p_property and source_department = v_tgt) then
      raise exception 'ERR_USALI_ALLOCATION_CHAIN';
    end if;
    v_seen := v_seen || v_tgt;
    v_total := v_total + v_pct;
  end loop;
  if v_total > 100 then
    raise exception 'ERR_USALI_ALLOCATION_OVER_100';
  end if;
  -- nguồn này không được đang là đích của quy tắc khác (một cấp)
  if v_n > 0 and exists (select 1 from public.usali_allocations
    where property_id = p_property and target_department = v_src and source_department <> v_src) then
    raise exception 'ERR_USALI_ALLOCATION_CHAIN';
  end if;

  delete from public.usali_allocations where property_id = p_property and source_department = v_src;
  for v_line in select * from jsonb_array_elements(p_lines) loop
    insert into public.usali_allocations (org_id, property_id, source_department, target_department, pct)
    values (v_org, p_property, v_src, btrim(v_line ->> 'target_department'), (v_line ->> 'pct')::numeric);
  end loop;
  return jsonb_build_object('ok', true, 'source', v_src, 'lines', v_n, 'total_pct', v_total);
end;
$$;
revoke all on function public.usali_allocation_save(uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.usali_allocation_save(uuid, text, jsonb) to authenticated;

-- usali_report: thêm phân bổ (allocated_out / allocated_in / after_cost).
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
  v_has_alloc boolean;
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
  v_has_alloc := exists (select 1 from public.usali_allocations where property_id = p_property);

  with cur as (
    select coalesce(btrim(cc.usali_department), '') as dept,
      x ->> 'expense_category_name' as cat,
      (x ->> 'total_cost')::numeric as cost
    from jsonb_array_elements(v_cur -> 'rows') x
    left join public.cost_centers cc on cc.id = nullif(x ->> 'cost_center_id', '')::uuid
  ),
  old as (
    select coalesce(btrim(cc.usali_department), '') as dept, sum((x ->> 'total_cost')::numeric) as cost
    from jsonb_array_elements(v_old -> 'rows') x
    left join public.cost_centers cc on cc.id = nullif(x ->> 'cost_center_id', '')::uuid
    group by 1
  ),
  cur_dept as (select dept, sum(cost) as cost from cur group by dept),
  alloc as (
    select a.source_department, a.target_department, a.pct,
      round(coalesce(cd.cost, 0) * a.pct / 100, 2) as amt
    from public.usali_allocations a
    left join cur_dept cd on cd.dept = a.source_department
    where a.property_id = p_property
  ),
  alloc_out as (select source_department as dept, sum(amt) as amt from alloc group by 1),
  alloc_in as (select target_department as dept, sum(amt) as amt from alloc group by 1),
  depts as (
    select dept from cur_dept union select dept from old
    union select dept from alloc_out union select dept from alloc_in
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
      'allocated_out', coalesce(ao.amt, 0),
      'allocated_in', coalesce(ai.amt, 0),
      'after_cost', coalesce(cd.cost, 0) - coalesce(ao.amt, 0) + coalesce(ai.amt, 0),
      'after_cpor', case when v_rs > 0
        then round((coalesce(cd.cost, 0) - coalesce(ao.amt, 0) + coalesce(ai.amt, 0)) / v_rs, 2) end,
      'categories', coalesce(ct.items, '[]'::jsonb)
    ) order by coalesce(cd.cost, 0) desc, d.dept), '[]'::jsonb)
  into v_rows
  from depts d
  left join cur_dept cd on cd.dept = d.dept
  left join old o on o.dept = d.dept
  left join alloc_out ao on ao.dept = d.dept
  left join alloc_in ai on ai.dept = d.dept
  left join cats ct on ct.dept = d.dept;

  return jsonb_build_object('ok', true, 'month', v_month, 'prev_month', v_prev,
    'rooms_sold', v_rs, 'prev_rooms_sold', v_prs, 'has_allocation', v_has_alloc, 'rows', v_rows,
    'totals', jsonb_build_object('total_cost', v_total, 'prev_cost', v_prev_total,
      'change_pct', case when v_prev_total > 0 then round((v_total - v_prev_total) / v_prev_total * 100, 1) end,
      'cpor', case when v_rs > 0 then round(v_total / v_rs, 2) end));
end;
$$;
revoke all on function public.usali_report(uuid, text) from public, anon, authenticated;
grant execute on function public.usali_report(uuid, text) to authenticated;
