-- ============================================================================
-- Q308 — 20261109602000_room_status  (M-09, docs/modules/M07b-room-status.md)
--   Trang thai phong buong phong: dirty/cleaning/clean/inspected/out_of_order.
--   * Cot moi rooms.hk_status (mac dinh 'clean') + hk_status_at/by/reason: CHI doi qua RPC
--     (trigger chan sua truc tiep, ke ca form Sua phong cua Danh muc).
--   * Bang room_status_events: chi INSERT (forbid_mutation), RLS chi SELECT (room.status.view).
--   * Quyen: room.status.view/update/mark_dirty/inspect/oos; SoD SOD_ROOM_INSPECT (nguoi kiem != nguoi dat 'clean').
--   * RPC: room_status_set, room_status_board, room_status_history.
-- ============================================================================

insert into public.permissions (code, module, name_vi, description_vi, risk_level, sort_order)
values
  ('room.status.view', 'Buồng phòng', 'Xem trạng thái phòng',
   'Xem bảng trạng thái phòng và lịch sử đổi trạng thái.', 'normal', 371),
  ('room.status.update', 'Buồng phòng', 'Dọn phòng',
   'Chuyển phòng Bẩn → Đang dọn → Sạch; hủy nhận dọn; đánh dấu Bẩn.', 'normal', 372),
  ('room.status.mark_dirty', 'Buồng phòng', 'Đánh dấu phòng bẩn',
   'Lễ tân đánh dấu phòng Bẩn sau khi khách trả phòng.', 'normal', 373),
  ('room.status.inspect', 'Buồng phòng', 'Kiểm phòng',
   'Giám sát kiểm phòng đã dọn (Sạch → Đã kiểm); không được là người đã đặt Sạch.', 'sensitive', 374),
  ('room.status.oos', 'Buồng phòng', 'Đặt/gỡ phòng hỏng',
   'Đặt phòng Hỏng (ngưng bán, bắt buộc lý do) và gỡ về Bẩn sau khi sửa.', 'sensitive', 375)
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_code)
select r.id, g.code
from public.roles r
join (values
  ('hk_attendant', 'room.status.view'), ('hk_attendant', 'room.status.update'),
  ('hk_supervisor', 'room.status.view'), ('hk_supervisor', 'room.status.update'),
  ('hk_supervisor', 'room.status.inspect'), ('hk_supervisor', 'room.status.oos'),
  ('front_desk', 'room.status.view'), ('front_desk', 'room.status.mark_dirty'),
  ('engineer', 'room.status.view'), ('engineer', 'room.status.oos'),
  ('gm', 'room.status.view'), ('gm', 'room.status.oos'),
  ('owner', 'room.status.view'),
  ('sm_housekeeping', 'room.status.view'), ('sm_housekeeping', 'room.status.update'),
  ('sm_housekeeping', 'room.status.inspect'), ('sm_housekeeping', 'room.status.oos'),
  ('sm_frontdesk', 'room.status.view'), ('sm_frontdesk', 'room.status.mark_dirty'),
  ('sm_manager', 'room.status.view'), ('sm_manager', 'room.status.oos'),
  ('sm_owner', 'room.status.view')
) as g(role_code, code) on g.role_code = r.code
where r.is_system
on conflict do nothing;

alter table public.rooms
  add column if not exists hk_status text not null default 'clean'
    check (hk_status in ('dirty', 'cleaning', 'clean', 'inspected', 'out_of_order')),
  add column if not exists hk_status_at timestamptz,
  add column if not exists hk_status_by uuid references auth.users(id),
  add column if not exists hk_status_reason text;

comment on column public.rooms.hk_status is
  'Q308: trang thai buong phong. Chi doi qua RPC room_status_set (trigger chan sua truc tiep).';

create or replace function public._rooms_guard_hk_status()
returns trigger
language plpgsql
set search_path = public, auth, pg_temp
as $$
begin
  if (new.hk_status is distinct from old.hk_status
      or new.hk_status_at is distinct from old.hk_status_at
      or new.hk_status_by is distinct from old.hk_status_by
      or new.hk_status_reason is distinct from old.hk_status_reason)
     and coalesce(current_setting('app.room_status_bypass', true), '') <> 'on' then
    raise exception using errcode = 'P0001', message = 'ERR_FORBIDDEN:room.status.update';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_rooms_guard_hk_status on public.rooms;
