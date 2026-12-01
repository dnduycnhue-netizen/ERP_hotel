-- ============================================================================
-- Q322 — 20261109610000_linen_laundry  (docs/modules/M07c-linen-laundry.md)
--   Do vai / giat la: gui giat -> nhan lai DEM MU -> so sanh thieu/hong.
--   * SoD SOD_LINEN_RECEIVE: nguoi nhan lai != nguoi gui.
--   * Nhan lai mu: vai tro chi co linen.receive KHONG thay so luong da gui (cho den khi nhan xong).
--   * Canh bao LINEN_LOSS khi ty le thieu >= 3% (vang) / >= 10% (do).
--   * Quyen: linen.send/receive/manage/view + alert.receive.linen_loss.
--   * Bang: linen_batches, linen_batch_lines (chi SELECT cho nguoi duoc xem so luong).
-- ============================================================================

insert into public.permissions (code, module, name_vi, description_vi, risk_level, sort_order)
values
  ('linen.send', 'Buồng phòng', 'Gửi đồ vải đi giặt',
   'Lập phiếu gửi đồ vải đi giặt, xem số lượng đã gửi và báo cáo hao hụt.', 'normal', 421),
  ('linen.receive', 'Buồng phòng', 'Nhận đồ vải từ giặt (đếm mù)',
   'Đếm đồ vải giặt xong trả về mà không thấy số lượng đã gửi.', 'normal', 422),
  ('linen.manage', 'Buồng phòng', 'Quản lý đồ vải giặt',
   'Hủy phiếu gửi giặt, xem số lượng và báo cáo hao hụt.', 'sensitive', 423),
  ('linen.view', 'Buồng phòng', 'Xem đồ vải giặt',
   'Chỉ xem phiếu gửi giặt và báo cáo hao hụt.', 'normal', 424),
  ('alert.receive.linen_loss', 'Cảnh báo', 'Nhận cảnh báo thất thoát đồ vải',
   'Nhận cảnh báo khi đồ vải giặt về thiếu quá ngưỡng.', 'normal', 1596)
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_code)
select r.id, g.code
from public.roles r
join (values
  ('hk_supervisor', 'linen.send'), ('sm_housekeeping', 'linen.send'),
  ('hk_supervisor', 'linen.receive'), ('sm_housekeeping', 'linen.receive'),
  ('gm', 'linen.manage'), ('sm_manager', 'linen.manage'),
  ('owner', 'linen.view'), ('cost_controller', 'linen.view'),
  ('internal_audit', 'linen.view'), ('sm_owner', 'linen.view'),
  ('gm', 'alert.receive.linen_loss'), ('sm_manager', 'alert.receive.linen_loss'),
  ('owner', 'alert.receive.linen_loss'), ('hk_supervisor', 'alert.receive.linen_loss')
) as g(role_code, code) on g.role_code = r.code
where r.is_system
on conflict do nothing;

create table if not exists public.linen_batches (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  legal_entity_id uuid not null references public.legal_entities(id),
  property_id uuid not null references public.properties(id),
  doc_no text not null,
  business_date date not null default (now() at time zone 'Asia/Ho_Chi_Minh')::date,
  laundry_name text not null check (char_length(btrim(laundry_name)) between 2 and 80),
  note text check (note is null or char_length(note) <= 300),
  status text not null default 'sent' check (status in ('sent', 'received', 'cancelled')),
  sent_by uuid references auth.users(id) default auth.uid(),
  sent_at timestamptz not null default now(),
  received_by uuid references auth.users(id),
  received_at timestamptz,
  loss_pct numeric(7,2),
  cancel_reason text,
  cancelled_by uuid references auth.users(id),
  cancelled_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (legal_entity_id, doc_no)
);
create index if not exists linen_batches_prop_idx on public.linen_batches (property_id, status, sent_at desc);

create table if not exists public.linen_batch_lines (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.linen_batches(id) on delete cascade,
  property_id uuid not null references public.properties(id),
  item_id uuid not null references public.items(id),
  qty_sent numeric(18,4) not null check (qty_sent > 0),
  qty_good numeric(18,4) check (qty_good >= 0),
  qty_damaged numeric(18,4) check (qty_damaged >= 0),
  qty_missing numeric(18,4) check (qty_missing >= 0),
  unique (batch_id, item_id)
);
create index if not exists linen_batch_lines_item_idx on public.linen_batch_lines (item_id);

