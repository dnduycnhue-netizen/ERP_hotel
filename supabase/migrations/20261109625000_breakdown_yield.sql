-- ============================================================================
-- Q339 — Biên bản pha lóc / sơ chế: bảo toàn khối lượng + chuẩn yield (M06g)
--   * Chuẩn yield: với mỗi nguyên liệu thô, danh sách thành phẩm và % thu được + ngưỡng dung sai.
--   * Biên bản: người lập (chef) khai khối lượng thô và các thành phẩm cân được. Tổng thành phẩm
--     không được vượt khối lượng thô (bảo toàn khối lượng); phần còn lại là hao hụt.
--   * Duyệt (SOD_YIELD: người duyệt ≠ người lập) mới ghi sổ kho: xuất thô (production_out) và
--     nhập thành phẩm (production_in) — giá vốn thô phân bổ theo khối lượng thành phẩm.
--   * Người lập KHÔNG thấy chuẩn yield (quy tắc "mù"); chênh lệch so với chuẩn chỉ tính khi xem.
--   * Cảnh báo BREAKDOWN_YIELD_LOW khi yield thực tế thấp hơn chuẩn quá dung sai.
-- ============================================================================

insert into public.permissions (code, module, name_vi, description_vi, risk_level, sort_order)
values
  ('breakdown.record', 'Bếp', 'Lập biên bản pha lóc',
   'Khai khối lượng nguyên liệu thô và thành phẩm sau pha lóc/sơ chế.', 'normal', 440),
  ('breakdown.approve', 'Bếp', 'Duyệt / đảo biên bản pha lóc',
   'Duyệt (ghi sổ kho), từ chối hoặc đảo biên bản pha lóc do người khác lập.', 'sensitive', 441),
  ('breakdown.standard.manage', 'Bếp', 'Đặt chuẩn yield pha lóc',
   'Đặt tỷ lệ thành phẩm chuẩn và dung sai cho từng nguyên liệu thô.', 'sensitive', 442),
  ('breakdown.view', 'Bếp', 'Xem pha lóc và báo cáo yield',
   'Xem biên bản pha lóc, chuẩn yield, chênh lệch so với chuẩn và báo cáo.', 'normal', 443)
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_code)
select r.id, g.code
from public.roles r
join (values
  ('chef', 'breakdown.record'), ('outlet_head', 'breakdown.record'),
  ('outlet_head', 'breakdown.approve'), ('cost_controller', 'breakdown.approve'),
  ('gm', 'breakdown.approve'), ('sm_manager', 'breakdown.approve'),
  ('cost_controller', 'breakdown.standard.manage'), ('chief_accountant', 'breakdown.standard.manage'),
  ('gm', 'breakdown.standard.manage'), ('sm_manager', 'breakdown.standard.manage'),
  ('gm', 'breakdown.view'), ('owner', 'breakdown.view'), ('cost_controller', 'breakdown.view'),
  ('internal_audit', 'breakdown.view'), ('sm_manager', 'breakdown.view'),
  ('sm_owner', 'breakdown.view'), ('chief_accountant', 'breakdown.view'),
  ('outlet_head', 'breakdown.view')
) as g(role_code, code) on g.role_code = r.code
where r.is_system
on conflict do nothing;

-- Chuẩn yield: một dòng = (nguyên liệu thô → thành phẩm, % thu được).
create table if not exists public.breakdown_standards (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  raw_item_id uuid not null references public.items(id),
  output_item_id uuid not null references public.items(id),
  yield_pct numeric(7,4) not null check (yield_pct > 0 and yield_pct <= 100),
  tolerance_pct numeric(7,4) not null default 3 check (tolerance_pct >= 0 and tolerance_pct <= 100),
  updated_by uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (raw_item_id, output_item_id),
  check (raw_item_id <> output_item_id)
);

