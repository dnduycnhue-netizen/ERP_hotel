-- ============================================================================
-- Q316 — 20261109606000_utility_meters  (docs/modules/M10-utility-meters.md)
--   Chi so dien - nuoc (P2): ky thuat ghi dong ho 2 lan/ngay (sang, toi); he thong tinh tieu thu ban ngay
--   (toi - sang cung ngay), ban dem (sang hom sau - toi hom truoc), so voi phong ban (pms_daily_stats),
--   canh bao WATER_NIGHT_SPIKE (dem > 150% TB 7 dem, >= 0,5 m3).
--   * Quyen: meter.read / meter.view / meter.manage.
--   * Bang: utility_meters, utility_readings (RLS chi SELECT; ghi qua RPC; audit).
--   * RPC: meter_save/list/record/void/usage + ham noi bo _meter_segments.
-- ============================================================================

insert into public.permissions (code, module, name_vi, description_vi, risk_level, sort_order)
values
  ('meter.read', 'Kỹ thuật', 'Ghi chỉ số đồng hồ',
   'Ghi chỉ số điện, nước, gas hai lần mỗi ngày và xem danh sách đồng hồ.', 'normal', 401),
  ('meter.view', 'Kỹ thuật', 'Xem tiêu thụ điện nước',
   'Xem tiêu thụ điện, nước, gas theo ngày, theo phòng-đêm và cảnh báo đêm vọt.', 'normal', 402),
  ('meter.manage', 'Kỹ thuật', 'Quản lý đồng hồ',
   'Thêm/sửa đồng hồ và hủy chỉ số ghi sai.', 'sensitive', 403)
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_code)
select r.id, g.code
from public.roles r
join (values
  ('engineer', 'meter.read'),
  ('engineer', 'meter.view'), ('gm', 'meter.view'), ('owner', 'meter.view'),
  ('cost_controller', 'meter.view'), ('internal_audit', 'meter.view'),
  ('sm_manager', 'meter.view'), ('sm_owner', 'meter.view'),
  ('gm', 'meter.manage'), ('sm_manager', 'meter.manage')
) as g(role_code, code) on g.role_code = r.code
where r.is_system
on conflict do nothing;

create table if not exists public.utility_meters (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  legal_entity_id uuid not null references public.legal_entities(id),
  property_id uuid not null references public.properties(id),
  code text not null check (btrim(code) <> '' and char_length(code) <= 40),
  name text not null check (btrim(name) <> '' and char_length(name) <= 120),
  utility text not null check (utility in ('electric', 'water', 'gas')),
  unit text not null,
  location text check (location is null or char_length(location) <= 120),
  multiplier numeric(12,4) not null default 1 check (multiplier > 0 and multiplier <= 100000),
  active boolean not null default true,
  created_by uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (property_id, code)
);

create table if not exists public.utility_readings (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id),
  meter_id uuid not null references public.utility_meters(id),
  business_date date not null,
  slot text not null check (slot in ('morning', 'evening')),
  reading numeric(18,3) not null check (reading >= 0 and reading <= 1000000000000),
  read_at timestamptz not null default now(),
  read_by uuid references auth.users(id) default auth.uid(),
  is_reset boolean not null default false,
  reset_reason text,
  voided_at timestamptz,
  voided_by uuid references auth.users(id),
  void_reason text,
  check (not is_reset or (reset_reason is not null and char_length(btrim(reset_reason)) >= 5)),
  check ((voided_at is null) = (voided_by is null))
);
create unique index if not exists utility_readings_live_uniq
  on public.utility_readings (meter_id, business_date, slot) where voided_at is null;
create index if not exists utility_readings_meter_idx
  on public.utility_readings (meter_id, business_date desc);

alter table public.utility_meters enable row level security;
alter table public.utility_readings enable row level security;
drop policy if exists utility_meters_select on public.utility_meters;
create policy utility_meters_select on public.utility_meters for select to authenticated
  using (property_id in (select public.my_property_ids())
    and (public.has_perm(property_id, 'meter.read') or public.has_perm(property_id, 'meter.view')
         or public.has_perm(property_id, 'meter.manage')));
drop policy if exists utility_readings_select on public.utility_readings;
create policy utility_readings_select on public.utility_readings for select to authenticated
  using (property_id in (select public.my_property_ids())
    and (public.has_perm(property_id, 'meter.read') or public.has_perm(property_id, 'meter.view')
         or public.has_perm(property_id, 'meter.manage')));
