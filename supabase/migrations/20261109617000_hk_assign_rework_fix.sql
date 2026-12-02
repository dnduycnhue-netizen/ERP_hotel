-- ===========================================================================
-- Q329 — Phân phòng: "Phải dọn lại" chỉ đếm phòng đã được CHÍNH người được giao dọn xong
-- (đặt Sạch) rồi sau đó lại bị chuyển Bẩn trong ngày. Trước đây đếm cả lần đánh Bẩn
-- trước khi dọn (vd lễ tân đánh bẩn lúc trả phòng) nên bằng đúng số phòng được giao (Muse HK-01).
-- ===========================================================================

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
          and exists (select 1 from public.room_status_events c
            where c.room_id = a.room_id and c.business_date = v_date
              and c.to_status = 'clean' and c.changed_by = t.uid
              and exists (select 1 from public.room_status_events e
                where e.room_id = a.room_id and e.business_date = v_date
                  and e.from_status in ('clean', 'inspected')
                  and e.to_status = 'dirty'
                  and e.changed_at > c.changed_at)))::integer as rework,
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
