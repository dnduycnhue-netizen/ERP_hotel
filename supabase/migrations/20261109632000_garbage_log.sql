-- ============================================================================
-- Q348 — Nhật ký rác thải (P3 "rác thải")
--   * Ghi cân rác theo ngày và loại (thực phẩm, tái chế, sinh hoạt, nguy hại, khác): khối lượng kg,
--     phí thu gom (nếu có), đơn vị thu gom, ghi chú. Không đụng sổ kho/tiền.
--   * Ghi nhầm → HỦY có lý do (không sửa, không xóa; dòng hủy giữ lại và không tính vào tổng).
--   * Báo cáo: theo loại, theo ngày, kg và phí trên đêm phòng bán, so với kỳ liền trước cùng độ dài.
--   * Quyền: garbage.record (ghi, xem phiếu của mình), garbage.view (xem tất cả + báo cáo),
--     garbage.manage (hủy dòng của người khác).
--   * Ngày ghi: không tương lai, lùi tối đa 7 ngày so với hôm nay (giờ Việt Nam). Giờ ghi lấy giờ máy chủ.
-- ============================================================================

insert into public.permissions (code, module, name_vi, description_vi, risk_level, sort_order)
values
  ('garbage.record', 'Vận hành', 'Ghi nhật ký rác thải',
   'Ghi cân rác theo ngày và loại; xem các dòng do mình ghi.', 'normal', 460),
  ('garbage.view', 'Vận hành', 'Xem nhật ký và báo cáo rác thải',
   'Xem tất cả dòng nhật ký rác thải và báo cáo theo loại, theo ngày, trên đêm phòng bán.', 'normal', 461),
  ('garbage.manage', 'Vận hành', 'Hủy dòng nhật ký rác thải',
   'Hủy (có lý do) dòng nhật ký rác thải do người khác ghi.', 'sensitive', 462)
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_code)
select r.id, g.code
from public.roles r
join (values
  ('chef', 'garbage.record'), ('storekeeper', 'garbage.record'), ('engineer', 'garbage.record'),
  ('hk_supervisor', 'garbage.record'), ('sm_housekeeping', 'garbage.record'), ('outlet_head', 'garbage.record'),
  ('gm', 'garbage.view'), ('owner', 'garbage.view'), ('sm_owner', 'garbage.view'),
  ('cost_controller', 'garbage.view'), ('internal_audit', 'garbage.view'), ('sm_manager', 'garbage.view'),
  ('chief_accountant', 'garbage.view'), ('outlet_head', 'garbage.view'),
  ('gm', 'garbage.manage'), ('sm_manager', 'garbage.manage')
) as g(role_code, code) on g.role_code = r.code
where r.is_system
on conflict do nothing;

create table if not exists public.garbage_logs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  legal_entity_id uuid not null references public.legal_entities(id),
  property_id uuid not null references public.properties(id),
  business_date date not null,
  category text not null check (category in ('food', 'recyclable', 'general', 'hazardous', 'other')),
  weight_kg numeric(18,4) not null check (weight_kg > 0),
  fee_amount numeric(18,2) not null default 0 check (fee_amount >= 0),
  collector text check (collector is null or char_length(collector) <= 120),
  note text check (note is null or char_length(note) <= 300),
  status text not null default 'active' check (status in ('active', 'voided')),
  void_reason text,
  voided_by uuid references auth.users(id),
  voided_at timestamptz,
  created_by uuid not null references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((status = 'voided') = (void_reason is not null))
);
create index if not exists garbage_logs_property_date_idx on public.garbage_logs (property_id, business_date);

alter table public.garbage_logs enable row level security;
drop policy if exists garbage_logs_select on public.garbage_logs;
create policy garbage_logs_select on public.garbage_logs for select to authenticated
  using (
    property_id in (select public.my_property_ids())
    and (
      (select public.has_perm(property_id, 'garbage.view'))
      or (created_by = auth.uid() and (select public.has_perm(property_id, 'garbage.record')))
    )
  );