alter table public.linen_batches enable row level security;
alter table public.linen_batch_lines enable row level security;

-- Quyen xem so luong DA GUI (khong gom nguoi chi co linen.receive).
create or replace function public._linen_can_see_qty(p_property uuid)
returns boolean language sql stable security definer set search_path = public, auth, pg_temp
as $$
  select public.has_perm(p_property, 'linen.send') or public.has_perm(p_property, 'linen.manage')
      or public.has_perm(p_property, 'linen.view')
$$;
create or replace function public._linen_can_see(p_property uuid)
returns boolean language sql stable security definer set search_path = public, auth, pg_temp
as $$
  select public._linen_can_see_qty(p_property) or public.has_perm(p_property, 'linen.receive')
$$;
revoke all on function public._linen_can_see_qty(uuid) from public, anon, authenticated;
revoke all on function public._linen_can_see(uuid) from public, anon, authenticated;

drop policy if exists linen_batches_select on public.linen_batches;
create policy linen_batches_select on public.linen_batches for select to authenticated
  using (property_id in (select public.my_property_ids()) and (public.has_perm(property_id, 'linen.send') or public.has_perm(property_id, 'linen.manage')
         or public.has_perm(property_id, 'linen.view') or public.has_perm(property_id, 'linen.receive')));
-- Dong chi tiet co so luong gui => chi cho nguoi duoc xem so luong (nguoi nhan mu doc qua RPC).
drop policy if exists linen_batch_lines_select on public.linen_batch_lines;
create policy linen_batch_lines_select on public.linen_batch_lines for select to authenticated
  using (property_id in (select public.my_property_ids()) and (public.has_perm(property_id, 'linen.send') or public.has_perm(property_id, 'linen.manage')
         or public.has_perm(property_id, 'linen.view')));
revoke insert, update, delete on public.linen_batches from anon, authenticated;
revoke insert, update, delete on public.linen_batch_lines from anon, authenticated;

drop trigger if exists trg_linen_batches_updated_at on public.linen_batches;
create trigger trg_linen_batches_updated_at before update on public.linen_batches
  for each row execute function public.set_updated_at();
drop trigger if exists trg_linen_batches_audit on public.linen_batches;
create trigger trg_linen_batches_audit after insert or update or delete on public.linen_batches
  for each row execute function public.audit_trigger();
drop trigger if exists trg_linen_batch_lines_audit on public.linen_batch_lines;
create trigger trg_linen_batch_lines_audit after insert or update or delete on public.linen_batch_lines
  for each row execute function public.audit_trigger();

-- Danh sach do vai de chon (nhom kind = linen, dang hoat dong).
create or replace function public.linen_form_options(p_property uuid)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_org uuid;
  v_items jsonb;
begin
  perform public.require_perm(p_property, 'linen.send');
  select org_id into v_org from public.properties where id = p_property;
  select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'code', i.code, 'name', i.name, 'uom', i.stock_uom)
           order by i.name), '[]'::jsonb) into v_items
  from public.items i join public.item_groups g on g.id = i.group_id and g.org_id = i.org_id
  where i.org_id = v_org and g.kind = 'linen' and i.status = 'active';
  return jsonb_build_object('ok', true, 'items', v_items);
end;
$$;

-- Gui giat: p_lines = [{"item_id": uuid, "qty": number}, ...]
create or replace function public.linen_send(
  p_property uuid, p_laundry text, p_note text, p_lines jsonb
)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_prop record;
  v_laundry text := btrim(coalesce(p_laundry, ''));
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  v_doc text;
  v_id uuid;
  v_n int;
  v_distinct int;
  v_ok int;
