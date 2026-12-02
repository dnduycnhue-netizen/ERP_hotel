-- ============================================================================
-- Q324 — 20261109611000_keyitem_count  (docs/modules/M06d-keyitem-count.md, BUSINESS-RULES 6.2)
--   Kiem ke cuoi ngay Key Items cho bep/nha hang (kho outlet): dem mu theo don vi kho, so voi tieu hao ly thuyet
--   (ban + comp da duyet x dinh muc), nguong 3% (nhan 0,7 voi ho so without_cc), dem lai DUNG 1 lan khong lo so,
--   con lech -> bat buoc ly do (forgot_waste, pos_wrong_item, guest_return, tasting, unknown), canh bao
--   KEYITEM_VARIANCE. KHONG tu dieu chinh ton kho, chua khoa ca.
--   * Quyen: keycount.perform / keycount.review / alert.receive.keyitem_variance.
--   * Bang: keyitem_count_sessions, keyitem_count_lines (RLS chi SELECT cho review; ghi qua RPC).
--   * RPC: keyitem_count_open/today/save_line/set_reason/submit/review_list/review_get/void.
-- ============================================================================

insert into public.permissions (code, module, name_vi, description_vi, risk_level, sort_order)
values
  ('keycount.perform', 'Nhà hàng', 'Kiểm kê cuối ngày Key Items',
   'Mở phiếu kiểm kê cuối ngày, đếm mù từng mặt hàng, nhập lý do khi lệch và nộp.', 'normal', 391),
  ('keycount.review', 'Nhà hàng', 'Xem kết quả kiểm kê Key Items',
   'Xem chênh lệch kiểm kê cuối ngày so với lý thuyết và hủy phiếu.', 'sensitive', 392),
  ('alert.receive.keyitem_variance', 'Cảnh báo', 'Nhận cảnh báo lệch Key Items',
   'Nhận cảnh báo khi kiểm kê cuối ngày lệch ngoài ngưỡng.', 'normal', 1597)
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_code)
select r.id, g.code
from public.roles r
join (values
  ('chef', 'keycount.perform'), ('sm_kitchen', 'keycount.perform'),
  ('outlet_head', 'keycount.perform'), ('bartender', 'keycount.perform'),
  ('gm', 'keycount.review'), ('owner', 'keycount.review'),
  ('cost_controller', 'keycount.review'), ('internal_audit', 'keycount.review'),
  ('sm_manager', 'keycount.review'), ('sm_owner', 'keycount.review'),
  ('gm', 'alert.receive.keyitem_variance'), ('owner', 'alert.receive.keyitem_variance'),
  ('cost_controller', 'alert.receive.keyitem_variance'), ('internal_audit', 'alert.receive.keyitem_variance'),
  ('sm_manager', 'alert.receive.keyitem_variance'), ('sm_owner', 'alert.receive.keyitem_variance')
) as g(role_code, code) on g.role_code = r.code
where r.is_system
on conflict do nothing;

create table if not exists public.keyitem_count_sessions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  legal_entity_id uuid not null references public.legal_entities(id),
  property_id uuid not null references public.properties(id),
  warehouse_id uuid not null,
  business_date date not null,
  status text not null default 'open' check (status in ('open', 'recount', 'need_reason', 'submitted', 'voided')),
  is_baseline boolean not null default false,
  prev_session_id uuid references public.keyitem_count_sessions(id),
  recount_used boolean not null default false,
  created_by uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now(),
  submitted_by uuid references auth.users(id),
  submitted_at timestamptz,
  voided_by uuid references auth.users(id),
  voided_at timestamptz,
  void_reason text,
  updated_at timestamptz not null default now(),
  foreign key (warehouse_id, property_id) references public.warehouses(id, property_id),
  check ((status = 'voided') = (voided_at is not null))
);
create unique index if not exists keyitem_count_sessions_live_uniq
  on public.keyitem_count_sessions (warehouse_id, business_date) where status <> 'voided';
create index if not exists keyitem_count_sessions_prop_idx
  on public.keyitem_count_sessions (property_id, business_date desc);