create trigger trg_rooms_guard_hk_status before update on public.rooms
  for each row execute function public._rooms_guard_hk_status();

create table if not exists public.room_status_events (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id),
  room_id uuid not null references public.rooms(id),
  from_status text not null,
  to_status text not null,
  reason text,
  business_date date not null,
  changed_by uuid references auth.users(id) default auth.uid(),
  changed_at timestamptz not null default now(),
  foreign key (room_id, property_id) references public.rooms(id, property_id)
);
create index if not exists room_status_events_room_idx on public.room_status_events (room_id, changed_at desc);
create index if not exists room_status_events_prop_idx on public.room_status_events (property_id, changed_at desc);

alter table public.room_status_events enable row level security;
drop policy if exists room_status_events_select on public.room_status_events;
create policy room_status_events_select on public.room_status_events for select to authenticated
  using (public.has_perm(property_id, 'room.status.view'));
revoke insert, update, delete on public.room_status_events from anon, authenticated;

drop trigger if exists trg_room_status_events_immutable on public.room_status_events;
create trigger trg_room_status_events_immutable before update or delete on public.room_status_events
  for each row execute function public.forbid_mutation();

-- Buoc chuyen hop le + quyen can co; dung chung cho board (next) va set.
create or replace function public._room_status_allowed(
  p_property uuid,
  p_from text,
  p_to text
)
returns boolean
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select case
    when p_from = p_to then false
    when p_to = 'out_of_order' then public.has_perm(p_property, 'room.status.oos')
    when p_from = 'out_of_order' then p_to = 'dirty' and public.has_perm(p_property, 'room.status.oos')
    when p_from = 'dirty' and p_to = 'cleaning' then public.has_perm(p_property, 'room.status.update')
    when p_from = 'cleaning' and p_to in ('clean', 'dirty') then public.has_perm(p_property, 'room.status.update')
    when p_from = 'clean' and p_to = 'inspected' then public.has_perm(p_property, 'room.status.inspect')
    when p_from in ('clean', 'inspected') and p_to = 'dirty' then
      public.has_perm(p_property, 'room.status.update') or public.has_perm(p_property, 'room.status.mark_dirty')
    else false
  end
$$;

