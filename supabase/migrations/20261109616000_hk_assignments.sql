-- ============================================================================
-- Q328 — Phân phòng buồng phòng + đối soát theo nhân viên (M07d)
--   * Giám sát phân phòng cho nhân viên buồng theo ngày (hôm nay / ngày mai).
--   * Nhân viên xem phòng được giao; đối soát cuối ngày: giao bao nhiêu, dọn xong
--     bao nhiêu, đã kiểm, phải dọn lại, thời gian dọn trung bình, dọn phòng không
--     được giao. Dữ liệu dọn lấy từ room_status_events (Q308) — không ghi thêm.
--   * Quyền: hk.assign.manage (phân phòng + đối soát), hk.assign.view (chỉ xem đối soát).
-- ============================================================================

insert into public.permissions (code, module, name_vi, description_vi, risk_level, sort_order)
values
  ('hk.assign.manage', 'Buồng phòng', 'Phân phòng buồng phòng',
   'Phân phòng cho nhân viên buồng theo ngày và xem đối soát theo nhân viên.', 'sensitive', 431),
  ('hk.assign.view', 'Buồng phòng', 'Xem đối soát phân phòng',
   'Chỉ xem đối soát phòng được giao và phòng đã dọn theo nhân viên.', 'normal', 432)
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_code)
select r.id, g.code
from public.roles r
join (values
  ('hk_supervisor', 'hk.assign.manage'), ('sm_housekeeping', 'hk.assign.manage'),
  ('gm', 'hk.assign.manage'), ('sm_manager', 'hk.assign.manage'),
  ('owner', 'hk.assign.view'), ('sm_owner', 'hk.assign.view'),
  ('internal_audit', 'hk.assign.view'), ('cost_controller', 'hk.assign.view')
) as g(role_code, code) on g.role_code = r.code
where r.is_system
on conflict do nothing;

create table if not exists public.hk_assignments (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id),
  room_id uuid not null,
  business_date date not null,
  attendant_id uuid not null references auth.users(id),
  assigned_by uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (property_id, room_id, business_date),
  foreign key (room_id, property_id) references public.rooms(id, property_id)
);
create index if not exists hk_assignments_day_idx
  on public.hk_assignments (property_id, business_date, attendant_id);

alter table public.hk_assignments enable row level security;
drop policy if exists hk_assignments_select on public.hk_assignments;
create policy hk_assignments_select on public.hk_assignments for select to authenticated
  using (
    property_id in (select public.my_property_ids())
    and (public.has_perm(property_id, 'hk.assign.manage')
      or public.has_perm(property_id, 'hk.assign.view'))
  );
revoke insert, update, delete on public.hk_assignments from anon, authenticated;

drop trigger if exists trg_hk_assignments_updated_at on public.hk_assignments;
create trigger trg_hk_assignments_updated_at before update on public.hk_assignments
  for each row execute function public.set_updated_at();
drop trigger if exists trg_hk_assignments_audit on public.hk_assignments;
create trigger trg_hk_assignments_audit after insert or update or delete on public.hk_assignments
  for each row execute function public.audit_trigger();

-- Nhân viên có thể được giao phòng = người có vai trò tại khách sạn mang quyền room.status.update
-- (theo gán vai trò; chưa xét quyền cấp riêng từng người).
create or replace function public._hk_assignable_users(p_property uuid)
returns table (user_id uuid, full_name text, employee_code text)
language sql stable security definer
set search_path = public, auth, pg_temp
as $$
  select distinct p.id, p.full_name, p.employee_code
  from public.user_property_roles upr
  join public.role_permissions rp on rp.role_id = upr.role_id
  join public.profiles p on p.id = upr.user_id
  where upr.property_id = p_property
    and rp.permission_code = 'room.status.update'
$$;
revoke all on function public._hk_assignable_users(uuid) from public, anon, authenticated;