begin
  perform public.require_perm(p_property, 'linen.send');
  select pr.org_id, pr.legal_entity_id into v_prop from public.properties pr where pr.id = p_property;
  if v_prop.org_id is null or char_length(v_laundry) < 2 or char_length(v_laundry) > 80
     or (v_note is not null and char_length(v_note) > 300)
     or p_lines is null or jsonb_typeof(p_lines) <> 'array'
     or jsonb_array_length(p_lines) not between 1 and 50 then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;
  select count(*), count(distinct e->>'item_id'),
         count(*) filter (where (e->>'item_id') ~ '^[0-9a-f-]{36}$'
                           and (e->>'qty') ~ '^[0-9]{1,9}(\.[0-9]{1,4})?$' and (e->>'qty')::numeric > 0)
    into v_n, v_distinct, v_ok
  from jsonb_array_elements(p_lines) e;
  if v_n <> v_distinct or v_n <> v_ok then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_lines) e
    where not exists (
      select 1 from public.items i join public.item_groups g on g.id = i.group_id and g.org_id = i.org_id
      where i.id = (e->>'item_id')::uuid and i.org_id = v_prop.org_id and g.kind = 'linen' and i.status = 'active')
  ) then
    raise exception using errcode = 'P0001', message = 'ERR_ITEM_NOT_FOUND';
  end if;

  v_doc := public.next_doc_no(v_prop.legal_entity_id, 'LND');
  insert into public.linen_batches (org_id, legal_entity_id, property_id, doc_no, laundry_name, note)
  values (v_prop.org_id, v_prop.legal_entity_id, p_property, v_doc, v_laundry, v_note)
  returning id into v_id;
  insert into public.linen_batch_lines (batch_id, property_id, item_id, qty_sent)
  select v_id, p_property, (e->>'item_id')::uuid, (e->>'qty')::numeric from jsonb_array_elements(p_lines) e;
  return jsonb_build_object('ok', true, 'id', v_id, 'doc_no', v_doc);
end;
$$;

-- Nhan lai (dem mu): p_lines = [{"item_id": uuid, "good": n, "damaged": n}, ...] phu du moi dong cua phieu.
create or replace function public.linen_receive(p_batch uuid, p_lines jsonb)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_b record;
  v_n int;
  v_distinct int;
  v_ok int;
  v_total_sent numeric;
  v_total_missing numeric;
  v_total_damaged numeric;
  v_pct numeric;
begin
  select b.id, b.property_id, b.status, b.sent_by, b.doc_no into v_b
  from public.linen_batches b where b.id = p_batch for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ERR_LINEN_NOT_FOUND';
  end if;
  perform public.require_perm(v_b.property_id, 'linen.receive');
  if v_b.status <> 'sent' then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_STATUS';
  end if;
  if p_lines is null or jsonb_typeof(p_lines) <> 'array' then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;
  select count(*), count(distinct e->>'item_id'),
         count(*) filter (where (e->>'item_id') ~ '^[0-9a-f-]{36}$'
                           and (e->>'good') ~ '^[0-9]{1,9}(\.[0-9]{1,4})?$'
                           and (e->>'damaged') ~ '^[0-9]{1,9}(\.[0-9]{1,4})?$')
    into v_n, v_distinct, v_ok
  from jsonb_array_elements(p_lines) e;
  if v_n <> v_distinct or v_n <> v_ok
     or v_n <> (select count(*) from public.linen_batch_lines l where l.batch_id = p_batch)
     or exists (
       select 1 from jsonb_array_elements(p_lines) e
       where not exists (select 1 from public.linen_batch_lines l
                         where l.batch_id = p_batch and l.item_id = (e->>'item_id')::uuid)) then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;
  if v_b.sent_by = auth.uid() then
    perform public._sod_check(v_b.property_id, 'SOD_LINEN_RECEIVE');
  end if;
  if exists (
    select 1 from public.linen_batch_lines l
    join jsonb_array_elements(p_lines) e on (e->>'item_id')::uuid = l.item_id
    where l.batch_id = p_batch and (e->>'good')::numeric + (e->>'damaged')::numeric > l.qty_sent
  ) then
    raise exception using errcode = 'P0001', message = 'ERR_LINEN_OVER';
  end if;

  update public.linen_batch_lines l
  set qty_good = (e->>'good')::numeric,
      qty_damaged = (e->>'damaged')::numeric,
      qty_missing = l.qty_sent - (e->>'good')::numeric - (e->>'damaged')::numeric
  from jsonb_array_elements(p_lines) e
  where l.batch_id = p_batch and l.item_id = (e->>'item_id')::uuid;

  select sum(qty_sent), sum(qty_missing), sum(qty_damaged)
    into v_total_sent, v_total_missing, v_total_damaged
  from public.linen_batch_lines where batch_id = p_batch;
  v_pct := round(v_total_missing / v_total_sent * 100, 2);
  update public.linen_batches
  set status = 'received', received_by = auth.uid(), received_at = now(), loss_pct = v_pct
  where id = p_batch;

  if v_pct >= 3 then
    perform public._create_alert(
      v_b.property_id, 'LINEN_LOSS', case when v_pct >= 10 then 'red' else 'warn' end,
      'Đồ vải giặt về thiếu ' || v_pct::text || '%: ' || v_b.doc_no,
      jsonb_build_object('doc_no', v_b.doc_no, 'loss_pct', v_pct), 'linen_batch', p_batch);
  end if;
  return jsonb_build_object('ok', true, 'id', p_batch, 'has_variance', v_total_missing > 0 or v_total_damaged > 0);
