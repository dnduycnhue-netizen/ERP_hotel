-- ============================================================================
-- Q320 — 20261109609000_maintenance_tickets  (docs/modules/M11-maintenance.md)
--   Phieu sua chua: bao su co -> nhan viec -> xong -> dong; SoD SOD_MAINT_CLOSE (nguoi dong != nguoi danh dau xong);
--   canh bao MAINTENANCE_URGENT. Khong tu doi trang thai phong.
--   * Quyen: maintenance.report/work/manage/view + alert.receive.maintenance_urgent.
--   * Bang: maintenance_tickets, maintenance_events (chi INSERT); RLS chi SELECT.
--   * RPC: maintenance_report/claim/assign/complete/close/reopen/cancel/list/get/assignees.
-- ============================================================================

insert into public.permissions (code, module, name_vi, description_vi, risk_level, sort_order)
values
  ('maintenance.report', 'Kỹ thuật', 'Báo sự cố sửa chữa',
   'Báo sự cố ở phòng/khu vực, xem phiếu, hủy phiếu của mình khi chưa nhận, đóng hoặc mở lại phiếu do mình báo.', 'normal', 411),
  ('maintenance.work', 'Kỹ thuật', 'Xử lý phiếu sửa chữa',
   'Nhận việc và ghi kết quả hoàn thành phiếu sửa chữa.', 'normal', 412),
  ('maintenance.manage', 'Kỹ thuật', 'Quản lý phiếu sửa chữa',
   'Giao việc; hủy, đóng, mở lại mọi phiếu sửa chữa.', 'sensitive', 413),
  ('maintenance.view', 'Kỹ thuật', 'Xem phiếu sửa chữa',
   'Chỉ xem danh sách và chi tiết phiếu sửa chữa.', 'normal', 414),
  ('alert.receive.maintenance_urgent', 'Cảnh báo', 'Nhận cảnh báo sự cố khẩn',
   'Nhận cảnh báo khi có phiếu sửa chữa mức khẩn.', 'normal', 1595)
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_code)
select r.id, g.code
from public.roles r
join (values
  ('hk_attendant', 'maintenance.report'), ('hk_supervisor', 'maintenance.report'),
  ('front_desk', 'maintenance.report'), ('chef', 'maintenance.report'),
  ('outlet_head', 'maintenance.report'), ('engineer', 'maintenance.report'),
  ('gm', 'maintenance.report'), ('sm_housekeeping', 'maintenance.report'),
  ('sm_frontdesk', 'maintenance.report'), ('sm_kitchen', 'maintenance.report'),
  ('sm_manager', 'maintenance.report'),
  ('engineer', 'maintenance.work'),
  ('gm', 'maintenance.manage'), ('sm_manager', 'maintenance.manage'),
  ('owner', 'maintenance.view'), ('cost_controller', 'maintenance.view'),
  ('internal_audit', 'maintenance.view'), ('sm_owner', 'maintenance.view'),
  ('engineer', 'alert.receive.maintenance_urgent'), ('gm', 'alert.receive.maintenance_urgent'),
  ('sm_manager', 'alert.receive.maintenance_urgent'), ('owner', 'alert.receive.maintenance_urgent')
) as g(role_code, code) on g.role_code = r.code
where r.is_system
on conflict do nothing;

create table if not exists public.maintenance_tickets (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  legal_entity_id uuid not null references public.legal_entities(id),
  property_id uuid not null references public.properties(id),
  doc_no text not null,
  title text not null check (btrim(title) <> '' and char_length(title) <= 120),
  description text check (description is null or char_length(description) <= 1000),
  location_kind text not null check (location_kind in ('room', 'area')),
  room_id uuid,
  area text check (area is null or char_length(btrim(area)) between 2 and 80),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  status text not null default 'open' check (status in ('open', 'in_progress', 'done', 'closed', 'cancelled')),
  reported_by uuid references auth.users(id) default auth.uid(),
  reported_at timestamptz not null default now(),
  assigned_to uuid references auth.users(id),
  assigned_at timestamptz,
  done_by uuid references auth.users(id),
  done_at timestamptz,
  resolution_note text check (resolution_note is null or char_length(resolution_note) <= 1000),
  closed_by uuid references auth.users(id),
  closed_at timestamptz,
  cancel_reason text,
  cancelled_by uuid references auth.users(id),
  cancelled_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (legal_entity_id, doc_no),
  foreign key (room_id, property_id) references public.rooms(id, property_id),
  check ((location_kind = 'room') = (room_id is not null)),
  check ((location_kind = 'area') = (area is not null))
);
create index if not exists maintenance_tickets_prop_idx on public.maintenance_tickets (property_id, status, reported_at desc);
create index if not exists maintenance_tickets_room_idx on public.maintenance_tickets (room_id) where room_id is not null;