create table if not exists public.keyitem_count_lines (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  session_id uuid not null references public.keyitem_count_sessions(id) on delete cascade,
  item_id uuid not null,
  is_extra boolean not null default false,
  counted_qty numeric(18,4) check (counted_qty is null or (counted_qty >= 0 and counted_qty <= 10000000)),
  first_counted_qty numeric(18,4),
  needs_recount boolean not null default false,
  opening_qty numeric(18,4),
  in_qty numeric(18,4),
  actual_qty numeric(18,4),
  theoretical_qty numeric(18,4),
  variance_qty numeric(18,4),
  variance_pct numeric(10,2),
  over_threshold boolean not null default false,
  unconverted_lines integer not null default 0,
  reason_code text check (reason_code is null or reason_code in
    ('forgot_waste', 'pos_wrong_item', 'guest_return', 'tasting', 'unknown')),
  reason_note text check (reason_note is null or char_length(reason_note) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (session_id, item_id),
  foreign key (item_id, org_id) references public.items(id, org_id)
);

alter table public.keyitem_count_sessions enable row level security;
alter table public.keyitem_count_lines enable row level security;
drop policy if exists keyitem_count_sessions_select on public.keyitem_count_sessions;
create policy keyitem_count_sessions_select on public.keyitem_count_sessions for select to authenticated
  using (property_id in (select public.my_property_ids()) and public.has_perm(property_id, 'keycount.review'));
drop policy if exists keyitem_count_lines_select on public.keyitem_count_lines;
create policy keyitem_count_lines_select on public.keyitem_count_lines for select to authenticated
  using (exists (
    select 1 from public.keyitem_count_sessions s
    where s.id = session_id and s.property_id in (select public.my_property_ids())
      and public.has_perm(s.property_id, 'keycount.review')));
revoke insert, update, delete on public.keyitem_count_sessions from anon, authenticated;
revoke insert, update, delete on public.keyitem_count_lines from anon, authenticated;

drop trigger if exists trg_keyitem_count_sessions_updated_at on public.keyitem_count_sessions;
create trigger trg_keyitem_count_sessions_updated_at before update on public.keyitem_count_sessions
  for each row execute function public.set_updated_at();
drop trigger if exists trg_keyitem_count_lines_updated_at on public.keyitem_count_lines;
create trigger trg_keyitem_count_lines_updated_at before update on public.keyitem_count_lines
  for each row execute function public.set_updated_at();
drop trigger if exists trg_keyitem_count_sessions_audit on public.keyitem_count_sessions;
create trigger trg_keyitem_count_sessions_audit after insert or update or delete on public.keyitem_count_sessions
  for each row execute function public.audit_trigger();
drop trigger if exists trg_keyitem_count_lines_audit on public.keyitem_count_lines;
create trigger trg_keyitem_count_lines_audit after insert or update or delete on public.keyitem_count_lines
  for each row execute function public.audit_trigger();

-- Mo (hoac tra lai) phieu hom nay; chon Key Items cua kho + toi da 3 ma ngau nhien (on dinh theo phieu).
create or replace function public.keyitem_count_open(p_property uuid, p_warehouse uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_prop record;
  v_wh uuid;
  v_ex record;
  v_prev uuid;
  v_id uuid;
  v_n integer;
begin
  perform public.require_perm(p_property, 'keycount.perform');
  select pr.org_id, pr.legal_entity_id into v_prop from public.properties pr where pr.id = p_property;
  select w.id into v_wh from public.warehouses w
  where w.id = p_warehouse and w.property_id = p_property and w.kind = 'outlet';
  if v_prop.org_id is null or v_wh is null then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;

  select s.id, s.status into v_ex from public.keyitem_count_sessions s
  where s.warehouse_id = p_warehouse and s.business_date = v_today and s.status <> 'voided';
  if found then
    if v_ex.status = 'submitted' then
      raise exception using errcode = 'P0001', message = 'ERR_INVALID_STATUS';
    end if;
    return jsonb_build_object('ok', true, 'id', v_ex.id);
  end if;

  select s.id into v_prev from public.keyitem_count_sessions s
  where s.warehouse_id = p_warehouse and s.status = 'submitted' and s.business_date < v_today
  order by s.business_date desc, s.submitted_at desc limit 1;

  insert into public.keyitem_count_sessions
    (org_id, legal_entity_id, property_id, warehouse_id, business_date, is_baseline, prev_session_id)
  values (v_prop.org_id, v_prop.legal_entity_id, p_property, p_warehouse, v_today, v_prev is null, v_prev)
  returning id into v_id;

  -- Key Items co ton hoac co phat sinh 30 ngay o kho nay (khong gom ruou can duoc: da co phien can rieng).
  insert into public.keyitem_count_lines (org_id, session_id, item_id, is_extra)
  select v_prop.org_id, v_id, i.id, false
  from public.items i
  where i.org_id = v_prop.org_id and i.status = 'active' and i.is_key_item and i.tare_g is null
    and (exists (select 1 from public.stock_balances b where b.warehouse_id = p_warehouse and b.item_id = i.id and b.qty > 0)
         or exists (select 1 from public.stock_moves m where m.warehouse_id = p_warehouse and m.item_id = i.id
                    and m.posted_at > now() - interval '30 days'));
  insert into public.keyitem_count_lines (org_id, session_id, item_id, is_extra)
  select v_prop.org_id, v_id, x.id, true
  from (
    select i.id from public.items i
    where i.org_id = v_prop.org_id and i.status = 'active' and not i.is_key_item and i.tare_g is null
      and exists (select 1 from public.stock_balances b where b.warehouse_id = p_warehouse and b.item_id = i.id and b.qty > 0)
    order by md5(v_id::text || i.id::text) limit 3
  ) x;

  select count(*) into v_n from public.keyitem_count_lines where session_id = v_id;
  if v_n = 0 then
    raise exception using errcode = 'P0001', message = 'ERR_KEYCOUNT_NO_ITEMS';
  end if;
  return jsonb_build_object('ok', true, 'id', v_id);
end;
$$;

-- Cho nguoi dem: khong co so so sach / ly thuyet / lech.
create or replace function public.keyitem_count_today(p_property uuid, p_warehouse uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_s record;
  v_items jsonb;
begin
  perform public.require_perm(p_property, 'keycount.perform');
  if not exists (select 1 from public.warehouses w where w.id = p_warehouse and w.property_id = p_property and w.kind = 'outlet') then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;
  select s.id, s.status into v_s from public.keyitem_count_sessions s
  where s.warehouse_id = p_warehouse and s.business_date = v_today and s.status <> 'voided';
  if not found then
    return jsonb_build_object('ok', true, 'session', null, 'items', '[]'::jsonb);
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', it.id, 'code', it.code, 'name', it.name, 'uom', it.stock_uom,
      'counted_qty', l.counted_qty, 'needs_recount', l.needs_recount,
      'needs_reason', v_s.status = 'need_reason' and l.over_threshold,
      'reason_code', l.reason_code, 'reason_note', l.reason_note
    ) order by l.is_extra, it.name), '[]'::jsonb) into v_items
  from public.keyitem_count_lines l join public.items it on it.id = l.item_id and it.org_id = l.org_id
  where l.session_id = v_s.id;
  return jsonb_build_object('ok', true, 'session', jsonb_build_object('id', v_s.id, 'status', v_s.status), 'items', v_items);
