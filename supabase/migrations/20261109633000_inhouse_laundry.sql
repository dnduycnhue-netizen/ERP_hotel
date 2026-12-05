-- ============================================================================
-- Q349 — Giặt nội bộ (P3 "giặt nội bộ")
--   * Ghi từng mẻ giặt tại khách sạn: ngày, loại đồ giặt (đồ vải buồng, đồ vải F&B, spa/hồ bơi, đồng phục, khác),
--     khối lượng kg, số lượt máy, chi phí hóa chất, chi phí năng lượng/nước (nhập tay), ghi chú. Không đụng sổ kho/tiền.
--   * Ghi nhầm → HỦY có lý do (không sửa/xóa; dòng hủy giữ lại, không tính vào tổng).
--   * Báo cáo: theo loại, theo ngày, giá giặt trên kg và trên đêm phòng bán, kg trên đêm phòng bán, so kỳ liền trước;
--     tùy chọn nhập "giá giặt ngoài (đ/kg)" để so tiết kiệm/vượt (tính trong Postgres, không lưu).
--   * Quyền: laundry.record (ghi, xem dòng của mình), laundry.view (xem tất cả + báo cáo), laundry.manage (hủy dòng người khác).
--   * Ngày ghi: không tương lai, lùi tối đa 7 ngày (giờ Việt Nam).
-- ============================================================================

insert into public.permissions (code, module, name_vi, description_vi, risk_level, sort_order)
values
  ('laundry.record', 'Vận hành', 'Ghi nhật ký giặt nội bộ',
   'Ghi mẻ giặt tại khách sạn (kg, số lượt, chi phí); xem các dòng do mình ghi.', 'normal', 470),
  ('laundry.view', 'Vận hành', 'Xem nhật ký và báo cáo giặt nội bộ',
   'Xem tất cả mẻ giặt nội bộ và báo cáo giá giặt trên kg, trên đêm phòng bán.', 'normal', 471),
  ('laundry.manage', 'Vận hành', 'Hủy mẻ giặt nội bộ',
   'Hủy (có lý do) mẻ giặt nội bộ do người khác ghi.', 'sensitive', 472)
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_code)
select r.id, g.code
from public.roles r
join (values
  ('hk_supervisor', 'laundry.record'), ('sm_housekeeping', 'laundry.record'),
  ('gm', 'laundry.view'), ('owner', 'laundry.view'), ('sm_owner', 'laundry.view'),
  ('cost_controller', 'laundry.view'), ('internal_audit', 'laundry.view'), ('sm_manager', 'laundry.view'),
  ('chief_accountant', 'laundry.view'), ('hk_supervisor', 'laundry.view'),
  ('gm', 'laundry.manage'), ('sm_manager', 'laundry.manage')
) as g(role_code, code) on g.role_code = r.code
where r.is_system
on conflict do nothing;

create table if not exists public.laundry_runs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  legal_entity_id uuid not null references public.legal_entities(id),
  property_id uuid not null references public.properties(id),
  business_date date not null,
  load_type text not null check (load_type in ('room_linen', 'fnb_linen', 'spa_pool', 'uniform', 'other')),
  weight_kg numeric(18,4) not null check (weight_kg > 0),
  cycles integer not null default 1 check (cycles >= 1 and cycles <= 99),
  chemical_cost numeric(18,2) not null default 0 check (chemical_cost >= 0),
  energy_cost numeric(18,2) not null default 0 check (energy_cost >= 0),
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
create index if not exists laundry_runs_property_date_idx on public.laundry_runs (property_id, business_date);

alter table public.laundry_runs enable row level security;
drop policy if exists laundry_runs_select on public.laundry_runs;
create policy laundry_runs_select on public.laundry_runs for select to authenticated
  using (
    property_id in (select public.my_property_ids())
    and (
      (select public.has_perm(property_id, 'laundry.view'))
      or (created_by = auth.uid() and (select public.has_perm(property_id, 'laundry.record')))
    )
  );
revoke all on public.laundry_runs from anon, authenticated;
grant select on public.laundry_runs to authenticated;

drop trigger if exists trg_laundry_runs_updated_at on public.laundry_runs;
create trigger trg_laundry_runs_updated_at before update on public.laundry_runs
  for each row execute function public.set_updated_at();