create table if not exists public.maintenance_events (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.maintenance_tickets(id) on delete cascade,
  property_id uuid not null references public.properties(id),
  from_status text,
  to_status text not null,
  note text,
  by_user uuid references auth.users(id) default auth.uid(),
  at timestamptz not null default now()
);
create index if not exists maintenance_events_ticket_idx on public.maintenance_events (ticket_id, at);

alter table public.maintenance_tickets enable row level security;
alter table public.maintenance_events enable row level security;
drop policy if exists maintenance_tickets_select on public.maintenance_tickets;
create policy maintenance_tickets_select on public.maintenance_tickets for select to authenticated
  using (property_id in (select public.my_property_ids())
    and (public.has_perm(property_id, 'maintenance.report') or public.has_perm(property_id, 'maintenance.work')
         or public.has_perm(property_id, 'maintenance.manage') or public.has_perm(property_id, 'maintenance.view')));
drop policy if exists maintenance_events_select on public.maintenance_events;
create policy maintenance_events_select on public.maintenance_events for select to authenticated
  using (property_id in (select public.my_property_ids())
    and (public.has_perm(property_id, 'maintenance.report') or public.has_perm(property_id, 'maintenance.work')
         or public.has_perm(property_id, 'maintenance.manage') or public.has_perm(property_id, 'maintenance.view')));
revoke insert, update, delete on public.maintenance_tickets from anon, authenticated;
revoke insert, update, delete on public.maintenance_events from anon, authenticated;

drop trigger if exists trg_maintenance_tickets_updated_at on public.maintenance_tickets;
create trigger trg_maintenance_tickets_updated_at before update on public.maintenance_tickets
  for each row execute function public.set_updated_at();
drop trigger if exists trg_maintenance_tickets_audit on public.maintenance_tickets;
create trigger trg_maintenance_tickets_audit after insert or update or delete on public.maintenance_tickets
  for each row execute function public.audit_trigger();
drop trigger if exists trg_maintenance_events_immutable on public.maintenance_events;
create trigger trg_maintenance_events_immutable before update or delete on public.maintenance_events
  for each row execute function public.forbid_mutation();