revoke all on public.garbage_logs from anon, authenticated;
grant select on public.garbage_logs to authenticated;

drop trigger if exists trg_garbage_logs_updated_at on public.garbage_logs;
create trigger trg_garbage_logs_updated_at before update on public.garbage_logs
  for each row execute function public.set_updated_at();
drop trigger if exists trg_garbage_logs_audit on public.garbage_logs;
create trigger trg_garbage_logs_audit after insert or update or delete on public.garbage_logs
  for each row execute function public.audit_trigger();

-- Ghi một dòng.
create or replace function public.garbage_record(
  p_property uuid, p_date date, p_category text, p_weight_kg numeric,
  p_fee numeric default 0, p_collector text default null, p_note text default null)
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
  perform public.require_perm(p_property, 'garbage.record');
  select org_id, legal_entity_id into v_org, v_entity from public.properties where id = p_property;
  if p_category is null or p_category not in ('food', 'recyclable', 'general', 'hazardous', 'other')
     or p_weight_kg is null or p_weight_kg <= 0 or coalesce(p_fee, 0) < 0
     or v_date > v_today or v_date < v_today - 7 then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  insert into public.garbage_logs (org_id, legal_entity_id, property_id, business_date, category,
    weight_kg, fee_amount, collector, note)
  values (v_org, v_entity, p_property, v_date, p_category, p_weight_kg, coalesce(p_fee, 0),
    nullif(btrim(p_collector), ''), nullif(btrim(p_note), ''))
  returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id);
end;
$$;
revoke all on function public.garbage_record(uuid, date, text, numeric, numeric, text, text) from public, anon, authenticated;
grant execute on function public.garbage_record(uuid, date, text, numeric, numeric, text, text) to authenticated;

-- Hủy một dòng: người ghi hủy dòng của mình trong ngày ghi (giờ VN) hoặc người có garbage.manage; luôn cần lý do.
create or replace function public.garbage_void(p_property uuid, p_id uuid, p_reason text)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_row public.garbage_logs%rowtype;
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:garbage.record';
  end if;
  select * into v_row from public.garbage_logs where id = p_id and property_id = p_property for update;
  if not found then
    raise exception 'ERR_GARBAGE_NOT_FOUND';
  end if;
  if public.has_perm(p_property, 'garbage.manage') then
    null;
  else
    perform public.require_perm(p_property, 'garbage.record');
    if v_row.created_by <> auth.uid() then
      raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:garbage.manage';
    end if;
    if (v_row.created_at at time zone 'Asia/Ho_Chi_Minh')::date <> v_today then
      raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:garbage.manage';
    end if;
  end if;
  if p_reason is null or char_length(btrim(p_reason)) < 3 then
    raise exception 'ERR_REASON_REQUIRED';
  end if;
  if v_row.status <> 'active' then
    raise exception 'ERR_INVALID_STATUS';
  end if;
  update public.garbage_logs
     set status = 'voided', void_reason = btrim(p_reason), voided_by = auth.uid(), voided_at = now()
   where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id);