drop trigger if exists trg_laundry_runs_audit on public.laundry_runs;
create trigger trg_laundry_runs_audit after insert or update or delete on public.laundry_runs
  for each row execute function public.audit_trigger();

create or replace function public.laundry_record(
  p_property uuid, p_date date, p_load_type text, p_weight_kg numeric,
  p_cycles integer default 1, p_chemical_cost numeric default 0, p_energy_cost numeric default 0,
  p_note text default null)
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
  perform public.require_perm(p_property, 'laundry.record');
  select org_id, legal_entity_id into v_org, v_entity from public.properties where id = p_property;
  if p_load_type is null or p_load_type not in ('room_linen', 'fnb_linen', 'spa_pool', 'uniform', 'other')
     or p_weight_kg is null or p_weight_kg <= 0
     or coalesce(p_cycles, 1) < 1 or coalesce(p_cycles, 1) > 99
     or coalesce(p_chemical_cost, 0) < 0 or coalesce(p_energy_cost, 0) < 0
     or v_date > v_today or v_date < v_today - 7 then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  insert into public.laundry_runs (org_id, legal_entity_id, property_id, business_date, load_type,
    weight_kg, cycles, chemical_cost, energy_cost, note)
  values (v_org, v_entity, p_property, v_date, p_load_type, p_weight_kg, coalesce(p_cycles, 1),
    coalesce(p_chemical_cost, 0), coalesce(p_energy_cost, 0), nullif(btrim(p_note), ''))
  returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id);
end;
$$;
revoke all on function public.laundry_record(uuid, date, text, numeric, integer, numeric, numeric, text) from public, anon, authenticated;
grant execute on function public.laundry_record(uuid, date, text, numeric, integer, numeric, numeric, text) to authenticated;

create or replace function public.laundry_void(p_property uuid, p_id uuid, p_reason text)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_row public.laundry_runs%rowtype;
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:laundry.record';
  end if;
  select * into v_row from public.laundry_runs where id = p_id and property_id = p_property for update;
  if not found then
    raise exception 'ERR_LAUNDRY_NOT_FOUND';
  end if;
  if not public.has_perm(p_property, 'laundry.manage') then
    perform public.require_perm(p_property, 'laundry.record');
    if v_row.created_by <> auth.uid()
       or (v_row.created_at at time zone 'Asia/Ho_Chi_Minh')::date <> v_today then
      raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:laundry.manage';
    end if;
  end if;
  if p_reason is null or char_length(btrim(p_reason)) < 3 then
    raise exception 'ERR_REASON_REQUIRED';
  end if;
  if v_row.status <> 'active' then
    raise exception 'ERR_INVALID_STATUS';
  end if;
  update public.laundry_runs
     set status = 'voided', void_reason = btrim(p_reason), voided_by = auth.uid(), voided_at = now()
   where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id);