-- Quyen xem chung cua khu bao tri.
create or replace function public._maint_can_see(p_property uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select public.has_perm(p_property, 'maintenance.report') or public.has_perm(p_property, 'maintenance.work')
      or public.has_perm(p_property, 'maintenance.manage') or public.has_perm(p_property, 'maintenance.view')
$$;
revoke all on function public._maint_can_see(uuid) from public, anon, authenticated;

-- Ghi mot buoc chuyen trang thai + su kien (noi bo).
create or replace function public._maint_event(p_ticket uuid, p_property uuid, p_from text, p_to text, p_note text)
returns void
language sql
security definer
set search_path = public, auth, pg_temp
as $$
  insert into public.maintenance_events (ticket_id, property_id, from_status, to_status, note)
  values (p_ticket, p_property, p_from, p_to, p_note)
$$;
revoke all on function public._maint_event(uuid, uuid, text, text, text) from public, anon, authenticated;

create or replace function public.maintenance_report(
  p_property uuid,
  p_title text,
  p_description text default null,
  p_location_kind text default 'area',
  p_room uuid default null,
  p_area text default null,
  p_priority text default 'normal'
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_prop record;
  v_title text := btrim(coalesce(p_title, ''));
  v_desc text := nullif(btrim(coalesce(p_description, '')), '');
  v_area text := nullif(btrim(coalesce(p_area, '')), '');
  v_doc text;
  v_id uuid;
begin
  perform public.require_perm(p_property, 'maintenance.report');
  select pr.org_id, pr.legal_entity_id into v_prop from public.properties pr where pr.id = p_property;
  if v_prop.org_id is null or v_title = '' or char_length(v_title) > 120
     or (v_desc is not null and char_length(v_desc) > 1000)
     or p_location_kind is null or p_location_kind not in ('room', 'area')
     or p_priority is null or p_priority not in ('low', 'normal', 'high', 'urgent')
     or (p_location_kind = 'room' and (p_room is null or not exists (
          select 1 from public.rooms r where r.id = p_room and r.property_id = p_property)))
     or (p_location_kind = 'area' and (v_area is null or char_length(v_area) < 2 or char_length(v_area) > 80)) then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;

  v_doc := public.next_doc_no(v_prop.legal_entity_id, 'MNT');
  insert into public.maintenance_tickets
    (org_id, legal_entity_id, property_id, doc_no, title, description, location_kind, room_id, area, priority)
  values
    (v_prop.org_id, v_prop.legal_entity_id, p_property, v_doc, v_title, v_desc, p_location_kind,
     case when p_location_kind = 'room' then p_room end, case when p_location_kind = 'area' then v_area end, p_priority)
  returning id into v_id;
  perform public._maint_event(v_id, p_property, null, 'open', null);

  if p_priority = 'urgent' then
    perform public._create_alert(
      p_property, 'MAINTENANCE_URGENT', 'warn', 'Sự cố sửa chữa khẩn: ' || v_title,
      jsonb_build_object('doc_no', v_doc), 'maintenance_ticket', v_id);
  end if;
  return jsonb_build_object('ok', true, 'id', v_id, 'doc_no', v_doc);
end;
$$;

create or replace function public.maintenance_claim(p_ticket uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_t record;
begin
  select t.id, t.property_id, t.status, t.assigned_to into v_t from public.maintenance_tickets t where t.id = p_ticket for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ERR_MAINT_NOT_FOUND';
  end if;
  perform public.require_perm(v_t.property_id, 'maintenance.work');
  if v_t.status <> 'open' or v_t.assigned_to is not null then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_STATUS';
  end if;
  update public.maintenance_tickets
  set status = 'in_progress', assigned_to = auth.uid(), assigned_at = now() where id = p_ticket;
  perform public._maint_event(p_ticket, v_t.property_id, 'open', 'in_progress', null);
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.maintenance_assign(p_ticket uuid, p_user uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_t record;
  v_ok boolean;
begin
  select t.id, t.property_id, t.status into v_t from public.maintenance_tickets t where t.id = p_ticket for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ERR_MAINT_NOT_FOUND';
  end if;
  perform public.require_perm(v_t.property_id, 'maintenance.manage');
  if v_t.status not in ('open', 'in_progress') then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_STATUS';
  end if;
  select exists (select 1 from public._maint_assignees(v_t.property_id) a where a.user_id = p_user) into v_ok;
  if p_user is null or not v_ok then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;
  update public.maintenance_tickets
  set status = 'in_progress', assigned_to = p_user, assigned_at = now() where id = p_ticket;
  perform public._maint_event(p_ticket, v_t.property_id, v_t.status, 'in_progress', 'assigned');
  return jsonb_build_object('ok', true);
end;
$$;

-- Nguoi co quyen maintenance.work tai khach san (theo vai tro hieu luc hom nay).
create or replace function public._maint_assignees(p_property uuid)
returns table (user_id uuid, full_name text)
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select distinct upr.user_id, pf.full_name
  from public.user_property_roles upr
  join public.roles r on r.id = upr.role_id and r.active
  join public.role_permissions rp on rp.role_id = r.id and rp.permission_code = 'maintenance.work'
  join public.properties prop on prop.id = p_property and r.org_id = prop.org_id
  left join public.profiles pf on pf.id = upr.user_id
  where (upr.property_id = p_property or upr.property_id is null)
    and (now() at time zone 'Asia/Ho_Chi_Minh')::date between upr.valid_from and coalesce(upr.valid_to, 'infinity'::date)
$$;
revoke all on function public._maint_assignees(uuid) from public, anon, authenticated;

create or replace function public.maintenance_assignees(p_property uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
begin
  perform public.require_perm(p_property, 'maintenance.manage');
  return jsonb_build_object('ok', true, 'users', coalesce((
    select jsonb_agg(jsonb_build_object('id', a.user_id, 'name', a.full_name) order by a.full_name)
    from public._maint_assignees(p_property) a), '[]'::jsonb));
end;
$$;

create or replace function public.maintenance_complete(p_ticket uuid, p_note text)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_t record;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  select t.id, t.property_id, t.status, t.assigned_to into v_t from public.maintenance_tickets t where t.id = p_ticket for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ERR_MAINT_NOT_FOUND';
  end if;
  if not (public.has_perm(v_t.property_id, 'maintenance.manage')
          or (public.has_perm(v_t.property_id, 'maintenance.work') and v_t.assigned_to = auth.uid())) then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:maintenance.work';
  end if;
  if v_t.status <> 'in_progress' then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_STATUS';
  end if;
  if v_note is null or char_length(v_note) < 5 or char_length(v_note) > 1000 then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;
  update public.maintenance_tickets
  set status = 'done', done_by = auth.uid(), done_at = now(), resolution_note = v_note where id = p_ticket;
  perform public._maint_event(p_ticket, v_t.property_id, 'in_progress', 'done', v_note);
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.maintenance_close(p_ticket uuid, p_note text default null)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_t record;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  select t.id, t.property_id, t.status, t.done_by, t.reported_by into v_t
  from public.maintenance_tickets t where t.id = p_ticket for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ERR_MAINT_NOT_FOUND';
  end if;
  if not (public.has_perm(v_t.property_id, 'maintenance.manage')
          or (public.has_perm(v_t.property_id, 'maintenance.report') and v_t.reported_by = auth.uid())) then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:maintenance.manage';
  end if;
  if v_t.status <> 'done' then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_STATUS';
  end if;
  if v_note is not null and char_length(v_note) > 1000 then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;
  if v_t.done_by = auth.uid() then
    perform public._sod_check(v_t.property_id, 'SOD_MAINT_CLOSE');
  end if;
  update public.maintenance_tickets
  set status = 'closed', closed_by = auth.uid(), closed_at = now() where id = p_ticket;
  perform public._maint_event(p_ticket, v_t.property_id, 'done', 'closed', v_note);
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.maintenance_reopen(p_ticket uuid, p_reason text)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_t record;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  select t.id, t.property_id, t.status, t.reported_by into v_t from public.maintenance_tickets t where t.id = p_ticket for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ERR_MAINT_NOT_FOUND';
  end if;
  if not (public.has_perm(v_t.property_id, 'maintenance.manage')
          or (public.has_perm(v_t.property_id, 'maintenance.report') and v_t.reported_by = auth.uid())) then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:maintenance.manage';
  end if;
  if v_t.status <> 'done' then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_STATUS';
  end if;
  if v_reason is null or char_length(v_reason) < 5 or char_length(v_reason) > 300 then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;
  update public.maintenance_tickets
  set status = 'in_progress', done_by = null, done_at = null, resolution_note = null where id = p_ticket;
  perform public._maint_event(p_ticket, v_t.property_id, 'done', 'in_progress', v_reason);
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.maintenance_cancel(p_ticket uuid, p_reason text)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_t record;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  select t.id, t.property_id, t.status, t.reported_by into v_t from public.maintenance_tickets t where t.id = p_ticket for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ERR_MAINT_NOT_FOUND';
  end if;
  if not (public.has_perm(v_t.property_id, 'maintenance.manage')
          or (public.has_perm(v_t.property_id, 'maintenance.report') and v_t.reported_by = auth.uid()
              and v_t.status = 'open')) then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:maintenance.manage';
  end if;
  if v_t.status not in ('open', 'in_progress') then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_STATUS';
  end if;
  if v_reason is null or char_length(v_reason) < 5 or char_length(v_reason) > 300 then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;
  update public.maintenance_tickets
  set status = 'cancelled', cancel_reason = v_reason, cancelled_by = auth.uid(), cancelled_at = now() where id = p_ticket;
  perform public._maint_event(p_ticket, v_t.property_id, v_t.status, 'cancelled', v_reason);
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.maintenance_list(p_property uuid, p_status text default null, p_limit integer default 100)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_rows jsonb;
begin
  if auth.uid() is null or not public._maint_can_see(p_property) then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:maintenance.report';
  end if;
  if p_status is not null and p_status not in ('open', 'in_progress', 'done', 'closed', 'cancelled') then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;
  select coalesce(jsonb_agg(x.o order by x.reported_at desc), '[]'::jsonb) into v_rows
  from (
    select t.reported_at, jsonb_build_object(
      'id', t.id, 'doc_no', t.doc_no, 'title', t.title, 'priority', t.priority, 'status', t.status,
      'location', case when t.location_kind = 'room' then 'P.' || rm.room_no else t.area end,
      'location_kind', t.location_kind, 'room_status', rm.hk_status,
      'reported_by_name', rp.full_name, 'reported_at', t.reported_at,
      'assigned_to_name', ap.full_name, 'mine_reported', t.reported_by is not distinct from auth.uid(),
      'mine_assigned', t.assigned_to is not distinct from auth.uid()) as o
    from public.maintenance_tickets t
    left join public.rooms rm on rm.id = t.room_id
    left join public.profiles rp on rp.id = t.reported_by
    left join public.profiles ap on ap.id = t.assigned_to
    where t.property_id = p_property and (p_status is null or t.status = p_status)
    order by t.reported_at desc
    limit least(greatest(coalesce(p_limit, 100), 1), 500)
  ) x;
  return jsonb_build_object('ok', true, 'tickets', v_rows);
end;
$$;

create or replace function public.maintenance_get(p_ticket uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_t record;
  v_events jsonb;
begin
  select t.*, rm.room_no, rm.hk_status as room_status, rp.full_name as reported_name,
         ap.full_name as assigned_name, dp.full_name as done_name
  into v_t
  from public.maintenance_tickets t
  left join public.rooms rm on rm.id = t.room_id
  left join public.profiles rp on rp.id = t.reported_by
  left join public.profiles ap on ap.id = t.assigned_to
  left join public.profiles dp on dp.id = t.done_by
  where t.id = p_ticket;
  if not found or auth.uid() is null or not public._maint_can_see(v_t.property_id) then
    raise exception using errcode = 'P0001', message = 'ERR_MAINT_NOT_FOUND';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
      'from', e.from_status, 'to', e.to_status, 'note', e.note, 'by_name', p.full_name, 'at', e.at
    ) order by e.at), '[]'::jsonb) into v_events
  from public.maintenance_events e left join public.profiles p on p.id = e.by_user
  where e.ticket_id = p_ticket;
  return jsonb_build_object('ok', true, 'ticket', jsonb_build_object(
    'id', v_t.id, 'property_id', v_t.property_id, 'doc_no', v_t.doc_no, 'title', v_t.title,
    'description', v_t.description, 'priority', v_t.priority, 'status', v_t.status,
    'location', case when v_t.location_kind = 'room' then 'P.' || v_t.room_no else v_t.area end,
    'location_kind', v_t.location_kind, 'room_status', v_t.room_status,
    'reported_by_name', v_t.reported_name, 'reported_at', v_t.reported_at,
    'assigned_to_name', v_t.assigned_name, 'done_by_name', v_t.done_name,
    'resolution_note', v_t.resolution_note, 'cancel_reason', v_t.cancel_reason,
    'mine_reported', v_t.reported_by is not distinct from auth.uid(),
    'mine_assigned', v_t.assigned_to is not distinct from auth.uid(),
    'mine_done', v_t.done_by is not distinct from auth.uid()), 'events', v_events);
end;
$$;

revoke all on function public.maintenance_report(uuid, text, text, text, uuid, text, text) from public, anon;
revoke all on function public.maintenance_claim(uuid) from public, anon;
revoke all on function public.maintenance_assign(uuid, uuid) from public, anon;
revoke all on function public.maintenance_assignees(uuid) from public, anon;
revoke all on function public.maintenance_complete(uuid, text) from public, anon;
revoke all on function public.maintenance_close(uuid, text) from public, anon;
revoke all on function public.maintenance_reopen(uuid, text) from public, anon;
revoke all on function public.maintenance_cancel(uuid, text) from public, anon;
revoke all on function public.maintenance_list(uuid, text, integer) from public, anon;
revoke all on function public.maintenance_get(uuid) from public, anon;
grant execute on function public.maintenance_report(uuid, text, text, text, uuid, text, text) to authenticated;
grant execute on function public.maintenance_claim(uuid) to authenticated;
grant execute on function public.maintenance_assign(uuid, uuid) to authenticated;
grant execute on function public.maintenance_assignees(uuid) to authenticated;
grant execute on function public.maintenance_complete(uuid, text) to authenticated;
grant execute on function public.maintenance_close(uuid, text) to authenticated;
grant execute on function public.maintenance_reopen(uuid, text) to authenticated;
grant execute on function public.maintenance_cancel(uuid, text) to authenticated;
grant execute on function public.maintenance_list(uuid, text, integer) to authenticated;
grant execute on function public.maintenance_get(uuid) to authenticated;