create table if not exists public.breakdown_docs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  legal_entity_id uuid not null,
  property_id uuid not null references public.properties(id),
  warehouse_id uuid not null,
  doc_no text not null,
  business_date date not null default (now() at time zone 'Asia/Ho_Chi_Minh')::date,
  raw_item_id uuid not null references public.items(id),
  raw_qty numeric(18,4) not null check (raw_qty > 0),
  output_qty numeric(18,4) not null check (output_qty > 0),
  loss_qty numeric(18,4) not null check (loss_qty >= 0),
  note text check (note is null or char_length(note) <= 300),
  status text not null default 'submitted'
    check (status in ('submitted', 'posted', 'rejected', 'reversed')),
  created_by uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now(),
  decided_by uuid references auth.users(id),
  decided_at timestamptz,
  decision_note text,
  posted_date date,
  updated_at timestamptz not null default now(),
  foreign key (warehouse_id, property_id) references public.warehouses(id, property_id),
  unique (property_id, doc_no),
  check (output_qty + loss_qty = raw_qty)
);
create index if not exists breakdown_docs_prop_date_idx
  on public.breakdown_docs (property_id, business_date desc);

create table if not exists public.breakdown_lines (
  id uuid primary key default gen_random_uuid(),
  doc_id uuid not null references public.breakdown_docs(id) on delete cascade,
  property_id uuid not null references public.properties(id),
  item_id uuid not null references public.items(id),
  qty numeric(18,4) not null check (qty > 0),
  unit_cost numeric(18,4),
  unique (doc_id, item_id)
);

alter table public.breakdown_standards enable row level security;
alter table public.breakdown_docs enable row level security;
alter table public.breakdown_lines enable row level security;

create or replace function public._breakdown_can_see(p_property uuid)
returns boolean language sql stable security definer set search_path = public, auth, pg_temp
as $$
  select public.has_perm(p_property, 'breakdown.view')
      or public.has_perm(p_property, 'breakdown.approve')
      or public.has_perm(p_property, 'breakdown.standard.manage')
$$;
revoke all on function public._breakdown_can_see(uuid) from public, anon;
grant execute on function public._breakdown_can_see(uuid) to authenticated;

-- Chuẩn yield: chỉ người xem/duyệt/đặt chuẩn (người lập mù).
create policy breakdown_standards_select on public.breakdown_standards for select to authenticated
  using (exists (select 1 from public.properties p
      where p.org_id = breakdown_standards.org_id and p.id in (select public.my_property_ids())
        and public._breakdown_can_see(p.id)));
-- Biên bản: người xem/duyệt đọc tất cả; người lập đọc biên bản của chính mình.
create policy breakdown_docs_select on public.breakdown_docs for select to authenticated
  using (property_id in (select public.my_property_ids())
    and (public._breakdown_can_see(property_id) or created_by = auth.uid()));
create policy breakdown_lines_select on public.breakdown_lines for select to authenticated
  using (property_id in (select public.my_property_ids())
    and (public._breakdown_can_see(property_id)
      or exists (select 1 from public.breakdown_docs d where d.id = breakdown_lines.doc_id and d.created_by = auth.uid())));
revoke insert, update, delete on public.breakdown_standards from anon, authenticated;
revoke insert, update, delete on public.breakdown_docs from anon, authenticated;
revoke insert, update, delete on public.breakdown_lines from anon, authenticated;

create trigger trg_breakdown_standards_updated_at before update on public.breakdown_standards
  for each row execute function public.set_updated_at();
create trigger trg_breakdown_docs_updated_at before update on public.breakdown_docs
  for each row execute function public.set_updated_at();
create trigger trg_breakdown_standards_audit after insert or update or delete on public.breakdown_standards
  for each row execute function public.audit_trigger();
create trigger trg_breakdown_docs_audit after insert or update or delete on public.breakdown_docs
  for each row execute function public.audit_trigger();
create trigger trg_breakdown_lines_audit after insert or update or delete on public.breakdown_lines
  for each row execute function public.audit_trigger();

-- ---------------------------------------------------------------------------
-- Danh mục mặt hàng cho form (id, mã, tên, đơn vị) — không lộ chuẩn yield.
-- ---------------------------------------------------------------------------
create or replace function public.breakdown_items(p_property uuid)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
begin
  if auth.uid() is null or not (public.has_perm(p_property, 'breakdown.record')
      or public._breakdown_can_see(p_property)) then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:breakdown.record';
  end if;
  return jsonb_build_object('ok', true, 'items', coalesce((
    select jsonb_agg(jsonb_build_object('item_id', i.id, 'code', i.code, 'name', i.name,
      'uom', i.stock_uom) order by i.name)
    from public.items i
    join public.item_groups g on g.id = i.group_id and g.org_id = i.org_id
    join public.properties p on p.org_id = i.org_id
    where p.id = p_property and i.status = 'active' and g.kind in ('food', 'beverage')), '[]'::jsonb));