revoke insert, update, delete on public.utility_meters from anon, authenticated;
revoke insert, update, delete on public.utility_readings from anon, authenticated;

drop trigger if exists trg_utility_meters_updated_at on public.utility_meters;
create trigger trg_utility_meters_updated_at before update on public.utility_meters
  for each row execute function public.set_updated_at();
drop trigger if exists trg_utility_meters_audit on public.utility_meters;
create trigger trg_utility_meters_audit after insert or update or delete on public.utility_meters
  for each row execute function public.audit_trigger();
drop trigger if exists trg_utility_readings_audit on public.utility_readings;
create trigger trg_utility_readings_audit after insert or update or delete on public.utility_readings
  for each row execute function public.audit_trigger();

-- Cac doan tieu thu giua hai chi so lien ke (ban ngay = sang->toi cung ngay; ban dem = toi->sang hom sau,
-- ghi o ngay cua buoi toi). Doan co khoang trong hoac qua diem reset khong tinh.
create or replace function public._meter_segments(p_meter uuid, p_from date, p_to date)
returns table (seg_date date, kind text, usage numeric)
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  with m as (select multiplier from public.utility_meters where id = p_meter),
  r as (
    select business_date as d, slot,
           case slot when 'evening' then 2 else 1 end as so, reading, is_reset
    from public.utility_readings
    where meter_id = p_meter and voided_at is null
      and business_date between p_from - 1 and p_to + 1
  ),
  l as (
    select d, so, reading, is_reset,
           lag(reading) over w as pr, lag(d) over w as pd, lag(so) over w as pso
    from r window w as (order by d, so)
  )
  select
    case when pso = 1 and so = 2 and pd = d then pd
         when pso = 2 and so = 1 and pd = d - 1 then pd end as seg_date,
    case when pso = 1 and so = 2 and pd = d then 'day'
         when pso = 2 and so = 1 and pd = d - 1 then 'night' end as kind,
    round((reading - pr) * (select multiplier from m), 3) as usage
  from l
  where not is_reset and pr is not null
    and ((pso = 1 and so = 2 and pd = d) or (pso = 2 and so = 1 and pd = d - 1))
    and pd between p_from and p_to
$$;

create or replace function public.meter_save(
  p_property uuid,
  p_id uuid default null,
  p_code text default null,
  p_name text default null,
  p_utility text default null,
  p_location text default null,
  p_multiplier numeric default 1,
  p_active boolean default true
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_prop record;
  v_code text := btrim(coalesce(p_code, ''));
  v_name text := btrim(coalesce(p_name, ''));
  v_unit text;
  v_id uuid;
begin
  perform public.require_perm(p_property, 'meter.manage');
  select pr.org_id, pr.legal_entity_id into v_prop from public.properties pr where pr.id = p_property;
  if v_prop.org_id is null or v_code = '' or char_length(v_code) > 40 or v_name = '' or char_length(v_name) > 120
     or p_utility is null or p_utility not in ('electric', 'water', 'gas')
     or p_multiplier is null or p_multiplier <= 0 or p_multiplier > 100000
     or (p_location is not null and char_length(p_location) > 120) then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;
  v_unit := case p_utility when 'electric' then 'kWh' else 'm3' end;

  if p_id is null then
    insert into public.utility_meters
      (org_id, legal_entity_id, property_id, code, name, utility, unit, location, multiplier, active)
    values
      (v_prop.org_id, v_prop.legal_entity_id, p_property, v_code, v_name, p_utility, v_unit,
       nullif(btrim(coalesce(p_location, '')), ''), p_multiplier, coalesce(p_active, true))
    returning id into v_id;
  else
    update public.utility_meters
    set code = v_code, name = v_name, location = nullif(btrim(coalesce(p_location, '')), ''),
        multiplier = p_multiplier, active = coalesce(p_active, true)
    where id = p_id and property_id = p_property
    returning id into v_id;
    if v_id is null then
      raise exception using errcode = 'P0001', message = 'ERR_METER_NOT_FOUND';
    end if;
  end if;
  return jsonb_build_object('ok', true, 'id', v_id);
exception when unique_violation then
  raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
end;
$$;

create or replace function public.meter_list(p_property uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_rows jsonb;
begin
  if auth.uid() is null or not (
    public.has_perm(p_property, 'meter.read') or public.has_perm(p_property, 'meter.view')
    or public.has_perm(p_property, 'meter.manage')) then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:meter.read';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', m.id, 'code', m.code, 'name', m.name, 'utility', m.utility, 'unit', m.unit,
      'location', m.location, 'multiplier', m.multiplier, 'active', m.active,
      'last', (
        select jsonb_build_object('id', lr.id, 'value', lr.reading, 'date', lr.business_date, 'slot', lr.slot,
                                  'by_name', p.full_name)
        from public.utility_readings lr left join public.profiles p on p.id = lr.read_by
        where lr.meter_id = m.id and lr.voided_at is null
        order by lr.business_date desc, case lr.slot when 'evening' then 2 else 1 end desc limit 1)
    ) order by m.utility, m.code), '[]'::jsonb)
  into v_rows
  from public.utility_meters m where m.property_id = p_property;
  return jsonb_build_object('ok', true, 'meters', v_rows);