end;
$$;

create or replace function public.keyitem_count_save_line(p_session uuid, p_item uuid, p_qty numeric)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_s record;
  v_l record;
begin
  select s.id, s.property_id, s.status into v_s from public.keyitem_count_sessions s where s.id = p_session for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ERR_KEYCOUNT_NOT_FOUND';
  end if;
  perform public.require_perm(v_s.property_id, 'keycount.perform');
  if v_s.status not in ('open', 'recount') then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_STATUS';
  end if;
  if p_qty is null or p_qty < 0 or p_qty > 10000000 then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;
  select l.id, l.counted_qty, l.needs_recount, l.first_counted_qty into v_l
  from public.keyitem_count_lines l where l.session_id = p_session and l.item_id = p_item;
  if not found then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;
  if v_s.status = 'recount' and not v_l.needs_recount then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_STATUS';
  end if;
  update public.keyitem_count_lines
  set counted_qty = round(p_qty, 4),
      first_counted_qty = case when v_l.needs_recount then coalesce(v_l.first_counted_qty, v_l.counted_qty)
                               else v_l.first_counted_qty end,
      needs_recount = false
  where id = v_l.id;
  return jsonb_build_object('ok', true);
end;
$$;

-- Ly do cho dong con lech sau khi dem lai (trang thai need_reason).
create or replace function public.keyitem_count_set_reason(p_session uuid, p_item uuid, p_reason text, p_note text default null)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_s record;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  select s.id, s.property_id, s.status into v_s from public.keyitem_count_sessions s where s.id = p_session for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ERR_KEYCOUNT_NOT_FOUND';
  end if;
  perform public.require_perm(v_s.property_id, 'keycount.perform');
  if v_s.status <> 'need_reason' then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_STATUS';
  end if;
  if p_reason is null or p_reason not in ('forgot_waste', 'pos_wrong_item', 'guest_return', 'tasting', 'unknown')
     or (v_note is not null and char_length(v_note) > 300)
     or not exists (select 1 from public.keyitem_count_lines l
                    where l.session_id = p_session and l.item_id = p_item and l.over_threshold) then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;
  update public.keyitem_count_lines set reason_code = p_reason, reason_note = v_note
  where session_id = p_session and item_id = p_item;
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.keyitem_count_submit(p_session uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_s record;
  v_prev record;
  v_line record;
  v_open numeric;
  v_in numeric;
  v_theo numeric;
  v_unconv integer;
  v_actual numeric;
  v_var numeric;
  v_pct numeric;
  v_over boolean;
  v_thr numeric;
  v_over_ids uuid[] := '{}';
  v_profile text;
begin
  select s.* into v_s from public.keyitem_count_sessions s where s.id = p_session for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ERR_KEYCOUNT_NOT_FOUND';
  end if;
  perform public.require_perm(v_s.property_id, 'keycount.perform');
  if v_s.status not in ('open', 'recount', 'need_reason') then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_STATUS';
  end if;
  if exists (select 1 from public.keyitem_count_lines l where l.session_id = p_session and l.counted_qty is null) then
    raise exception using errcode = 'P0001', message = 'ERR_KEYCOUNT_INCOMPLETE';
  end if;

  -- Buoc chot: da co ly do cho moi dong con lech -> nop.
  if v_s.status = 'need_reason' then
    if exists (select 1 from public.keyitem_count_lines l
               where l.session_id = p_session and l.over_threshold and l.reason_code is null) then
      raise exception using errcode = 'P0001', message = 'ERR_KEYCOUNT_REASON_REQUIRED';
    end if;
    update public.keyitem_count_sessions
    set status = 'submitted', submitted_by = auth.uid(), submitted_at = now() where id = p_session;
    perform public._create_alert(
      v_s.property_id, 'KEYITEM_VARIANCE', 'warn', 'Key Items cuối ngày lệch ngoài ngưỡng',
      jsonb_build_object('business_date', v_s.business_date,
        'items_over', (select count(*) from public.keyitem_count_lines l where l.session_id = p_session and l.over_threshold)),
      'keyitem_count', p_session);
    return jsonb_build_object('ok', true, 'status', 'submitted', 'over_items', '[]'::jsonb);
  end if;

  select pr.sod_profile into v_profile from public.properties pr where pr.id = v_s.property_id;
  -- Nguong 3% (nhan 0,7 voi ho so without_cc); khi ly thuyet = 0 thi lech tuyet doi > 0,5 don vi kho.
  v_thr := 3 * case when v_profile = 'without_cc' then 0.7 else 1 end;

  if not v_s.is_baseline then
    select ps.business_date, ps.submitted_at into v_prev
    from public.keyitem_count_sessions ps where ps.id = v_s.prev_session_id;
    for v_line in
      select l.id, l.item_id, l.counted_qty, it.stock_to_recipe, it.stock_uom, it.recipe_uom
      from public.keyitem_count_lines l
      join public.items it on it.id = l.item_id and it.org_id = l.org_id
      where l.session_id = p_session
    loop
      select pl.counted_qty into v_open from public.keyitem_count_lines pl
      where pl.session_id = v_s.prev_session_id and pl.item_id = v_line.item_id;
      if v_open is null then
        -- Mat hang moi vao danh sach: moc goc rieng, chua tinh lech.
        update public.keyitem_count_lines
        set opening_qty = null, in_qty = null, actual_qty = null, theoretical_qty = null,
            variance_qty = null, variance_pct = null, over_threshold = false, needs_recount = false,
            unconverted_lines = 0
        where id = v_line.id;
        continue;
      end if;

      select coalesce(sum(m.qty), 0) into v_in
      from public.stock_moves m
      where m.warehouse_id = v_s.warehouse_id and m.item_id = v_line.item_id
        and m.posted_at > v_prev.submitted_at and m.move_type <> 'adjust_count';

      with sold as (
        select ds.qty * rl.qty * (1 + rl.loss_pct / 100.0) as base_qty,
               case when rl.uom = v_line.stock_uom then 1::numeric
                    when rl.uom = v_line.recipe_uom and v_line.stock_to_recipe > 0 then 1 / v_line.stock_to_recipe end as factor
        from public.dish_sales ds
        join lateral (
          select rv.id from public.recipe_versions rv
          where rv.recipe_id = ds.recipe_id and rv.valid_from <= ds.business_date
          order by rv.valid_from desc, rv.version_no desc limit 1
        ) ver on true
        join public.recipe_lines rl on rl.version_id = ver.id and rl.item_id = v_line.item_id
        where ds.property_id = v_s.property_id and ds.voided_at is null and ds.recipe_id is not null
          and ds.business_date > v_prev.business_date and ds.business_date <= v_s.business_date
        union all
        select dc.qty * rl.qty * (1 + rl.loss_pct / 100.0) as base_qty,
               case when rl.uom = v_line.stock_uom then 1::numeric
                    when rl.uom = v_line.recipe_uom and v_line.stock_to_recipe > 0 then 1 / v_line.stock_to_recipe end as factor
        from public.dish_comps dc
        join lateral (
          select rv.id from public.recipe_versions rv
          where rv.recipe_id = dc.recipe_id and rv.valid_from <= dc.business_date
          order by rv.valid_from desc, rv.version_no desc limit 1
        ) ver on true
        join public.recipe_lines rl on rl.version_id = ver.id and rl.item_id = v_line.item_id
        where dc.property_id = v_s.property_id and dc.status = 'approved'
          and dc.business_date > v_prev.business_date and dc.business_date <= v_s.business_date
      )
      select coalesce(sum(base_qty * factor), 0), count(*) filter (where factor is null)
      into v_theo, v_unconv from sold;

      v_actual := v_open + v_in - v_line.counted_qty;
      v_var := v_actual - v_theo;
      v_pct := case when v_theo > 0 then round(v_var / v_theo * 100, 2) end;
      v_over := case when v_theo > 0 then abs(v_pct) > v_thr else abs(v_var) > 0.5 end;

      update public.keyitem_count_lines
      set opening_qty = v_open, in_qty = v_in, actual_qty = v_actual, theoretical_qty = v_theo,
          variance_qty = v_var, variance_pct = v_pct, over_threshold = v_over,
          unconverted_lines = v_unconv, needs_recount = false
      where id = v_line.id;
      if v_over then v_over_ids := v_over_ids || v_line.item_id; end if;
    end loop;
  end if;

  if coalesce(array_length(v_over_ids, 1), 0) > 0 then
    if not v_s.recount_used then
      update public.keyitem_count_lines set needs_recount = true
      where session_id = p_session and item_id = any(v_over_ids);
      update public.keyitem_count_sessions set status = 'recount', recount_used = true where id = p_session;
      return jsonb_build_object('ok', true, 'status', 'recount', 'over_items', to_jsonb(v_over_ids));
    end if;
    update public.keyitem_count_sessions set status = 'need_reason' where id = p_session;
    return jsonb_build_object('ok', true, 'status', 'need_reason', 'over_items', to_jsonb(v_over_ids));
  end if;

  update public.keyitem_count_sessions
  set status = 'submitted', submitted_by = auth.uid(), submitted_at = now() where id = p_session;
  return jsonb_build_object('ok', true, 'status', 'submitted', 'over_items', '[]'::jsonb);
end;
$$;

create or replace function public.keyitem_count_review_list(p_property uuid, p_from date, p_to date)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_rows jsonb;
begin
  perform public.require_perm(p_property, 'keycount.review');
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', s.id, 'business_date', s.business_date, 'status', s.status, 'is_baseline', s.is_baseline,
      'warehouse_name', w.name, 'recount_used', s.recount_used,
      'lines', (select count(*) from public.keyitem_count_lines l where l.session_id = s.id),
      'over_count', (select count(*) from public.keyitem_count_lines l where l.session_id = s.id and l.over_threshold),
      'submitted_by_name', pf.full_name, 'submitted_at', s.submitted_at
    ) order by s.business_date desc, s.created_at desc), '[]'::jsonb)
  into v_rows
  from public.keyitem_count_sessions s
  join public.warehouses w on w.id = s.warehouse_id
  left join public.profiles pf on pf.id = s.submitted_by
  where s.property_id = p_property
    and s.business_date between coalesce(p_from, date '2000-01-01') and coalesce(p_to, date '2999-12-31');
  return jsonb_build_object('ok', true, 'sessions', v_rows);