create or replace function public.room_status_set(
  p_room uuid,
  p_status text,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_room record;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_last_clean_by uuid;
begin
  if auth.uid() is null then
    raise exception using errcode = 'P0001', message = 'ERR_FORBIDDEN:room.status.update';
  end if;
  if p_status is null or p_status not in ('dirty', 'cleaning', 'clean', 'inspected', 'out_of_order') then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;

  select r.id, r.property_id, r.hk_status, pr.org_id into v_room
  from public.rooms r join public.properties pr on pr.id = r.property_id
  where r.id = p_room
  for update of r;
  if not found or not public.has_perm(v_room.property_id, 'room.status.view') then
    raise exception using errcode = 'P0001', message = 'ERR_ROOM_NOT_FOUND';
  end if;

  if v_room.hk_status = p_status then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_STATUS';
  end if;
  if not public._room_status_allowed(v_room.property_id, v_room.hk_status, p_status) then
    if (p_status = 'out_of_order' or v_room.hk_status = 'out_of_order')
       and not public.has_perm(v_room.property_id, 'room.status.oos') then
      raise exception using errcode = 'P0001', message = 'ERR_FORBIDDEN:room.status.oos';
    end if;
    if v_room.hk_status = 'clean' and p_status = 'inspected'
       and not public.has_perm(v_room.property_id, 'room.status.inspect') then
      raise exception using errcode = 'P0001', message = 'ERR_FORBIDDEN:room.status.inspect';
    end if;
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_STATUS';
  end if;

  if p_status = 'out_of_order' and (v_reason is null or char_length(v_reason) < 5) then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;
  if v_reason is not null and char_length(v_reason) > 300 then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;

  if v_room.hk_status = 'clean' and p_status = 'inspected' then
    select e.changed_by into v_last_clean_by
    from public.room_status_events e
    where e.room_id = p_room and e.to_status = 'clean'
    order by e.changed_at desc limit 1;
    if v_last_clean_by is not null and v_last_clean_by = auth.uid() then
      perform public._sod_check(v_room.property_id, 'SOD_ROOM_INSPECT');
    end if;
  end if;

  perform set_config('app.room_status_bypass', 'on', true);
  update public.rooms
  set hk_status = p_status,
      hk_status_at = now(),
      hk_status_by = auth.uid(),
      hk_status_reason = case when p_status = 'out_of_order' then v_reason else null end
  where id = p_room;
  perform set_config('app.room_status_bypass', 'off', true);

  insert into public.room_status_events
    (org_id, property_id, room_id, from_status, to_status, reason, business_date)
  values
    (v_room.org_id, v_room.property_id, p_room, v_room.hk_status, p_status, v_reason,
     (now() at time zone 'Asia/Ho_Chi_Minh')::date);

  return jsonb_build_object('ok', true, 'id', p_room, 'from', v_room.hk_status, 'to', p_status);
end;
$$;

create or replace function public.room_status_board(p_property uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_rooms jsonb;
  v_counts jsonb;
begin
  if auth.uid() is null or not public.has_perm(p_property, 'room.status.view') then
    raise exception using errcode = 'P0001', message = 'ERR_FORBIDDEN:room.status.view';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', r.id,
      'room_no', r.room_no,
      'floor', r.floor,
      'room_type', rt.name,
      'status', r.hk_status,
      'status_at', r.hk_status_at,
      'status_by_name', p.full_name,
      'reason', r.hk_status_reason,
      'next', (
        select coalesce(jsonb_agg(s order by s), '[]'::jsonb)
        from unnest(array['dirty', 'cleaning', 'clean', 'inspected', 'out_of_order']) as s
        where public._room_status_allowed(p_property, r.hk_status, s)
      )
    ) order by r.floor nulls last, r.room_no), '[]'::jsonb)
  into v_rooms
  from public.rooms r
  join public.room_types rt on rt.id = r.room_type_id
  left join public.profiles p on p.id = r.hk_status_by
  where r.property_id = p_property;

  select coalesce(jsonb_object_agg(c.s, c.n), '{}'::jsonb) into v_counts
  from (
    select r.hk_status as s, count(*)::integer as n
    from public.rooms r where r.property_id = p_property group by r.hk_status
  ) c;

  return jsonb_build_object('ok', true, 'counts', v_counts, 'rooms', v_rooms);
end;
$$;

create or replace function public.room_status_history(p_room uuid, p_limit integer default 20)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_property uuid;
  v_events jsonb;
begin
  select property_id into v_property from public.rooms where id = p_room;
  if v_property is null or auth.uid() is null or not public.has_perm(v_property, 'room.status.view') then
    raise exception using errcode = 'P0001', message = 'ERR_ROOM_NOT_FOUND';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
      'from', x.from_status, 'to', x.to_status, 'reason', x.reason,
      'by_name', x.full_name, 'at', x.changed_at) order by x.changed_at desc), '[]'::jsonb)
  into v_events
  from (
    select e.from_status, e.to_status, e.reason, p.full_name, e.changed_at
    from public.room_status_events e
    left join public.profiles p on p.id = e.changed_by
    where e.room_id = p_room
    order by e.changed_at desc
    limit least(greatest(coalesce(p_limit, 20), 1), 100)
  ) x;

  return jsonb_build_object('ok', true, 'events', v_events);
end;
$$;

revoke all on function public._room_status_allowed(uuid, text, text) from public, anon, authenticated;
revoke all on function public.room_status_set(uuid, text, text) from public, anon;
revoke all on function public.room_status_board(uuid) from public, anon;
revoke all on function public.room_status_history(uuid, integer) from public, anon;
grant execute on function public.room_status_set(uuid, text, text) to authenticated;
grant execute on function public.room_status_board(uuid) to authenticated;
grant execute on function public.room_status_history(uuid, integer) to authenticated;