end;
$$;
revoke all on function public.laundry_void(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.laundry_void(uuid, uuid, text) to authenticated;

create or replace function public.laundry_list(p_property uuid, p_from date, p_to date)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_all boolean := public.has_perm(p_property, 'laundry.view');
  v_can_record boolean := public.has_perm(p_property, 'laundry.record');
begin
  if not v_all and not v_can_record then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:laundry.view';
  end if;
  if p_from is null or p_to is null or p_from > p_to or p_to - p_from > 366 then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  return jsonb_build_object('ok', true, 'can_record', v_can_record, 'can_see_all', v_all,
    'can_void_any', public.has_perm(p_property, 'laundry.manage'), 'me', auth.uid(),
    'rows', coalesce((select jsonb_agg(jsonb_build_object(
        'id', g.id, 'business_date', g.business_date, 'load_type', g.load_type,
        'weight_kg', g.weight_kg, 'cycles', g.cycles,
        'chemical_cost', g.chemical_cost, 'energy_cost', g.energy_cost, 'note', g.note,
        'status', g.status, 'void_reason', g.void_reason,
        'created_by', g.created_by, 'created_by_name', p.full_name, 'created_at', g.created_at)
      order by g.business_date desc, g.created_at desc)
      from public.laundry_runs g left join public.profiles p on p.id = g.created_by
      where g.property_id = p_property and g.business_date between p_from and p_to
        and (v_all or g.created_by = auth.uid())), '[]'::jsonb));
end;
$$;
revoke all on function public.laundry_list(uuid, date, date) from public, anon, authenticated;
grant execute on function public.laundry_list(uuid, date, date) to authenticated;

-- Báo cáo; p_external_price = giá giặt ngoài đ/kg (tùy chọn) để so tiết kiệm/vượt.
create or replace function public.laundry_report(p_property uuid, p_from date, p_to date, p_external_price numeric default null)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_days integer;
  v_pfrom date;
  v_pto date;
  v_kg numeric;
  v_cyc bigint;
  v_chem numeric;
  v_energy numeric;
  v_cost numeric;
  v_pkg numeric;
  v_pcost numeric;
  v_rs numeric;
  v_prs numeric;
begin
  perform public.require_perm(p_property, 'laundry.view');
  if p_from is null or p_to is null or p_from > p_to or p_to - p_from > 366
     or (p_external_price is not null and p_external_price < 0) then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  v_days := p_to - p_from + 1;
  v_pto := p_from - 1;
  v_pfrom := p_from - v_days;
  select coalesce(sum(weight_kg), 0), coalesce(sum(cycles), 0), coalesce(sum(chemical_cost), 0), coalesce(sum(energy_cost), 0)
    into v_kg, v_cyc, v_chem, v_energy
  from public.laundry_runs where property_id = p_property and status = 'active'
    and business_date between p_from and p_to;
  v_cost := v_chem + v_energy;
  select coalesce(sum(weight_kg), 0), coalesce(sum(chemical_cost + energy_cost), 0) into v_pkg, v_pcost
  from public.laundry_runs where property_id = p_property and status = 'active'
    and business_date between v_pfrom and v_pto;
  v_rs := public._report_rooms_sold(p_property, p_from, p_to);
  v_prs := public._report_rooms_sold(p_property, v_pfrom, v_pto);
  return jsonb_build_object('ok', true, 'from', p_from, 'to', p_to, 'prev_from', v_pfrom, 'prev_to', v_pto,
    'by_type', coalesce((select jsonb_agg(jsonb_build_object(
        'load_type', load_type, 'runs', n, 'weight_kg', kg, 'cycles', cyc, 'cost', cost,
        'cost_per_kg', case when kg > 0 then round(cost / kg, 0) end,
        'share_pct', case when v_kg > 0 then round(kg / v_kg * 100, 1) end) order by kg desc)
      from (select load_type, count(*) as n, sum(weight_kg) as kg, sum(cycles) as cyc,
          sum(chemical_cost + energy_cost) as cost
        from public.laundry_runs where property_id = p_property and status = 'active'
          and business_date between p_from and p_to group by load_type) q), '[]'::jsonb),
    'by_day', coalesce((select jsonb_agg(jsonb_build_object('business_date', d, 'weight_kg', kg, 'cost', cost) order by d)
      from (select business_date as d, sum(weight_kg) as kg, sum(chemical_cost + energy_cost) as cost
        from public.laundry_runs where property_id = p_property and status = 'active'
          and business_date between p_from and p_to group by business_date) q), '[]'::jsonb),
    'totals', jsonb_build_object('weight_kg', v_kg, 'cycles', v_cyc,
      'chemical_cost', v_chem, 'energy_cost', v_energy, 'cost', v_cost, 'rooms_sold', v_rs,
      'cost_per_kg', case when v_kg > 0 then round(v_cost / v_kg, 0) end,
      'kg_per_room_sold', case when v_rs > 0 then round(v_kg / v_rs, 3) end,
      'cost_per_room_sold', case when v_rs > 0 then round(v_cost / v_rs, 0) end,
      'prev_weight_kg', v_pkg, 'prev_cost', v_pcost,
      'prev_cost_per_kg', case when v_pkg > 0 then round(v_pcost / v_pkg, 0) end,
      'external_price_per_kg', p_external_price,
      'external_cost', case when p_external_price is not null then round(v_kg * p_external_price, 0) end,
      'saving_vs_external', case when p_external_price is not null then round(v_kg * p_external_price - v_cost, 0) end),
    'notes', jsonb_build_array(
      'Chi phi chi gom hoa chat va nang luong/nuoc nhap tay; chua tinh nhan cong va khau hao may.'));
end;
$$;
revoke all on function public.laundry_report(uuid, date, date, numeric) from public, anon, authenticated;
grant execute on function public.laundry_report(uuid, date, date, numeric) to authenticated;
