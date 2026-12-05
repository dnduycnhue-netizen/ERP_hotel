-- ============================================================================
-- Q350 — Sổ cấp phát đồng phục (P3 "đồng phục")
--   * Cấp đồng phục cho nhân viên (mã NV + tên nhập tay, vì hệ thống không có danh sách nhân sự): tên đồ, cỡ,
--     số lượng, giá trị đền bù mỗi cái, bộ phận, ngày cấp, ghi chú.
--   * Trạng thái: issued (đang giữ) → returned (đã trả) | lost (mất/hỏng, kèm khoản trừ lương đề xuất) ;
--     issued → voided (cấp nhầm, có lý do). Không sửa, không xóa.
--   * Đánh dấu MẤT (có khoản trừ) và hủy phiếu của người khác cần uniform.manage; người cấp tự hủy phiếu của mình trong ngày cấp.
--   * Không ghi sổ kho (đồng phục chưa là mặt hàng kho); khoản trừ chỉ là đề xuất cho kế toán/nhân sự.
--   * Báo cáo: đang giữ theo nhân viên (số lượng, giá trị), quá hạn trả (nhân viên nghỉ việc chưa trả), mất trong kỳ.
-- ============================================================================

insert into public.permissions (code, module, name_vi, description_vi, risk_level, sort_order)
values
  ('uniform.issue', 'Vận hành', 'Cấp phát và nhận lại đồng phục',
   'Cấp đồng phục cho nhân viên, ghi nhận trả lại; xem các phiếu do mình cấp.', 'normal', 480),
  ('uniform.view', 'Vận hành', 'Xem sổ và báo cáo đồng phục',
   'Xem toàn bộ sổ cấp phát đồng phục và báo cáo đồ đang giữ, đồ mất.', 'normal', 481),
  ('uniform.manage', 'Vận hành', 'Xử lý đồng phục mất và hủy phiếu',
   'Đánh dấu đồng phục mất kèm khoản trừ đề xuất; hủy phiếu cấp của người khác.', 'sensitive', 482)
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_code)
select r.id, g.code
from public.roles r
join (values
  ('hk_supervisor', 'uniform.issue'), ('sm_housekeeping', 'uniform.issue'), ('storekeeper', 'uniform.issue'),
  ('gm', 'uniform.view'), ('owner', 'uniform.view'), ('sm_owner', 'uniform.view'),
  ('cost_controller', 'uniform.view'), ('internal_audit', 'uniform.view'), ('sm_manager', 'uniform.view'),
  ('chief_accountant', 'uniform.view'), ('hk_supervisor', 'uniform.view'),
  ('gm', 'uniform.manage'), ('sm_manager', 'uniform.manage')
) as g(role_code, code) on g.role_code = r.code
where r.is_system
on conflict do nothing;

create table if not exists public.uniform_issues (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  legal_entity_id uuid not null references public.legal_entities(id),
  property_id uuid not null references public.properties(id),
  employee_code text not null check (btrim(employee_code) <> '' and char_length(employee_code) <= 30),
  employee_name text not null check (btrim(employee_name) <> '' and char_length(employee_name) <= 120),
  department text check (department is null or char_length(department) <= 80),
  item_name text not null check (btrim(item_name) <> '' and char_length(item_name) <= 80),
  size text check (size is null or char_length(size) <= 20),
  qty integer not null check (qty >= 1 and qty <= 20),
  unit_value numeric(18,2) not null default 0 check (unit_value >= 0),
  issued_date date not null,
  status text not null default 'issued' check (status in ('issued', 'returned', 'lost', 'voided')),
  resolved_date date,
  deduction_amount numeric(18,2) check (deduction_amount is null or deduction_amount >= 0),
  resolve_note text check (resolve_note is null or char_length(resolve_note) <= 300),
  note text check (note is null or char_length(note) <= 300),
  resolved_by uuid references auth.users(id),
  resolved_at timestamptz,
  created_by uuid not null references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((status = 'issued') = (resolved_at is null)),
  check (status <> 'lost' or deduction_amount is not null),
  check (status not in ('voided', 'lost') or resolve_note is not null)
);
create index if not exists uniform_issues_property_idx on public.uniform_issues (property_id, status, issued_date);
create index if not exists uniform_issues_employee_idx on public.uniform_issues (property_id, employee_code);

alter table public.uniform_issues enable row level security;
drop policy if exists uniform_issues_select on public.uniform_issues;
create policy uniform_issues_select on public.uniform_issues for select to authenticated
  using (
    property_id in (select public.my_property_ids())
    and (
      (select public.has_perm(property_id, 'uniform.view'))
      or (created_by = auth.uid() and (select public.has_perm(property_id, 'uniform.issue')))
    )
  );
revoke all on public.uniform_issues from anon, authenticated;
grant select on public.uniform_issues to authenticated;

drop trigger if exists trg_uniform_issues_updated_at on public.uniform_issues;
create trigger trg_uniform_issues_updated_at before update on public.uniform_issues
  for each row execute function public.set_updated_at();
drop trigger if exists trg_uniform_issues_audit on public.uniform_issues;
create trigger trg_uniform_issues_audit after insert or update or delete on public.uniform_issues
  for each row execute function public.audit_trigger();

