-- ============================================================================
-- Q330 — Ngân sách chi phí vận hành (M09c)
--   * Ngân sách theo tháng × khoản mục chi phí, mỗi khách sạn.
--   * So với chi phí thực tế lấy từ báo cáo RPT_OPEX (xuất kho mục đích + hủy,
--     dịch vụ đã nghiệm thu, hóa đơn đã duyệt) — không ghi thêm dữ liệu chi phí.
--   * Quyền: budget.manage (lập/sửa/sao chép), budget.view (chỉ xem).
--   * Chỉ lập/sửa được từ THÁNG HIỆN TẠI trở đi (tháng đã qua bị khóa).
-- ============================================================================

insert into public.permissions (code, module, name_vi, description_vi, risk_level, sort_order)
values
  ('budget.manage', 'Tài chính', 'Lập ngân sách chi phí',
   'Lập, sửa, sao chép ngân sách chi phí theo tháng và khoản mục; xem so sánh với thực tế.', 'sensitive', 811),
  ('budget.view', 'Tài chính', 'Xem ngân sách chi phí',
   'Chỉ xem ngân sách và so sánh với chi phí thực tế.', 'normal', 812)
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_code)
select r.id, g.code
from public.roles r
join (values
  ('gm', 'budget.manage'), ('sm_manager', 'budget.manage'),
  ('cost_controller', 'budget.manage'), ('chief_accountant', 'budget.manage'),
  ('owner', 'budget.view'), ('sm_owner', 'budget.view'),
  ('internal_audit', 'budget.view'), ('accountant', 'budget.view')
) as g(role_code, code) on g.role_code = r.code
where r.is_system
on conflict do nothing;

create table if not exists public.opex_budgets (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id),
  month date not null check (month = date_trunc('month', month)::date),
  expense_category_id uuid not null,
  amount numeric(18,2) not null check (amount >= 0),
  set_by uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (property_id, month, expense_category_id),
  foreign key (expense_category_id, org_id)
    references public.expense_categories(id, org_id)
);

alter table public.opex_budgets enable row level security;
drop policy if exists opex_budgets_select on public.opex_budgets;
create policy opex_budgets_select on public.opex_budgets for select to authenticated
  using (
    property_id in (select public.my_property_ids())
    and (public.has_perm(property_id, 'budget.manage')
      or public.has_perm(property_id, 'budget.view'))
  );
revoke insert, update, delete on public.opex_budgets from anon, authenticated;

drop trigger if exists trg_opex_budgets_updated_at on public.opex_budgets;
create trigger trg_opex_budgets_updated_at before update on public.opex_budgets
  for each row execute function public.set_updated_at();
drop trigger if exists trg_opex_budgets_audit on public.opex_budgets;
create trigger trg_opex_budgets_audit after insert or update or delete on public.opex_budgets
  for each row execute function public.audit_trigger();

-- Chuẩn hóa 'YYYY-MM' → ngày đầu tháng; sai định dạng → ERR_INVALID_VALUE.
create or replace function public._budget_month(p_month text)
returns date
language plpgsql immutable
as $$
begin
  if p_month is null or p_month !~ '^\d{4}-(0[1-9]|1[0-2])$' then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  return (p_month || '-01')::date;
end;
$$;
revoke all on function public._budget_month(text) from public, anon, authenticated;

-- So sánh ngân sách với thực tế của một tháng.
create or replace function public.budget_get(p_property uuid, p_month text)
returns jsonb
language plpgsql stable security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_manage boolean;
  v_month date;
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_cur date := date_trunc('month', (now() at time zone 'Asia/Ho_Chi_Minh'))::date;
  v_org uuid;
  v_opex jsonb;
  v_days integer;
  v_elapsed integer;
  v_rows jsonb;
  v_btotal numeric;
  v_atotal numeric;
begin
  v_manage := public.has_perm(p_property, 'budget.manage');
  if not (v_manage or public.has_perm(p_property, 'budget.view')) then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:budget.view';
  end if;
  v_month := public._budget_month(p_month);
  select org_id into v_org from public.properties where id = p_property;

  v_opex := public._report_opex(p_property, jsonb_build_object('month', p_month));
  v_days := extract(day from (v_month + interval '1 month' - interval '1 day'))::integer;
  v_elapsed := case when v_month = v_cur then extract(day from v_today)::integer end;

  with actual as (
    select nullif(x ->> 'expense_category_id', '')::uuid as category_id,
      sum((x ->> 'total_cost')::numeric) as amount
    from jsonb_array_elements(v_opex -> 'rows') x
    group by 1
  ),
  bud as (
    select expense_category_id as category_id, amount
    from public.opex_budgets
    where property_id = p_property and month = v_month
  ),
  merged as (
    select coalesce(b.category_id, a.category_id) as category_id,
      b.amount as budget, coalesce(a.amount, 0) as actual,
      (b.category_id is not null) as has_budget
    from bud b full outer join actual a on a.category_id = b.category_id
  ),
  calc as (
    select m.*, ec.code, ec.name,
      case when m.has_budget then m.actual - m.budget end as variance,
      case when m.has_budget and m.budget > 0
        then round(m.actual / m.budget * 100, 1) end as used_pct,
      case when v_elapsed is not null and v_elapsed > 0
        then round(m.actual / v_elapsed * v_days, 2) end as forecast
    from merged m left join public.expense_categories ec on ec.id = m.category_id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'expense_category_id', category_id,
      'code', code, 'name', name,
      'budget', budget, 'actual', actual, 'variance', variance,
      'used_pct', used_pct, 'forecast', forecast,
      'status', case
        when not has_budget and actual > 0 then 'no_budget'
        when not has_budget then 'none'
        when budget = 0 and actual > 0 then 'over'
        when budget > 0 and actual > budget then 'over'
        when budget > 0 and actual >= budget * 0.8 then 'warn'
        else 'ok' end,
      'forecast_over', (has_budget and forecast is not null
        and forecast > budget and actual <= budget)
    ) order by (case when has_budget then 0 else 1 end), name nulls last), '[]'::jsonb),
    sum(budget), sum(actual)
  into v_rows, v_btotal, v_atotal
  from calc;

  return jsonb_build_object(
    'ok', true, 'month', p_month,
    'editable', v_manage and v_month >= v_cur,
    'is_current_month', v_month = v_cur,
    'days_in_month', v_days, 'days_elapsed', v_elapsed,
    'rows', v_rows,
    'categories', case when v_manage then coalesce((
      select jsonb_agg(jsonb_build_object('id', ec.id, 'code', ec.code, 'name', ec.name)
        order by ec.name)
      from public.expense_categories ec where ec.org_id = v_org), '[]'::jsonb)
      else '[]'::jsonb end,
    'totals', jsonb_build_object(
      'budget', coalesce(v_btotal, 0), 'actual', coalesce(v_atotal, 0),
      'variance', case when v_btotal is not null
        then coalesce(v_atotal, 0) - v_btotal end,
      'used_pct', case when coalesce(v_btotal, 0) > 0
        then round(coalesce(v_atotal, 0) / v_btotal * 100, 1) end)
  );