end;
$$;

create or replace function public.meter_record(
  p_meter uuid,
  p_slot text,
  p_reading numeric,
  p_is_reset boolean default false,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_m record;
  v_last record;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_so integer := case p_slot when 'evening' then 2 else 1 end;
  v_id uuid;
  v_night numeric;
  v_avg numeric;
  v_n integer;
  v_spike boolean := false;
begin
  select m.id, m.property_id, m.org_id, m.utility, m.active, m.multiplier into v_m
  from public.utility_meters m where m.id = p_meter;
  if not found then
    raise exception using errcode = 'P0001', message = 'ERR_METER_NOT_FOUND';
  end if;
  perform public.require_perm(v_m.property_id, 'meter.read');
  if not v_m.active then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_STATUS';
  end if;
  if p_slot is null or p_slot not in ('morning', 'evening')
     or p_reading is null or p_reading < 0 or p_reading > 1000000000000
     or coalesce(p_is_reset, false) and (v_reason is null or char_length(v_reason) < 5)
     or (v_reason is not null and char_length(v_reason) > 300) then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;
  if exists (select 1 from public.utility_readings r
             where r.meter_id = p_meter and r.business_date = v_today and r.slot = p_slot and r.voided_at is null) then
    raise exception using errcode = 'P0001', message = 'ERR_METER_DUPLICATE_SLOT';
  end if;

  select r.reading, r.business_date, case r.slot when 'evening' then 2 else 1 end as so into v_last
  from public.utility_readings r
  where r.meter_id = p_meter and r.voided_at is null
  order by r.business_date desc, case r.slot when 'evening' then 2 else 1 end desc limit 1;
  if found then
    if (v_today, v_so) <= (v_last.business_date, v_last.so) then
      raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
    end if;
    if not coalesce(p_is_reset, false) and p_reading < v_last.reading then
      raise exception using errcode = 'P0001', message = 'ERR_METER_READING_LOWER';
    end if;
  end if;

  insert into public.utility_readings
    (org_id, property_id, meter_id, business_date, slot, reading, is_reset, reset_reason)
  values
    (v_m.org_id, v_m.property_id, p_meter, v_today, p_slot, p_reading, coalesce(p_is_reset, false),
     case when coalesce(p_is_reset, false) then v_reason end)
  returning id into v_id;

  -- WATER_NIGHT_SPIKE: chi so sang cua dong ho nuoc, dem vua qua >= 0,5 m3 va > 150% TB toi da 7 dem truoc (>= 3 dem).
  if p_slot = 'morning' and v_m.utility = 'water' and not coalesce(p_is_reset, false) then
    select s.usage into v_night from public._meter_segments(p_meter, v_today - 9, v_today) s
    where s.kind = 'night' and s.seg_date = v_today - 1;
    if v_night is not null and v_night >= 0.5 then
      select avg(s.usage), count(*) into v_avg, v_n
      from public._meter_segments(p_meter, v_today - 9, v_today) s
      where s.kind = 'night' and s.seg_date < v_today - 1 and s.seg_date >= v_today - 8;
      if v_n >= 3 and v_night > 1.5 * v_avg then
        v_spike := true;
        perform public._create_alert(
          v_m.property_id, 'WATER_NIGHT_SPIKE', 'red', 'Nước ban đêm tăng bất thường',
          jsonb_build_object('meter_id', p_meter, 'night_usage', v_night, 'avg_7_nights', round(v_avg, 3)),
          'utility_meter', p_meter);
      end if;
    end if;
  end if;
  return jsonb_build_object('ok', true, 'id', v_id, 'spike', v_spike);
end;
$$;

create or replace function public.meter_void(p_reading uuid, p_reason text)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_r record;
  v_latest uuid;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  select r.id, r.property_id, r.meter_id, r.voided_at into v_r
  from public.utility_readings r where r.id = p_reading for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ERR_METER_NOT_FOUND';
  end if;
  perform public.require_perm(v_r.property_id, 'meter.manage');
  if v_r.voided_at is not null then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_STATUS';
  end if;
  if v_reason is null or char_length(v_reason) < 5 or char_length(v_reason) > 300 then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;
  select r.id into v_latest from public.utility_readings r
  where r.meter_id = v_r.meter_id and r.voided_at is null
  order by r.business_date desc, case r.slot when 'evening' then 2 else 1 end desc limit 1;
  if v_latest <> p_reading then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_STATUS';
  end if;
  update public.utility_readings
  set voided_at = now(), voided_by = auth.uid(), void_reason = v_reason
  where id = p_reading;
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.meter_usage(p_property uuid, p_from date, p_to date)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_from date := coalesce(p_from, (now() at time zone 'Asia/Ho_Chi_Minh')::date - 13);
  v_to date := coalesce(p_to, (now() at time zone 'Asia/Ho_Chi_Minh')::date);
  v_meters jsonb;
begin
  if auth.uid() is null or not (public.has_perm(p_property, 'meter.view') or public.has_perm(p_property, 'meter.manage')) then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:meter.view';
  end if;
  if v_from > v_to or v_to - v_from > 92 then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', m.id, 'code', m.code, 'name', m.name, 'utility', m.utility, 'unit', m.unit,
      'days', (
        with seg as (
          select s.seg_date, s.kind, s.usage from public._meter_segments(m.id, v_from - 8, v_to) s
        ),
        d as (
          select g::date as day,
                 (select sum(usage) from seg where seg_date = g::date and kind = 'day') as day_usage,
                 (select sum(usage) from seg where seg_date = g::date and kind = 'night') as night_usage
          from generate_series(v_from - 8, v_to, interval '1 day') g
        ),
        e as (
          select d.*,
                 (select avg(x.night_usage) from d x where x.day < d.day and x.day >= d.day - 7 and x.night_usage is not null) as night_avg7,
                 (select count(x.night_usage) from d x where x.day < d.day and x.day >= d.day - 7) as night_n,
                 ps.rooms_sold
          from d left join public.pms_daily_stats ps on ps.property_id = p_property and ps.business_date = d.day
        )
        select coalesce(jsonb_agg(jsonb_build_object(
            'date', e.day, 'day_usage', e.day_usage, 'night_usage', e.night_usage,
            'total', case when e.day_usage is null and e.night_usage is null then null
                          else coalesce(e.day_usage, 0) + coalesce(e.night_usage, 0) end,
            'rooms_sold', e.rooms_sold,
            'per_room', case when e.rooms_sold > 0 and (e.day_usage is not null or e.night_usage is not null)
                             then round((coalesce(e.day_usage, 0) + coalesce(e.night_usage, 0)) / e.rooms_sold, 3) end,
            'night_avg7', case when e.night_n >= 3 then round(e.night_avg7, 3) end,
            'spike', m.utility = 'water' and e.night_usage is not null and e.night_usage >= 0.5
                     and e.night_n >= 3 and e.night_usage > 1.5 * e.night_avg7
          ) order by e.day desc), '[]'::jsonb)
        from e where e.day >= v_from
      )
    ) order by m.utility, m.code), '[]'::jsonb)
  into v_meters
  from public.utility_meters m where m.property_id = p_property and m.active;

  return jsonb_build_object('ok', true, 'meters', v_meters);
end;
$$;

revoke all on function public._meter_segments(uuid, date, date) from public, anon, authenticated;
revoke all on function public.meter_save(uuid, uuid, text, text, text, text, numeric, boolean) from public, anon;
revoke all on function public.meter_list(uuid) from public, anon;
revoke all on function public.meter_record(uuid, text, numeric, boolean, text) from public, anon;
revoke all on function public.meter_void(uuid, text) from public, anon;
revoke all on function public.meter_usage(uuid, date, date) from public, anon;
grant execute on function public.meter_save(uuid, uuid, text, text, text, text, numeric, boolean) to authenticated;
grant execute on function public.meter_list(uuid) to authenticated;
grant execute on function public.meter_record(uuid, text, numeric, boolean, text) to authenticated;
grant execute on function public.meter_void(uuid, text) to authenticated;
grant execute on function public.meter_usage(uuid, date, date) to authenticated;