create or replace function public.uniform_issue(
  p_property uuid, p_employee_code text, p_employee_name text, p_department text,
  p_item_name text, p_size text, p_qty integer, p_unit_value numeric, p_date date, p_note text)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_org uuid;
  v_entity uuid;
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_date date := coalesce(p_date, v_today);
  v_id uuid;
begin
  perform public.require_perm(p_property, 'uniform.issue');
  select org_id, legal_entity_id into v_org, v_entity from public.properties where id = p_property;
  if nullif(btrim(p_employee_code), '') is null or nullif(btrim(p_employee_name), '') is null
     or nullif(btrim(p_item_name), '') is null
     or char_length(btrim(p_employee_code)) > 30 or char_length(btrim(p_employee_name)) > 120
     or char_length(btrim(p_item_name)) > 80
     or p_qty is null or p_qty < 1 or p_qty > 20
     or coalesce(p_unit_value, 0) < 0
     or v_date > v_today or v_date < v_today - 7 then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  insert into public.uniform_issues (org_id, legal_entity_id, property_id, employee_code, employee_name,
    department, item_name, size, qty, unit_value, issued_date, note)
  values (v_org, v_entity, p_property, upper(btrim(p_employee_code)), btrim(p_employee_name),
    nullif(btrim(p_department), ''), btrim(p_item_name), nullif(btrim(p_size), ''), p_qty,
    coalesce(p_unit_value, 0), v_date, nullif(btrim(p_note), ''))
  returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id);
end;
$$;
revoke all on function public.uniform_issue(uuid, text, text, text, text, text, integer, numeric, date, text) from public, anon, authenticated;
grant execute on function public.uniform_issue(uuid, text, text, text, text, text, integer, numeric, date, text) to authenticated;

-- Ghi nhận trả lại (người cấp hoặc người có uniform.manage/uniform.issue ở khách sạn).
create or replace function public.uniform_return(p_property uuid, p_id uuid, p_note text default null)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_row public.uniform_issues%rowtype;
begin
  perform public.require_perm(p_property, 'uniform.issue');
  select * into v_row from public.uniform_issues where id = p_id and property_id = p_property for update;
  if not found then
    raise exception 'ERR_UNIFORM_NOT_FOUND';
  end if;
  if v_row.status <> 'issued' then
    raise exception 'ERR_INVALID_STATUS';
  end if;
  update public.uniform_issues
     set status = 'returned', resolved_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date,
         resolved_by = auth.uid(), resolved_at = now(), resolve_note = nullif(btrim(p_note), '')
   where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id);
end;
$$;
revoke all on function public.uniform_return(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.uniform_return(uuid, uuid, text) to authenticated;

-- Đánh dấu mất / hỏng kèm khoản trừ đề xuất (0 ≤ khoản trừ ≤ qty × unit_value); cần uniform.manage và lý do.
create or replace function public.uniform_mark_lost(p_property uuid, p_id uuid, p_deduction numeric, p_reason text)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_row public.uniform_issues%rowtype;
begin
  perform public.require_perm(p_property, 'uniform.manage');
  select * into v_row from public.uniform_issues where id = p_id and property_id = p_property for update;
  if not found then
    raise exception 'ERR_UNIFORM_NOT_FOUND';
  end if;
  if p_reason is null or char_length(btrim(p_reason)) < 3 then
    raise exception 'ERR_REASON_REQUIRED';
  end if;
  if v_row.status <> 'issued' then
    raise exception 'ERR_INVALID_STATUS';
  end if;
  if p_deduction is null or p_deduction < 0 or p_deduction > v_row.qty * v_row.unit_value then
    raise exception 'ERR_UNIFORM_DEDUCTION_OVER';
  end if;
  update public.uniform_issues
     set status = 'lost', resolved_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date,
         deduction_amount = p_deduction, resolve_note = btrim(p_reason),
         resolved_by = auth.uid(), resolved_at = now()
   where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id, 'deduction_amount', p_deduction);
end;
$$;
revoke all on function public.uniform_mark_lost(uuid, uuid, numeric, text) from public, anon, authenticated;
grant execute on function public.uniform_mark_lost(uuid, uuid, numeric, text) to authenticated;

-- Hủy phiếu cấp nhầm: người cấp hủy phiếu của mình trong ngày cấp, hoặc uniform.manage; cần lý do.
create or replace function public.uniform_void(p_property uuid, p_id uuid, p_reason text)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_row public.uniform_issues%rowtype;
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:uniform.issue';
  end if;
  select * into v_row from public.uniform_issues where id = p_id and property_id = p_property for update;
  if not found then
    raise exception 'ERR_UNIFORM_NOT_FOUND';
  end if;
  if not public.has_perm(p_property, 'uniform.manage') then
    perform public.require_perm(p_property, 'uniform.issue');
    if v_row.created_by <> auth.uid()
       or (v_row.created_at at time zone 'Asia/Ho_Chi_Minh')::date <> v_today then
      raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:uniform.manage';
    end if;
  end if;
  if p_reason is null or char_length(btrim(p_reason)) < 3 then
    raise exception 'ERR_REASON_REQUIRED';
  end if;
  if v_row.status <> 'issued' then
    raise exception 'ERR_INVALID_STATUS';
  end if;
  update public.uniform_issues
     set status = 'voided', resolved_date = v_today, resolve_note = btrim(p_reason),
         resolved_by = auth.uid(), resolved_at = now()
   where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id);