end;
$$;
revoke all on function public.budget_get(uuid, text) from public, anon, authenticated;
grant execute on function public.budget_get(uuid, text) to authenticated;

-- Lưu ngân sách: [{expense_category_id, amount | null}], null = xóa dòng.
create or replace function public.budget_save(p_property uuid, p_month text, p_lines jsonb)
returns jsonb
language plpgsql security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_month date;
  v_cur date := date_trunc('month', (now() at time zone 'Asia/Ho_Chi_Minh'))::date;
  v_org uuid;
  v_line jsonb;
  v_cat uuid;
  v_amt numeric;
  v_set integer := 0;
  v_del integer := 0;
begin
  perform public.require_perm(p_property, 'budget.manage');
  v_month := public._budget_month(p_month);
  if v_month < v_cur then raise exception 'ERR_BUDGET_LOCKED'; end if;
  if v_month > v_cur + interval '12 months' then raise exception 'ERR_INVALID_VALUE'; end if;
  if p_lines is null or jsonb_typeof(p_lines) <> 'array'
    or jsonb_array_length(p_lines) = 0 then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  select org_id into v_org from public.properties where id = p_property;

  for v_line in select * from jsonb_array_elements(p_lines) loop
    v_cat := nullif(v_line ->> 'expense_category_id', '')::uuid;
    if v_cat is null or not exists (
      select 1 from public.expense_categories where id = v_cat and org_id = v_org) then
      raise exception 'ERR_INVALID_VALUE';
    end if;
    if v_line -> 'amount' is null or jsonb_typeof(v_line -> 'amount') = 'null' then
      delete from public.opex_budgets
      where property_id = p_property and month = v_month and expense_category_id = v_cat;
      if found then v_del := v_del + 1; end if;
    else
      v_amt := (v_line ->> 'amount')::numeric;
      if v_amt < 0 or v_amt > 100000000000 then raise exception 'ERR_INVALID_VALUE'; end if;
      insert into public.opex_budgets (org_id, property_id, month, expense_category_id, amount)
      values (v_org, p_property, v_month, v_cat, round(v_amt, 2))
      on conflict (property_id, month, expense_category_id) do update set
        amount = excluded.amount, set_by = auth.uid();
      v_set := v_set + 1;
    end if;
  end loop;

  return jsonb_build_object('ok', true, 'saved', v_set, 'deleted', v_del);
end;
$$;
revoke all on function public.budget_save(uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.budget_save(uuid, text, jsonb) to authenticated;

-- Sao chép ngân sách từ tháng khác sang tháng đích; chỉ điền khoản mục chưa có, không ghi đè.
create or replace function public.budget_copy(p_property uuid, p_from text, p_to text)
returns jsonb
language plpgsql security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_from date;
  v_to date;
  v_cur date := date_trunc('month', (now() at time zone 'Asia/Ho_Chi_Minh'))::date;
  v_n integer;
begin
  perform public.require_perm(p_property, 'budget.manage');
  v_from := public._budget_month(p_from);
  v_to := public._budget_month(p_to);
  if v_from = v_to then raise exception 'ERR_INVALID_VALUE'; end if;
  if v_to < v_cur then raise exception 'ERR_BUDGET_LOCKED'; end if;
  if v_to > v_cur + interval '12 months' then raise exception 'ERR_INVALID_VALUE'; end if;

  insert into public.opex_budgets (org_id, property_id, month, expense_category_id, amount)
  select org_id, property_id, v_to, expense_category_id, amount
  from public.opex_budgets
  where property_id = p_property and month = v_from
  on conflict (property_id, month, expense_category_id) do nothing;
  get diagnostics v_n = row_count;

  return jsonb_build_object('ok', true, 'copied', v_n);
end;
$$;
revoke all on function public.budget_copy(uuid, text, text) from public, anon, authenticated;
grant execute on function public.budget_copy(uuid, text, text) to authenticated;