end;
$$;
revoke all on function public.breakdown_items(uuid) from public, anon;
grant execute on function public.breakdown_items(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Chuẩn yield: danh sách + lưu (thay toàn bộ chuẩn của một nguyên liệu thô).
-- ---------------------------------------------------------------------------
create or replace function public.breakdown_standard_list(p_property uuid)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_org uuid;
begin
  if auth.uid() is null or not public._breakdown_can_see(p_property) then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:breakdown.view';
  end if;
  select org_id into v_org from public.properties where id = p_property;
  return jsonb_build_object(
    'ok', true,
    'editable', public.has_perm(p_property, 'breakdown.standard.manage'),
    'raws', coalesce((
      select jsonb_agg(x order by x->>'raw_name')
      from (
        select jsonb_build_object(
          'raw_item_id', s.raw_item_id, 'raw_code', r.code, 'raw_name', r.name, 'uom', r.stock_uom,
          'tolerance_pct', max(s.tolerance_pct),
          'total_yield_pct', sum(s.yield_pct),
          'outputs', jsonb_agg(jsonb_build_object('output_item_id', s.output_item_id,
            'code', o.code, 'name', o.name, 'yield_pct', s.yield_pct) order by o.name)) as x
        from public.breakdown_standards s
        join public.items r on r.id = s.raw_item_id
        join public.items o on o.id = s.output_item_id
        where s.org_id = v_org
        group by s.raw_item_id, r.code, r.name, r.stock_uom) q), '[]'::jsonb));
end;
$$;
revoke all on function public.breakdown_standard_list(uuid) from public, anon;
grant execute on function public.breakdown_standard_list(uuid) to authenticated;

create or replace function public.breakdown_standard_save(
  p_property uuid, p_raw_item uuid, p_tolerance numeric, p_lines jsonb
)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_org uuid;
  v_raw public.items%rowtype;
  v_total numeric := 0;
  v_n integer := 0;
  r record;
  v_out public.items%rowtype;
begin
  perform public.require_perm(p_property, 'breakdown.standard.manage');
  select org_id into v_org from public.properties where id = p_property;
  select * into v_raw from public.items where id = p_raw_item and org_id = v_org;
  if not found then raise exception 'ERR_INVALID_VALUE'; end if;
  if p_tolerance is null or p_tolerance < 0 or p_tolerance > 100 then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  if p_lines is null or jsonb_typeof(p_lines) <> 'array' then raise exception 'ERR_INVALID_VALUE'; end if;

  -- Danh sách rỗng = bỏ chuẩn của nguyên liệu này.
  if jsonb_array_length(p_lines) = 0 then
    delete from public.breakdown_standards where org_id = v_org and raw_item_id = p_raw_item;
    return jsonb_build_object('ok', true, 'raw_item_id', p_raw_item, 'lines', 0);
  end if;

  for r in select (e->>'output_item_id')::uuid as output_item_id, (e->>'yield_pct')::numeric as yield_pct
           from jsonb_array_elements(p_lines) e loop
    if r.output_item_id is null or r.yield_pct is null or r.yield_pct <= 0 or r.yield_pct > 100
       or r.output_item_id = p_raw_item then
      raise exception 'ERR_INVALID_VALUE';
    end if;
    select * into v_out from public.items where id = r.output_item_id and org_id = v_org;
    if not found then raise exception 'ERR_INVALID_VALUE'; end if;
    if v_out.stock_uom is distinct from v_raw.stock_uom then raise exception 'ERR_BREAKDOWN_UOM'; end if;
    v_total := v_total + r.yield_pct;
    v_n := v_n + 1;
  end loop;
  if v_total > 100 then raise exception 'ERR_BREAKDOWN_YIELD_OVER_100'; end if;
  if (select count(distinct (e->>'output_item_id')) from jsonb_array_elements(p_lines) e) <> v_n then
    raise exception 'ERR_INVALID_VALUE';
  end if;

  delete from public.breakdown_standards where org_id = v_org and raw_item_id = p_raw_item;
  insert into public.breakdown_standards (org_id, raw_item_id, output_item_id, yield_pct, tolerance_pct)
  select v_org, p_raw_item, (e->>'output_item_id')::uuid, (e->>'yield_pct')::numeric, p_tolerance
  from jsonb_array_elements(p_lines) e;
  return jsonb_build_object('ok', true, 'raw_item_id', p_raw_item, 'lines', v_n, 'total_yield_pct', v_total);
end;
$$;
revoke all on function public.breakdown_standard_save(uuid, uuid, numeric, jsonb) from public, anon;
grant execute on function public.breakdown_standard_save(uuid, uuid, numeric, jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- Lập biên bản (chưa ghi sổ kho). p_lines: [{item_id, qty}]
-- ---------------------------------------------------------------------------
create or replace function public.breakdown_create(
  p_property uuid, p_warehouse uuid, p_raw_item uuid, p_raw_qty numeric, p_lines jsonb, p_note text
)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_prop public.properties%rowtype;
  v_raw public.items%rowtype;
  v_out_total numeric := 0;
  v_id uuid;
  v_no text;
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  r record;
  v_it public.items%rowtype;
  v_n integer := 0;
begin
  perform public.require_perm(p_property, 'breakdown.record');
  select * into v_prop from public.properties where id = p_property;
  if not exists (select 1 from public.warehouses w where w.id = p_warehouse and w.property_id = p_property) then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  select * into v_raw from public.items where id = p_raw_item and org_id = v_prop.org_id and status = 'active';
  if not found then raise exception 'ERR_INVALID_VALUE'; end if;
  if p_raw_qty is null or p_raw_qty <= 0 then raise exception 'ERR_INVALID_VALUE'; end if;
  if p_lines is null or jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then
    raise exception 'ERR_INVALID_VALUE';
  end if;

  for r in select (e->>'item_id')::uuid as item_id, (e->>'qty')::numeric as qty
           from jsonb_array_elements(p_lines) e loop
    if r.item_id is null or r.qty is null or r.qty <= 0 or r.item_id = p_raw_item then
      raise exception 'ERR_INVALID_VALUE';
    end if;
    select * into v_it from public.items where id = r.item_id and org_id = v_prop.org_id and status = 'active';
    if not found then raise exception 'ERR_INVALID_VALUE'; end if;
    if v_it.stock_uom is distinct from v_raw.stock_uom then raise exception 'ERR_BREAKDOWN_UOM'; end if;
    v_out_total := v_out_total + r.qty;
    v_n := v_n + 1;
  end loop;
  if (select count(distinct (e->>'item_id')) from jsonb_array_elements(p_lines) e) <> v_n then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  if v_out_total > p_raw_qty then raise exception 'ERR_BREAKDOWN_MASS_EXCEEDED'; end if;

  v_no := public.next_doc_no(v_prop.legal_entity_id, 'BKD', v_today);
  insert into public.breakdown_docs (org_id, legal_entity_id, property_id, warehouse_id, doc_no,
    business_date, raw_item_id, raw_qty, output_qty, loss_qty, note)
  values (v_prop.org_id, v_prop.legal_entity_id, p_property, p_warehouse, v_no, v_today,
    p_raw_item, p_raw_qty, v_out_total, p_raw_qty - v_out_total, nullif(btrim(p_note), ''))
  returning id into v_id;
  insert into public.breakdown_lines (doc_id, property_id, item_id, qty)
  select v_id, p_property, (e->>'item_id')::uuid, (e->>'qty')::numeric from jsonb_array_elements(p_lines) e;

  return jsonb_build_object('ok', true, 'id', v_id, 'doc_no', v_no,
    'loss_qty', p_raw_qty - v_out_total);
end;
$$;
revoke all on function public.breakdown_create(uuid, uuid, uuid, numeric, jsonb, text) from public, anon;
grant execute on function public.breakdown_create(uuid, uuid, uuid, numeric, jsonb, text) to authenticated;

-- Yield chuẩn (tổng %) và dung sai của một nguyên liệu thô; không có dòng nếu chưa có chuẩn.
create or replace function public._breakdown_std(p_org uuid, p_raw uuid)
returns table (total_pct numeric, tolerance numeric)
language sql stable security definer set search_path = public, auth, pg_temp
as $$
  select sum(yield_pct), max(tolerance_pct) from public.breakdown_standards
  where org_id = p_org and raw_item_id = p_raw having count(*) > 0
$$;
revoke all on function public._breakdown_std(uuid, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Duyệt: ghi sổ kho (xuất thô + nhập thành phẩm), SOD_YIELD, cảnh báo yield thấp.
-- ---------------------------------------------------------------------------
create or replace function public.breakdown_approve(p_property uuid, p_id uuid, p_note text default null)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_d public.breakdown_docs%rowtype;
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_move bigint;
  v_raw_cost numeric(18,2);
  v_unit numeric(18,4);
  r record;
  v_std_pct numeric;
  v_tol numeric;
  v_actual_pct numeric;
  v_alert uuid;
begin
  perform public.require_perm(p_property, 'breakdown.approve');
  select * into v_d from public.breakdown_docs where id = p_id and property_id = p_property for update;
  if not found or v_d.status <> 'submitted' then raise exception 'ERR_INVALID_STATUS'; end if;
  if v_d.created_by = auth.uid() then
    perform public._sod_check(p_property, 'SOD_YIELD');
  end if;

  v_move := public._post_move(v_d.legal_entity_id, p_property, v_d.warehouse_id, v_d.raw_item_id, null,
    'production_out', -v_d.raw_qty, null, v_today, 'breakdown', v_d.id);
  select abs(amount) into v_raw_cost from public.stock_moves where id = v_move;
  v_unit := round(v_raw_cost / v_d.output_qty, 4);

  for r in select * from public.breakdown_lines where doc_id = v_d.id order by id loop
    perform public._post_move(v_d.legal_entity_id, p_property, v_d.warehouse_id, r.item_id, null,
      'production_in', r.qty, v_unit, v_today, 'breakdown', v_d.id, r.id);
    update public.breakdown_lines set unit_cost = v_unit where id = r.id;
  end loop;

  update public.breakdown_docs set status = 'posted', decided_by = auth.uid(), decided_at = now(),
    decision_note = nullif(btrim(p_note), ''), posted_date = v_today where id = v_d.id;

  select total_pct, tolerance into v_std_pct, v_tol from public._breakdown_std(v_d.org_id, v_d.raw_item_id);
  v_actual_pct := round(v_d.output_qty / v_d.raw_qty * 100, 2);
  if v_std_pct is not null and v_actual_pct < v_std_pct - v_tol then
    v_alert := public._create_alert(p_property, 'BREAKDOWN_YIELD_LOW', 'warn',
      'Pha lóc thấp hơn chuẩn yield',
      jsonb_build_object('doc_no', v_d.doc_no, 'raw_item_id', v_d.raw_item_id,
        'actual_pct', v_actual_pct, 'std_pct', v_std_pct, 'tolerance_pct', v_tol,
        'loss_qty', v_d.loss_qty),
      'breakdown', v_d.id);
  end if;

  return jsonb_build_object('ok', true, 'id', v_d.id, 'actual_pct', v_actual_pct,
    'std_pct', v_std_pct, 'alert', v_alert is not null, 'unit_cost', v_unit);
end;
$$;
revoke all on function public.breakdown_approve(uuid, uuid, text) from public, anon;
grant execute on function public.breakdown_approve(uuid, uuid, text) to authenticated;

create or replace function public.breakdown_reject(p_property uuid, p_id uuid, p_reason text)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_d public.breakdown_docs%rowtype;
begin
  perform public.require_perm(p_property, 'breakdown.approve');
  if p_reason is null or char_length(btrim(p_reason)) < 3 then raise exception 'ERR_REASON_REQUIRED'; end if;
  select * into v_d from public.breakdown_docs where id = p_id and property_id = p_property for update;
  if not found or v_d.status <> 'submitted' then raise exception 'ERR_INVALID_STATUS'; end if;
  update public.breakdown_docs set status = 'rejected', decided_by = auth.uid(), decided_at = now(),
    decision_note = btrim(p_reason) where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id);
end;
$$;
revoke all on function public.breakdown_reject(uuid, uuid, text) from public, anon;
grant execute on function public.breakdown_reject(uuid, uuid, text) to authenticated;

-- Đảo biên bản đã ghi sổ: bút toán đảo cho mọi dòng sổ kho của chứng từ.
create or replace function public.breakdown_reverse(p_property uuid, p_id uuid, p_reason text)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_d public.breakdown_docs%rowtype;
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  m record;
begin
  perform public.require_perm(p_property, 'breakdown.approve');
  if p_reason is null or char_length(btrim(p_reason)) < 3 then raise exception 'ERR_REASON_REQUIRED'; end if;
  select * into v_d from public.breakdown_docs where id = p_id and property_id = p_property for update;
  if not found or v_d.status <> 'posted' then raise exception 'ERR_INVALID_STATUS'; end if;
  -- Đảo thành phẩm (nhập) trước, rồi đảo xuất thô.
  for m in select * from public.stock_moves
           where source_doc_type = 'breakdown' and source_doc_id = p_id and move_type <> 'reversal'
           order by (qty < 0), id loop
    perform public._post_move(m.legal_entity_id, m.property_id, m.warehouse_id, m.item_id, m.lot_id,
      'reversal', -m.qty, null, v_today, 'breakdown', p_id, m.source_line_id, null, null, null, m.id);
  end loop;
  update public.breakdown_docs set status = 'reversed', decided_by = auth.uid(), decided_at = now(),
    decision_note = btrim(p_reason) where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id);
end;
$$;
revoke all on function public.breakdown_reverse(uuid, uuid, text) from public, anon;
grant execute on function public.breakdown_reverse(uuid, uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Danh sách, chi tiết (kèm chênh lệch so với chuẩn cho người được xem), báo cáo.
-- ---------------------------------------------------------------------------
create or replace function public.breakdown_list(p_property uuid, p_from date, p_to date, p_status text default null)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_see boolean;
begin
  if auth.uid() is null then raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:breakdown.record'; end if;
  v_see := public._breakdown_can_see(p_property);
  if not v_see and not public.has_perm(p_property, 'breakdown.record') then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:breakdown.record';
  end if;
  return jsonb_build_object('ok', true, 'can_see_all', v_see,
    'can_approve', public.has_perm(p_property, 'breakdown.approve'),
    'can_record', public.has_perm(p_property, 'breakdown.record'),
    'docs', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', d.id, 'doc_no', d.doc_no, 'business_date', d.business_date, 'status', d.status,
        'raw_item_id', d.raw_item_id, 'raw_name', i.name, 'uom', i.stock_uom,
        'raw_qty', d.raw_qty, 'output_qty', d.output_qty, 'loss_qty', d.loss_qty,
        'loss_pct', round(d.loss_qty / d.raw_qty * 100, 2),
        'warehouse_name', w.name, 'created_by_name', pr.full_name) order by d.created_at desc)
      from public.breakdown_docs d
      join public.items i on i.id = d.raw_item_id
      join public.warehouses w on w.id = d.warehouse_id
      left join public.profiles pr on pr.id = d.created_by
      where d.property_id = p_property and d.business_date between p_from and p_to
        and (p_status is null or d.status = p_status)
        and (v_see or d.created_by = auth.uid())), '[]'::jsonb));