end;
$$;

create or replace function public.linen_cancel(p_batch uuid, p_reason text)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_b record;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  select b.id, b.property_id, b.status, b.sent_by into v_b
  from public.linen_batches b where b.id = p_batch for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ERR_LINEN_NOT_FOUND';
  end if;
  if not (public.has_perm(v_b.property_id, 'linen.manage')
          or (public.has_perm(v_b.property_id, 'linen.send') and v_b.sent_by = auth.uid())) then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:linen.manage';
  end if;
  if v_b.status <> 'sent' then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_STATUS';
  end if;
  if v_reason is null or char_length(v_reason) < 5 or char_length(v_reason) > 300 then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;
  update public.linen_batches
  set status = 'cancelled', cancel_reason = v_reason, cancelled_by = auth.uid(), cancelled_at = now()
  where id = p_batch;
  return jsonb_build_object('ok', true);
end;
$$;

-- Danh sach phieu. Nguoi chi co linen.receive khong thay tong so luong gui.
create or replace function public.linen_list(p_property uuid, p_status text default null, p_limit integer default 100)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_rows jsonb;
  v_qty boolean;
begin
  if auth.uid() is null or not public._linen_can_see(p_property) then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:linen.receive';
  end if;
  if p_status is not null and p_status not in ('sent', 'received', 'cancelled') then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;
  v_qty := public._linen_can_see_qty(p_property);
  select coalesce(jsonb_agg(x order by x.sent_at desc), '[]'::jsonb) into v_rows from (
    select b.id, b.doc_no, b.business_date, b.laundry_name, b.status, b.sent_at, b.received_at,
           sp.full_name as sent_by_name, rp.full_name as received_by_name,
           (select count(*) from public.linen_batch_lines l where l.batch_id = b.id) as line_count,
           case when v_qty or b.status = 'received' then (select sum(l.qty_sent) from public.linen_batch_lines l where l.batch_id = b.id) end as total_sent,
           case when b.status = 'received' then (select sum(l.qty_missing) from public.linen_batch_lines l where l.batch_id = b.id) end as total_missing,
           case when b.status = 'received' then (select sum(l.qty_damaged) from public.linen_batch_lines l where l.batch_id = b.id) end as total_damaged,
           b.loss_pct,
           b.sent_by is not distinct from auth.uid() as mine_sent
    from public.linen_batches b
    left join public.profiles sp on sp.id = b.sent_by
    left join public.profiles rp on rp.id = b.received_by
    where b.property_id = p_property and (p_status is null or b.status = p_status)
    order by b.sent_at desc
    limit greatest(1, least(coalesce(p_limit, 100), 500))
  ) x;
  return jsonb_build_object('ok', true, 'batches', v_rows);
end;
$$;

-- Chi tiet phieu. So luong gui bi che khi: chi co linen.receive va phieu chua nhan xong.
create or replace function public.linen_get(p_batch uuid)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_b record;
  v_show boolean;
  v_lines jsonb;