end;
$$;

create or replace function public.keyitem_count_review_get(p_session uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_s record;
  v_lines jsonb;
begin
  select s.*, w.name as warehouse_name into v_s
  from public.keyitem_count_sessions s join public.warehouses w on w.id = s.warehouse_id
  where s.id = p_session;
  if not found then
    raise exception using errcode = 'P0001', message = 'ERR_KEYCOUNT_NOT_FOUND';
  end if;
  perform public.require_perm(v_s.property_id, 'keycount.review');
  select coalesce(jsonb_agg(jsonb_build_object(
      'item_id', l.item_id, 'item_code', it.code, 'item_name', it.name, 'uom', it.stock_uom, 'is_extra', l.is_extra,
      'counted_qty', l.counted_qty, 'first_counted_qty', l.first_counted_qty,
      'opening_qty', l.opening_qty, 'in_qty', l.in_qty, 'actual_qty', l.actual_qty,
      'theoretical_qty', l.theoretical_qty, 'variance_qty', l.variance_qty, 'variance_pct', l.variance_pct,
      'over_threshold', l.over_threshold, 'unconverted_lines', l.unconverted_lines,
      'reason_code', l.reason_code, 'reason_note', l.reason_note
    ) order by l.is_extra, it.name), '[]'::jsonb) into v_lines
  from public.keyitem_count_lines l join public.items it on it.id = l.item_id and it.org_id = l.org_id
  where l.session_id = p_session;
  return jsonb_build_object('ok', true,
    'session', jsonb_build_object('id', v_s.id, 'business_date', v_s.business_date, 'status', v_s.status,
      'is_baseline', v_s.is_baseline, 'recount_used', v_s.recount_used, 'warehouse_name', v_s.warehouse_name,
      'void_reason', v_s.void_reason),
    'lines', v_lines);
end;
$$;

create or replace function public.keyitem_count_void(p_session uuid, p_reason text)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_s record;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  select s.id, s.property_id, s.status into v_s from public.keyitem_count_sessions s where s.id = p_session for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ERR_KEYCOUNT_NOT_FOUND';
  end if;
  perform public.require_perm(v_s.property_id, 'keycount.review');
  if v_s.status = 'voided' then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_STATUS';
  end if;
  if v_reason is null or char_length(v_reason) < 5 or char_length(v_reason) > 300 then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;
  update public.keyitem_count_sessions
  set status = 'voided', voided_by = auth.uid(), voided_at = now(), void_reason = v_reason where id = p_session;
  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.keyitem_count_open(uuid, uuid) from public, anon;
revoke all on function public.keyitem_count_today(uuid, uuid) from public, anon;
revoke all on function public.keyitem_count_save_line(uuid, uuid, numeric) from public, anon;
revoke all on function public.keyitem_count_set_reason(uuid, uuid, text, text) from public, anon;
revoke all on function public.keyitem_count_submit(uuid) from public, anon;
revoke all on function public.keyitem_count_review_list(uuid, date, date) from public, anon;
revoke all on function public.keyitem_count_review_get(uuid) from public, anon;
revoke all on function public.keyitem_count_void(uuid, text) from public, anon;
grant execute on function public.keyitem_count_open(uuid, uuid) to authenticated;
grant execute on function public.keyitem_count_today(uuid, uuid) to authenticated;
grant execute on function public.keyitem_count_save_line(uuid, uuid, numeric) to authenticated;
grant execute on function public.keyitem_count_set_reason(uuid, uuid, text, text) to authenticated;
grant execute on function public.keyitem_count_submit(uuid) to authenticated;
grant execute on function public.keyitem_count_review_list(uuid, date, date) to authenticated;
grant execute on function public.keyitem_count_review_get(uuid) to authenticated;
grant execute on function public.keyitem_count_void(uuid, text) to authenticated;