end;
$$;
revoke all on function public.uniform_void(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.uniform_void(uuid, uuid, text) to authenticated;

-- Danh sách (lọc trạng thái, mã/tên nhân viên): uniform.view thấy tất cả; chỉ uniform.issue thấy phiếu của mình.
create or replace function public.uniform_list(p_property uuid, p_status text default null, p_search text default null)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_all boolean := public.has_perm(p_property, 'uniform.view');
  v_can_issue boolean := public.has_perm(p_property, 'uniform.issue');
  v_q text := nullif(btrim(coalesce(p_search, '')), '');
begin
  if not v_all and not v_can_issue then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:uniform.view';
  end if;
  if p_status is not null and p_status not in ('issued', 'returned', 'lost', 'voided') then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  return jsonb_build_object('ok', true, 'can_issue', v_can_issue, 'can_see_all', v_all,
    'can_manage', public.has_perm(p_property, 'uniform.manage'), 'me', auth.uid(),
    'rows', coalesce((select jsonb_agg(jsonb_build_object(
        'id', u.id, 'employee_code', u.employee_code, 'employee_name', u.employee_name,
        'department', u.department, 'item_name', u.item_name, 'size', u.size, 'qty', u.qty,
        'unit_value', u.unit_value, 'issued_date', u.issued_date, 'status', u.status,
        'resolved_date', u.resolved_date, 'deduction_amount', u.deduction_amount,
        'resolve_note', u.resolve_note, 'note', u.note,
        'created_by', u.created_by, 'created_by_name', p.full_name)
      order by u.issued_date desc, u.created_at desc)
      from (select * from public.uniform_issues
        where property_id = p_property and (p_status is null or status = p_status)
          and (v_all or created_by = auth.uid())
          and (v_q is null or employee_code ilike '%' || v_q || '%' or employee_name ilike '%' || v_q || '%')
        order by issued_date desc, created_at desc limit 500) u
      left join public.profiles p on p.id = u.created_by), '[]'::jsonb));
end;
$$;
revoke all on function public.uniform_list(uuid, text, text) from public, anon, authenticated;
grant execute on function public.uniform_list(uuid, text, text) to authenticated;

-- Báo cáo: đang giữ theo nhân viên + mất trong kỳ.
create or replace function public.uniform_report(p_property uuid, p_from date, p_to date)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  perform public.require_perm(p_property, 'uniform.view');
  if p_from is null or p_to is null or p_from > p_to or p_to - p_from > 366 then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  return jsonb_build_object('ok', true, 'from', p_from, 'to', p_to,
    'holding', coalesce((select jsonb_agg(jsonb_build_object(
        'employee_code', employee_code, 'employee_name', employee_name, 'department', department,
        'qty', qty, 'value', val, 'oldest_issued', oldest, 'days_held', v_today - oldest)
      order by val desc, employee_code)
      from (select employee_code, max(employee_name) as employee_name, max(department) as department,
          sum(qty) as qty, sum(qty * unit_value) as val, min(issued_date) as oldest
        from public.uniform_issues where property_id = p_property and status = 'issued'
        group by employee_code) q), '[]'::jsonb),
    'lost', coalesce((select jsonb_agg(jsonb_build_object(
        'employee_code', employee_code, 'employee_name', employee_name, 'item_name', item_name,
        'qty', qty, 'value', qty * unit_value, 'deduction_amount', deduction_amount,
        'resolved_date', resolved_date, 'resolve_note', resolve_note) order by resolved_date desc)
      from public.uniform_issues where property_id = p_property and status = 'lost'
        and resolved_date between p_from and p_to), '[]'::jsonb),
    'totals', jsonb_build_object(
      'holding_qty', coalesce((select sum(qty) from public.uniform_issues where property_id = p_property and status = 'issued'), 0),
      'holding_value', coalesce((select sum(qty * unit_value) from public.uniform_issues where property_id = p_property and status = 'issued'), 0),
      'holding_employees', (select count(distinct employee_code) from public.uniform_issues where property_id = p_property and status = 'issued'),
      'lost_qty', coalesce((select sum(qty) from public.uniform_issues where property_id = p_property and status = 'lost' and resolved_date between p_from and p_to), 0),
      'lost_value', coalesce((select sum(qty * unit_value) from public.uniform_issues where property_id = p_property and status = 'lost' and resolved_date between p_from and p_to), 0),
      'lost_deduction', coalesce((select sum(deduction_amount) from public.uniform_issues where property_id = p_property and status = 'lost' and resolved_date between p_from and p_to), 0)));
end;
$$;
revoke all on function public.uniform_report(uuid, date, date) from public, anon, authenticated;
grant execute on function public.uniform_report(uuid, date, date) to authenticated;