begin
  select b.*, sp.full_name as sent_name, rp.full_name as received_name into v_b
  from public.linen_batches b
  left join public.profiles sp on sp.id = b.sent_by
  left join public.profiles rp on rp.id = b.received_by
  where b.id = p_batch;
  if not found or auth.uid() is null or not public._linen_can_see(v_b.property_id) then
    raise exception using errcode = 'P0001', message = 'ERR_LINEN_NOT_FOUND';
  end if;
  v_show := public._linen_can_see_qty(v_b.property_id) or v_b.status = 'received';
  select coalesce(jsonb_agg(jsonb_build_object(
      'item_id', l.item_id, 'code', i.code, 'name', i.name, 'uom', i.stock_uom,
      'qty_sent', case when v_show then l.qty_sent end,
      'qty_good', l.qty_good, 'qty_damaged', l.qty_damaged, 'qty_missing', l.qty_missing
    ) order by i.name), '[]'::jsonb) into v_lines
  from public.linen_batch_lines l join public.items i on i.id = l.item_id
  where l.batch_id = p_batch;
  return jsonb_build_object('ok', true, 'batch', jsonb_build_object(
    'id', v_b.id, 'property_id', v_b.property_id, 'doc_no', v_b.doc_no, 'business_date', v_b.business_date,
    'laundry_name', v_b.laundry_name, 'note', v_b.note, 'status', v_b.status,
    'sent_at', v_b.sent_at, 'sent_by_name', v_b.sent_name, 'received_at', v_b.received_at,
    'received_by_name', v_b.received_name, 'loss_pct', v_b.loss_pct, 'cancel_reason', v_b.cancel_reason,
    'mine_sent', v_b.sent_by is not distinct from auth.uid()), 'lines', v_lines);
end;
$$;

-- Bao cao hao hut theo mat hang trong khoang ngay (chi phieu da nhan).
create or replace function public.linen_summary(p_property uuid, p_from date default null, p_to date default null)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_from date := coalesce(p_from, v_today - 29);
  v_to date := coalesce(p_to, v_today);
  v_rows jsonb;
begin
  if auth.uid() is null or not public._linen_can_see_qty(p_property) then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:linen.view';
  end if;
  if v_from > v_to or v_to - v_from > 366 then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
      'item_id', s.item_id, 'code', s.code, 'name', s.name, 'uom', s.uom,
      'sent', s.sent, 'good', s.good, 'damaged', s.damaged, 'missing', s.missing,
      'loss_pct', case when s.sent > 0 then round(s.missing / s.sent * 100, 2) end
    ) order by s.missing desc, s.name), '[]'::jsonb) into v_rows
  from (
    select l.item_id, i.code, i.name, i.stock_uom as uom, sum(l.qty_sent) as sent, sum(l.qty_good) as good,
           sum(l.qty_damaged) as damaged, sum(l.qty_missing) as missing
    from public.linen_batch_lines l
    join public.linen_batches b on b.id = l.batch_id
    join public.items i on i.id = l.item_id
    where b.property_id = p_property and b.status = 'received' and b.business_date between v_from and v_to
    group by l.item_id, i.code, i.name, i.stock_uom
  ) s;
  return jsonb_build_object('ok', true, 'from', v_from, 'to', v_to, 'items', v_rows);
end;
$$;

revoke all on function public.linen_form_options(uuid) from public, anon;
revoke all on function public.linen_send(uuid, text, text, jsonb) from public, anon;
revoke all on function public.linen_receive(uuid, jsonb) from public, anon;
revoke all on function public.linen_cancel(uuid, text) from public, anon;
revoke all on function public.linen_list(uuid, text, integer) from public, anon;
revoke all on function public.linen_get(uuid) from public, anon;
revoke all on function public.linen_summary(uuid, date, date) from public, anon;
grant execute on function public.linen_form_options(uuid) to authenticated;
grant execute on function public.linen_send(uuid, text, text, jsonb) to authenticated;
grant execute on function public.linen_receive(uuid, jsonb) to authenticated;
grant execute on function public.linen_cancel(uuid, text) to authenticated;
grant execute on function public.linen_list(uuid, text, integer) to authenticated;
grant execute on function public.linen_get(uuid) to authenticated;
grant execute on function public.linen_summary(uuid, date, date) to authenticated;