-- Bảng phân phòng của một ngày: mọi phòng + người được giao + danh sách nhân viên chọn được.
create or replace function public.hk_assign_board(p_property uuid, p_date date)
returns jsonb
language plpgsql stable security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  perform public.require_perm(p_property, 'hk.assign.manage');
  if p_date is null then p_date := v_today; end if;
  return jsonb_build_object(
    'ok', true, 'date', p_date, 'today', v_today,
    'editable', p_date between v_today and v_today + 1,
    'attendants', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', u.user_id, 'name', u.full_name, 'code', u.employee_code
      ) order by u.full_name) from public._hk_assignable_users(p_property) u), '[]'::jsonb),
    'rooms', coalesce((
      select jsonb_agg(jsonb_build_object(
        'room_id', r.id, 'room_no', r.room_no, 'floor', r.floor,
        'status', r.hk_status,
        'attendant_id', a.attendant_id, 'attendant_name', p.full_name
      ) order by r.floor nulls last, r.room_no)
      from public.rooms r
      left join public.hk_assignments a
        on a.room_id = r.id and a.business_date = p_date
      left join public.profiles p on p.id = a.attendant_id
      where r.property_id = p_property), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.hk_assign_board(uuid, date) from public, anon, authenticated;
grant execute on function public.hk_assign_board(uuid, date) to authenticated;

-- Lưu phân phòng: [{room_id, attendant_id | null}]; null = bỏ giao. Chỉ hôm nay / ngày mai.
create or replace function public.hk_assign_save(p_property uuid, p_date date, p_lines jsonb)
returns jsonb
language plpgsql security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_org uuid;
  v_line jsonb;
  v_room uuid;
  v_att uuid;
  v_set integer := 0;
  v_cleared integer := 0;
begin
  perform public.require_perm(p_property, 'hk.assign.manage');
  if p_date is null or p_date < v_today or p_date > v_today + 1 then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  if p_lines is null or jsonb_typeof(p_lines) <> 'array'
    or jsonb_array_length(p_lines) = 0 then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  select org_id into v_org from public.properties where id = p_property;

  for v_line in select * from jsonb_array_elements(p_lines) loop
    v_room := nullif(v_line ->> 'room_id', '')::uuid;
    v_att := nullif(v_line ->> 'attendant_id', '')::uuid;
    if v_room is null or not exists (
      select 1 from public.rooms where id = v_room and property_id = p_property) then
      raise exception 'ERR_ROOM_NOT_FOUND';
    end if;
    if v_att is null then
      delete from public.hk_assignments
      where property_id = p_property and room_id = v_room and business_date = p_date;
      if found then v_cleared := v_cleared + 1; end if;
    else
      if not exists (select 1 from public._hk_assignable_users(p_property) u
        where u.user_id = v_att) then
        raise exception 'ERR_HK_ATTENDANT_INVALID';
      end if;
      insert into public.hk_assignments
        (org_id, property_id, room_id, business_date, attendant_id)
      values (v_org, p_property, v_room, p_date, v_att)
      on conflict (property_id, room_id, business_date) do update set
        attendant_id = excluded.attendant_id, assigned_by = auth.uid();
      v_set := v_set + 1;
    end if;
  end loop;

  return jsonb_build_object('ok', true, 'assigned', v_set, 'cleared', v_cleared);
end;
$$;
revoke all on function public.hk_assign_save(uuid, date, jsonb) from public, anon, authenticated;
grant execute on function public.hk_assign_save(uuid, date, jsonb) to authenticated;

-- Phòng được giao cho CHÍNH người gọi (nhân viên buồng).
create or replace function public.hk_my_rooms(p_property uuid, p_date date default null)
returns jsonb
language plpgsql stable security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_date date := coalesce(p_date, (now() at time zone 'Asia/Ho_Chi_Minh')::date);
begin
  perform public.require_perm(p_property, 'room.status.update');
  return jsonb_build_object(
    'ok', true, 'date', v_date,
    'rooms', coalesce((
      select jsonb_agg(jsonb_build_object(
        'room_id', r.id, 'room_no', r.room_no, 'floor', r.floor,
        'status', r.hk_status, 'assigned_by_name', pb.full_name
      ) order by r.floor nulls last, r.room_no)
      from public.hk_assignments a
      join public.rooms r on r.id = a.room_id
      left join public.profiles pb on pb.id = a.assigned_by
      where a.property_id = p_property and a.business_date = v_date
        and a.attendant_id = auth.uid()), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.hk_my_rooms(uuid, date) from public, anon, authenticated;
grant execute on function public.hk_my_rooms(uuid, date) to authenticated;

-- Đối soát một ngày theo nhân viên.
create or replace function public.hk_assign_reconcile(p_property uuid, p_date date)
returns jsonb
language plpgsql stable security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_date date := coalesce(p_date, (now() at time zone 'Asia/Ho_Chi_Minh')::date);
  v_rows jsonb;
  v_unassigned integer;
  v_other integer;
begin
  if not (public.has_perm(p_property, 'hk.assign.manage')
    or public.has_perm(p_property, 'hk.assign.view')) then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:hk.assign.view';
  end if;

  with att as (
    select attendant_id as uid from public.hk_assignments
    where property_id = p_property and business_date = v_date
    union
    select changed_by from public.room_status_events
    where property_id = p_property and business_date = v_date
      and to_status = 'clean' and changed_by is not null
  ),
  per as (
    select t.uid,
      (select count(*) from public.hk_assignments a
        where a.property_id = p_property and a.business_date = v_date
          and a.attendant_id = t.uid)::integer as assigned,
      (select count(*) from public.hk_assignments a
        where a.property_id = p_property and a.business_date = v_date
          and a.attendant_id = t.uid
          and exists (select 1 from public.room_status_events e
            where e.room_id = a.room_id and e.business_date = v_date
              and e.to_status = 'clean' and e.changed_by = t.uid))::integer as cleaned,
      (select count(*) from public.hk_assignments a
        where a.property_id = p_property and a.business_date = v_date
          and a.attendant_id = t.uid
          and exists (select 1 from public.room_status_events e
            where e.room_id = a.room_id and e.business_date = v_date
              and e.to_status = 'inspected'))::integer as inspected,
      (select count(*) from public.hk_assignments a
        where a.property_id = p_property and a.business_date = v_date
          and a.attendant_id = t.uid
          and exists (select 1 from public.room_status_events e
            where e.room_id = a.room_id and e.business_date = v_date
              and e.from_status in ('clean', 'inspected')
              and e.to_status = 'dirty'))::integer as rework,
      (select count(distinct e.room_id) from public.room_status_events e
        where e.property_id = p_property and e.business_date = v_date
          and e.to_status = 'clean' and e.changed_by = t.uid
          and not exists (select 1 from public.hk_assignments a
            where a.room_id = e.room_id and a.business_date = v_date
              and a.attendant_id = t.uid))::integer as cleaned_other_rooms,
      (select round(avg(extract(epoch from (c.changed_at - s.changed_at)) / 60.0)::numeric, 1)
        from public.room_status_events c
        join lateral (
          select e2.changed_at from public.room_status_events e2
          where e2.room_id = c.room_id and e2.to_status = 'cleaning'
            and e2.changed_by = c.changed_by and e2.changed_at <= c.changed_at
            and e2.business_date = v_date
          order by e2.changed_at desc limit 1) s on true
        where c.property_id = p_property and c.business_date = v_date
          and c.to_status = 'clean' and c.changed_by = t.uid) as avg_minutes
    from att t
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'attendant_id', per.uid, 'attendant_name', p.full_name,
      'employee_code', p.employee_code,
      'assigned', per.assigned, 'cleaned', per.cleaned,
      'pending', per.assigned - per.cleaned,
      'inspected', per.inspected, 'rework', per.rework,
      'cleaned_other_rooms', per.cleaned_other_rooms,
      'avg_minutes', per.avg_minutes
    ) order by p.full_name), '[]'::jsonb)
  into v_rows
  from per left join public.profiles p on p.id = per.uid;

  select count(distinct e.room_id)::integer into v_unassigned
  from public.room_status_events e
  where e.property_id = p_property and e.business_date = v_date
    and e.to_status = 'clean'
    and not exists (select 1 from public.hk_assignments a
      where a.room_id = e.room_id and a.business_date = v_date);

  select count(distinct e.room_id)::integer into v_other
  from public.room_status_events e
  join public.hk_assignments a
    on a.room_id = e.room_id and a.business_date = v_date
  where e.property_id = p_property and e.business_date = v_date
    and e.to_status = 'clean' and e.changed_by is distinct from a.attendant_id;

  return jsonb_build_object(
    'ok', true, 'date', v_date, 'rows', v_rows,
    'unassigned_cleaned', v_unassigned,
    'cleaned_by_other', v_other
  );
end;
$$;
revoke all on function public.hk_assign_reconcile(uuid, date) from public, anon, authenticated;
grant execute on function public.hk_assign_reconcile(uuid, date) to authenticated;