end;
$$;
revoke all on function public.garbage_void(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.garbage_void(uuid, uuid, text) to authenticated;

-- Danh sách: người có garbage.view thấy tất cả; người chỉ có garbage.record thấy dòng của mình.
create or replace function public.garbage_list(p_property uuid, p_from date, p_to date)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_all boolean;
  v_can_record boolean;
begin
  v_all := public.has_perm(p_property, 'garbage.view');
  v_can_record := public.has_perm(p_property, 'garbage.record');
  if not v_all and not v_can_record then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:garbage.view';
  end if;
  if p_from is null or p_to is null or p_from > p_to or p_to - p_from > 366 then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  return jsonb_build_object('ok', true, 'can_record', v_can_record, 'can_see_all', v_all,
    'can_void_any', public.has_perm(p_property, 'garbage.manage'),
    'me', auth.uid(),
    'rows', coalesce((select jsonb_agg(jsonb_build_object(
        'id', g.id, 'business_date', g.business_date, 'category', g.category,
        'weight_kg', g.weight_kg, 'fee_amount', g.fee_amount, 'collector', g.collector, 'note', g.note,
        'status', g.status, 'void_reason', g.void_reason,
        'created_by', g.created_by, 'created_by_name', p.full_name, 'created_at', g.created_at)
      order by g.business_date desc, g.created_at desc)
      from public.garbage_logs g left join public.profiles p on p.id = g.created_by
      where g.property_id = p_property and g.business_date between p_from and p_to
        and (v_all or g.created_by = auth.uid())), '[]'::jsonb));
end;
$$;
revoke all on function public.garbage_list(uuid, date, date) from public, anon, authenticated;
grant execute on function public.garbage_list(uuid, date, date) to authenticated;

-- Báo cáo: theo loại, theo ngày, kg/phí trên đêm phòng bán, so kỳ liền trước cùng độ dài.
create or replace function public.garbage_report(p_property uuid, p_from date, p_to date)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_days integer;
  v_pfrom date;
  v_pto date;
  v_kg numeric;
  v_fee numeric;
  v_pkg numeric;
  v_pfee numeric;
  v_rs numeric;
  v_prs numeric;
begin
  perform public.require_perm(p_property, 'garbage.view');
  if p_from is null or p_to is null or p_from > p_to or p_to - p_from > 366 then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  v_days := p_to - p_from + 1;
  v_pto := p_from - 1;
  v_pfrom := p_from - v_days;
  select coalesce(sum(weight_kg), 0), coalesce(sum(fee_amount), 0) into v_kg, v_fee
  from public.garbage_logs where property_id = p_property and status = 'active'
    and business_date between p_from and p_to;
  select coalesce(sum(weight_kg), 0), coalesce(sum(fee_amount), 0) into v_pkg, v_pfee
  from public.garbage_logs where property_id = p_property and status = 'active'
    and business_date between v_pfrom and v_pto;
  v_rs := public._report_rooms_sold(p_property, p_from, p_to);
  v_prs := public._report_rooms_sold(p_property, v_pfrom, v_pto);
  return jsonb_build_object('ok', true, 'from', p_from, 'to', p_to, 'prev_from', v_pfrom, 'prev_to', v_pto,
    'by_category', coalesce((select jsonb_agg(jsonb_build_object(
        'category', category, 'entries', n, 'weight_kg', kg, 'fee_amount', fee,
        'share_pct', case when v_kg > 0 then round(kg / v_kg * 100, 1) end) order by kg desc)
      from (select category, count(*) as n, sum(weight_kg) as kg, sum(fee_amount) as fee
        from public.garbage_logs where property_id = p_property and status = 'active'
          and business_date between p_from and p_to group by category) q), '[]'::jsonb),
    'by_day', coalesce((select jsonb_agg(jsonb_build_object('business_date', d, 'weight_kg', kg) order by d)
      from (select business_date as d, sum(weight_kg) as kg from public.garbage_logs
        where property_id = p_property and status = 'active' and business_date between p_from and p_to
        group by business_date) q), '[]'::jsonb),
    'totals', jsonb_build_object('weight_kg', v_kg, 'fee_amount', v_fee, 'rooms_sold', v_rs,
      'kg_per_room_sold', case when v_rs > 0 then round(v_kg / v_rs, 3) end,
      'fee_per_room_sold', case when v_rs > 0 then round(v_fee / v_rs, 0) end,
      'prev_weight_kg', v_pkg, 'prev_fee_amount', v_pfee, 'prev_rooms_sold', v_prs,
      'weight_change_pct', case when v_pkg > 0 then round((v_kg - v_pkg) / v_pkg * 100, 1) end,
      'prev_kg_per_room_sold', case when v_prs > 0 then round(v_pkg / v_prs, 3) end));
end;
$$;
revoke all on function public.garbage_report(uuid, date, date) from public, anon, authenticated;
grant execute on function public.garbage_report(uuid, date, date) to authenticated;