end;
$$;
revoke all on function public.breakdown_list(uuid, date, date, text) from public, anon;
grant execute on function public.breakdown_list(uuid, date, date, text) to authenticated;

create or replace function public.breakdown_get(p_property uuid, p_id uuid)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_d public.breakdown_docs%rowtype;
  v_see boolean;
  v_std numeric;
  v_tol numeric;
begin
  if auth.uid() is null then raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:breakdown.record'; end if;
  v_see := public._breakdown_can_see(p_property);
  select * into v_d from public.breakdown_docs where id = p_id and property_id = p_property;
  if not found or not (v_see or v_d.created_by = auth.uid()) then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:breakdown.view';
  end if;
  if v_see then
    select total_pct, tolerance into v_std, v_tol from public._breakdown_std(v_d.org_id, v_d.raw_item_id);
  end if;
  return jsonb_build_object(
    'ok', true, 'can_approve', public.has_perm(p_property, 'breakdown.approve'),
    'can_see_std', v_see,
    'doc', jsonb_build_object('id', v_d.id, 'doc_no', v_d.doc_no, 'business_date', v_d.business_date,
      'status', v_d.status, 'raw_item_id', v_d.raw_item_id,
      'raw_name', (select name from public.items where id = v_d.raw_item_id),
      'uom', (select stock_uom from public.items where id = v_d.raw_item_id),
      'raw_qty', v_d.raw_qty, 'output_qty', v_d.output_qty, 'loss_qty', v_d.loss_qty,
      'actual_pct', round(v_d.output_qty / v_d.raw_qty * 100, 2),
      'std_pct', v_std, 'tolerance_pct', v_tol,
      'note', v_d.note, 'decision_note', v_d.decision_note, 'created_by', v_d.created_by,
      'created_by_name', (select full_name from public.profiles where id = v_d.created_by),
      'warehouse_name', (select name from public.warehouses where id = v_d.warehouse_id)),
    'lines', coalesce((
      select jsonb_agg(jsonb_build_object('item_id', l.item_id, 'name', i.name, 'qty', l.qty,
        'unit_cost', case when v_see then l.unit_cost end,
        'pct', round(l.qty / v_d.raw_qty * 100, 2),
        'std_pct', case when v_see then s.yield_pct end,
        'expected_qty', case when v_see and s.yield_pct is not null
          then round(v_d.raw_qty * s.yield_pct / 100, 4) end,
        'variance_qty', case when v_see and s.yield_pct is not null
          then round(l.qty - v_d.raw_qty * s.yield_pct / 100, 4) end) order by i.name)
      from public.breakdown_lines l
      join public.items i on i.id = l.item_id
      left join public.breakdown_standards s on s.org_id = v_d.org_id
        and s.raw_item_id = v_d.raw_item_id and s.output_item_id = l.item_id
      where l.doc_id = v_d.id), '[]'::jsonb));
end;
$$;
revoke all on function public.breakdown_get(uuid, uuid) from public, anon;
grant execute on function public.breakdown_get(uuid, uuid) to authenticated;

-- Báo cáo yield theo nguyên liệu thô (biên bản đã ghi sổ).
-- Giá trị hao hụt = hao hụt × giá vốn thô (= đơn giá thành phẩm × thành phẩm ÷ thô).
create or replace function public.breakdown_report(p_property uuid, p_from date, p_to date)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_org uuid;
begin
  if auth.uid() is null or not public._breakdown_can_see(p_property) then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:breakdown.view';
  end if;
  select org_id into v_org from public.properties where id = p_property;
  return jsonb_build_object('ok', true, 'rows', coalesce((
    select jsonb_agg(x order by (x->>'gap_pct')::numeric nulls last)
    from (
      select jsonb_build_object(
        'raw_item_id', g.raw_item_id, 'raw_name', i.name, 'uom', i.stock_uom,
        'docs', g.docs, 'raw_qty', g.raw_qty, 'output_qty', g.output_qty, 'loss_qty', g.loss_qty,
        'actual_pct', round(g.output_qty / g.raw_qty * 100, 2),
        'std_pct', s.total_pct,
        'gap_pct', round(g.output_qty / g.raw_qty * 100 - s.total_pct, 2),
        'loss_value', round(g.loss_value, 2)) as x
      from (
        select d.raw_item_id, count(*) as docs, sum(d.raw_qty) as raw_qty,
          sum(d.output_qty) as output_qty, sum(d.loss_qty) as loss_qty,
          sum(d.loss_qty * coalesce((select max(l.unit_cost) from public.breakdown_lines l
            where l.doc_id = d.id), 0) * d.output_qty / d.raw_qty) as loss_value
        from public.breakdown_docs d
        where d.property_id = p_property and d.status = 'posted'
          and d.business_date between p_from and p_to
        group by d.raw_item_id) g
      join public.items i on i.id = g.raw_item_id
      left join lateral public._breakdown_std(v_org, g.raw_item_id) s on true) q), '[]'::jsonb));
end;
$$;
revoke all on function public.breakdown_report(uuid, date, date) from public, anon;
grant execute on function public.breakdown_report(uuid, date, date) to authenticated;
