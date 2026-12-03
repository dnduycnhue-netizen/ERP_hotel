-- ============================================================================
-- Q341 — Sản xuất lô bán thành phẩm + định mức lô (M06h)
--   * Bếp nấu một lô (nước dùng, sốt, nhân...): nhiều nguyên liệu vào, một bán thành phẩm ra.
--   * Định mức lô: số lượng mỗi nguyên liệu cho 1 đơn vị thành phẩm + dung sai (%).
--   * Người lập khai nguyên liệu đã dùng và số lượng thành phẩm thu được; người KHÁC duyệt
--     (SOD_PRODUCTION) mới ghi sổ kho: xuất nguyên liệu (production_out), nhập thành phẩm
--     (production_in) với giá vốn = tổng giá trị nguyên liệu ÷ số lượng thành phẩm.
--   * Người lập KHÔNG thấy định mức (quy tắc "mù"); chênh lệch chỉ tính khi xem.
--   * Cảnh báo PRODUCTION_OVERUSE khi giá trị nguyên liệu thực dùng vượt định mức quá dung sai.
-- ============================================================================

insert into public.permissions (code, module, name_vi, description_vi, risk_level, sort_order)
values
  ('production.record', 'Bếp', 'Lập phiếu sản xuất lô',
   'Khai nguyên liệu đã dùng và số lượng bán thành phẩm thu được.', 'normal', 450),
  ('production.approve', 'Bếp', 'Duyệt / đảo phiếu sản xuất lô',
   'Duyệt (ghi sổ kho), từ chối hoặc đảo phiếu sản xuất lô do người khác lập.', 'sensitive', 451),
  ('production.standard.manage', 'Bếp', 'Đặt định mức sản xuất lô',
   'Đặt định mức nguyên liệu cho từng bán thành phẩm và dung sai.', 'sensitive', 452),
  ('production.view', 'Bếp', 'Xem sản xuất lô và báo cáo',
   'Xem phiếu sản xuất lô, định mức, chênh lệch so với định mức và báo cáo.', 'normal', 453)
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_code)
select r.id, g.code
from public.roles r
join (values
  ('chef', 'production.record'), ('outlet_head', 'production.record'),
  ('outlet_head', 'production.approve'), ('cost_controller', 'production.approve'),
  ('gm', 'production.approve'), ('sm_manager', 'production.approve'),
  ('cost_controller', 'production.standard.manage'), ('chief_accountant', 'production.standard.manage'),
  ('gm', 'production.standard.manage'), ('sm_manager', 'production.standard.manage'),
  ('gm', 'production.view'), ('owner', 'production.view'), ('cost_controller', 'production.view'),
  ('internal_audit', 'production.view'), ('sm_manager', 'production.view'),
  ('sm_owner', 'production.view'), ('chief_accountant', 'production.view'),
  ('outlet_head', 'production.view')
) as g(role_code, code) on g.role_code = r.code
where r.is_system
on conflict do nothing;

-- Định mức: một dòng = (thành phẩm ← nguyên liệu, số lượng nguyên liệu cho 1 đơn vị thành phẩm).
create table if not exists public.production_standards (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  output_item_id uuid not null references public.items(id),
  input_item_id uuid not null references public.items(id),
  qty_per_unit numeric(18,4) not null check (qty_per_unit > 0),
  tolerance_pct numeric(7,4) not null default 5 check (tolerance_pct >= 0 and tolerance_pct <= 100),
  updated_by uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (output_item_id, input_item_id),
  check (output_item_id <> input_item_id)
);

create table if not exists public.production_docs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  legal_entity_id uuid not null,
  property_id uuid not null references public.properties(id),
  warehouse_id uuid not null,
  doc_no text not null,
  business_date date not null default (now() at time zone 'Asia/Ho_Chi_Minh')::date,
  output_item_id uuid not null references public.items(id),
  output_qty numeric(18,4) not null check (output_qty > 0),
  input_value numeric(18,2),
  output_unit_cost numeric(18,4),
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
  unique (property_id, doc_no)
);
create index if not exists production_docs_prop_date_idx
  on public.production_docs (property_id, business_date desc);

create table if not exists public.production_lines (
  id uuid primary key default gen_random_uuid(),
  doc_id uuid not null references public.production_docs(id) on delete cascade,
  property_id uuid not null references public.properties(id),
  item_id uuid not null references public.items(id),
  qty numeric(18,4) not null check (qty > 0),
  unit_cost numeric(18,4),
  unique (doc_id, item_id)
);

alter table public.production_standards enable row level security;
alter table public.production_docs enable row level security;
alter table public.production_lines enable row level security;

create or replace function public._production_can_see(p_property uuid)
returns boolean language sql stable security definer set search_path = public, auth, pg_temp
as $$
  select public.has_perm(p_property, 'production.view')
      or public.has_perm(p_property, 'production.approve')
      or public.has_perm(p_property, 'production.standard.manage')
$$;
revoke all on function public._production_can_see(uuid) from public, anon;
grant execute on function public._production_can_see(uuid) to authenticated;

create policy production_standards_select on public.production_standards for select to authenticated
  using (exists (select 1 from public.properties p
      where p.org_id = production_standards.org_id and p.id in (select public.my_property_ids())
        and public._production_can_see(p.id)));
create policy production_docs_select on public.production_docs for select to authenticated
  using (property_id in (select public.my_property_ids())
    and (public._production_can_see(property_id) or created_by = auth.uid()));
create policy production_lines_select on public.production_lines for select to authenticated
  using (property_id in (select public.my_property_ids())
    and (public._production_can_see(property_id)
      or exists (select 1 from public.production_docs d where d.id = production_lines.doc_id and d.created_by = auth.uid())));
revoke insert, update, delete on public.production_standards from anon, authenticated;
revoke insert, update, delete on public.production_docs from anon, authenticated;
revoke insert, update, delete on public.production_lines from anon, authenticated;

create trigger trg_production_standards_updated_at before update on public.production_standards
  for each row execute function public.set_updated_at();
create trigger trg_production_docs_updated_at before update on public.production_docs
  for each row execute function public.set_updated_at();
create trigger trg_production_standards_audit after insert or update or delete on public.production_standards
  for each row execute function public.audit_trigger();
create trigger trg_production_docs_audit after insert or update or delete on public.production_docs
  for each row execute function public.audit_trigger();
create trigger trg_production_lines_audit after insert or update or delete on public.production_lines
  for each row execute function public.audit_trigger();

-- Danh mục mặt hàng cho form (không lộ định mức).
create or replace function public.production_items(p_property uuid)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
begin
  if auth.uid() is null or not (public.has_perm(p_property, 'production.record')
      or public._production_can_see(p_property)) then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:production.record';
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
revoke all on function public.production_items(uuid) from public, anon;
grant execute on function public.production_items(uuid) to authenticated;

-- Định mức: danh sách + lưu (thay toàn bộ định mức của một thành phẩm; rỗng = xóa).
create or replace function public.production_standard_list(p_property uuid)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_org uuid;
begin
  if auth.uid() is null or not public._production_can_see(p_property) then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:production.view';
  end if;
  select org_id into v_org from public.properties where id = p_property;
  return jsonb_build_object(
    'ok', true,
    'editable', public.has_perm(p_property, 'production.standard.manage'),
    'outputs', coalesce((
      select jsonb_agg(x order by x->>'output_name')
      from (
        select jsonb_build_object(
          'output_item_id', s.output_item_id, 'output_code', o.code, 'output_name', o.name,
          'uom', o.stock_uom, 'tolerance_pct', max(s.tolerance_pct),
          'inputs', jsonb_agg(jsonb_build_object('input_item_id', s.input_item_id,
            'code', i.code, 'name', i.name, 'uom', i.stock_uom, 'qty_per_unit', s.qty_per_unit)
            order by i.name)) as x
        from public.production_standards s
        join public.items o on o.id = s.output_item_id
        join public.items i on i.id = s.input_item_id
        where s.org_id = v_org
        group by s.output_item_id, o.code, o.name, o.stock_uom) q), '[]'::jsonb));
end;
$$;
revoke all on function public.production_standard_list(uuid) from public, anon;
grant execute on function public.production_standard_list(uuid) to authenticated;

create or replace function public.production_standard_save(
  p_property uuid, p_output_item uuid, p_tolerance numeric, p_lines jsonb
)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_org uuid;
  v_n integer := 0;
  r record;
begin
  perform public.require_perm(p_property, 'production.standard.manage');
  select org_id into v_org from public.properties where id = p_property;
  if not exists (select 1 from public.items where id = p_output_item and org_id = v_org) then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  if p_tolerance is null or p_tolerance < 0 or p_tolerance > 100 then raise exception 'ERR_INVALID_VALUE'; end if;
  if p_lines is null or jsonb_typeof(p_lines) <> 'array' then raise exception 'ERR_INVALID_VALUE'; end if;
  if jsonb_array_length(p_lines) = 0 then
    delete from public.production_standards where org_id = v_org and output_item_id = p_output_item;
    return jsonb_build_object('ok', true, 'output_item_id', p_output_item, 'lines', 0);
  end if;
  for r in select (e->>'input_item_id')::uuid as input_item_id, (e->>'qty_per_unit')::numeric as q
           from jsonb_array_elements(p_lines) e loop
    if r.input_item_id is null or r.q is null or r.q <= 0 or r.input_item_id = p_output_item
       or not exists (select 1 from public.items where id = r.input_item_id and org_id = v_org) then
      raise exception 'ERR_INVALID_VALUE';
    end if;
    v_n := v_n + 1;
  end loop;
  if (select count(distinct (e->>'input_item_id')) from jsonb_array_elements(p_lines) e) <> v_n then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  delete from public.production_standards where org_id = v_org and output_item_id = p_output_item;
  insert into public.production_standards (org_id, output_item_id, input_item_id, qty_per_unit, tolerance_pct)
  select v_org, p_output_item, (e->>'input_item_id')::uuid, (e->>'qty_per_unit')::numeric, p_tolerance
  from jsonb_array_elements(p_lines) e;
  return jsonb_build_object('ok', true, 'output_item_id', p_output_item, 'lines', v_n);
end;
$$;
revoke all on function public.production_standard_save(uuid, uuid, numeric, jsonb) from public, anon;
grant execute on function public.production_standard_save(uuid, uuid, numeric, jsonb) to authenticated;

-- Lập phiếu (chưa ghi sổ). p_lines: [{item_id, qty}] nguyên liệu đã dùng.
create or replace function public.production_create(
  p_property uuid, p_warehouse uuid, p_output_item uuid, p_output_qty numeric, p_lines jsonb, p_note text
)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_prop public.properties%rowtype;
  v_id uuid;
  v_no text;
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  r record;
  v_n integer := 0;
begin
  perform public.require_perm(p_property, 'production.record');
  select * into v_prop from public.properties where id = p_property;
  if not exists (select 1 from public.warehouses w where w.id = p_warehouse and w.property_id = p_property) then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  if not exists (select 1 from public.items where id = p_output_item and org_id = v_prop.org_id and status = 'active') then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  if p_output_qty is null or p_output_qty <= 0 then raise exception 'ERR_INVALID_VALUE'; end if;
  if p_lines is null or jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  for r in select (e->>'item_id')::uuid as item_id, (e->>'qty')::numeric as qty
           from jsonb_array_elements(p_lines) e loop
    if r.item_id is null or r.qty is null or r.qty <= 0 or r.item_id = p_output_item
       or not exists (select 1 from public.items where id = r.item_id and org_id = v_prop.org_id and status = 'active') then
      raise exception 'ERR_INVALID_VALUE';
    end if;
    v_n := v_n + 1;
  end loop;
  if (select count(distinct (e->>'item_id')) from jsonb_array_elements(p_lines) e) <> v_n then
    raise exception 'ERR_INVALID_VALUE';
  end if;

  v_no := public.next_doc_no(v_prop.legal_entity_id, 'PRD', v_today);
  insert into public.production_docs (org_id, legal_entity_id, property_id, warehouse_id, doc_no,
    business_date, output_item_id, output_qty, note)
  values (v_prop.org_id, v_prop.legal_entity_id, p_property, p_warehouse, v_no, v_today,
    p_output_item, p_output_qty, nullif(btrim(p_note), ''))
  returning id into v_id;
  insert into public.production_lines (doc_id, property_id, item_id, qty)
  select v_id, p_property, (e->>'item_id')::uuid, (e->>'qty')::numeric from jsonb_array_elements(p_lines) e;
  return jsonb_build_object('ok', true, 'id', v_id, 'doc_no', v_no);
end;
$$;
revoke all on function public.production_create(uuid, uuid, uuid, numeric, jsonb, text) from public, anon;
grant execute on function public.production_create(uuid, uuid, uuid, numeric, jsonb, text) to authenticated;

-- Giá trị nguyên liệu kỳ vọng của một phiếu theo định mức hiện hành (null nếu chưa có định mức).
create or replace function public._production_expected(p_org uuid, p_entity uuid, p_output uuid, p_qty numeric)
returns table (expected_value numeric, tolerance numeric)
language sql stable security definer set search_path = public, auth, pg_temp
as $$
  select sum(s.qty_per_unit * p_qty * coalesce(c.avg_cost, 0)), max(s.tolerance_pct)
  from public.production_standards s
  left join public.item_costs c on c.item_id = s.input_item_id and c.legal_entity_id = p_entity
  where s.org_id = p_org and s.output_item_id = p_output having count(*) > 0
$$;
revoke all on function public._production_expected(uuid, uuid, uuid, numeric) from public, anon, authenticated;

-- Duyệt: ghi sổ (xuất nguyên liệu, nhập thành phẩm), SOD_PRODUCTION, cảnh báo dùng quá định mức.
create or replace function public.production_approve(p_property uuid, p_id uuid, p_note text default null)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_d public.production_docs%rowtype;
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  r record;
  v_move bigint;
  v_amt numeric(18,2);
  v_total numeric(18,2) := 0;
  v_unit numeric(18,4);
  v_exp numeric;
  v_tol numeric;
  v_alert uuid;
begin
  perform public.require_perm(p_property, 'production.approve');
  select * into v_d from public.production_docs where id = p_id and property_id = p_property for update;
  if not found or v_d.status <> 'submitted' then raise exception 'ERR_INVALID_STATUS'; end if;
  if v_d.created_by = auth.uid() then
    perform public._sod_check(p_property, 'SOD_PRODUCTION');
  end if;

  for r in select * from public.production_lines where doc_id = v_d.id order by id loop
    v_move := public._post_move(v_d.legal_entity_id, p_property, v_d.warehouse_id, r.item_id, null,
      'production_out', -r.qty, null, v_today, 'production', v_d.id, r.id);
    select abs(amount) into v_amt from public.stock_moves where id = v_move;
    v_total := v_total + v_amt;
    update public.production_lines set unit_cost = round(v_amt / r.qty, 4) where id = r.id;
  end loop;
  v_unit := round(v_total / v_d.output_qty, 4);
  perform public._post_move(v_d.legal_entity_id, p_property, v_d.warehouse_id, v_d.output_item_id, null,
    'production_in', v_d.output_qty, v_unit, v_today, 'production', v_d.id);

  update public.production_docs set status = 'posted', decided_by = auth.uid(), decided_at = now(),
    decision_note = nullif(btrim(p_note), ''), posted_date = v_today,
    input_value = v_total, output_unit_cost = v_unit where id = v_d.id;

  select expected_value, tolerance into v_exp, v_tol
  from public._production_expected(v_d.org_id, v_d.legal_entity_id, v_d.output_item_id, v_d.output_qty);
  if v_exp is not null and v_exp > 0 and v_total > v_exp * (1 + v_tol / 100) then
    v_alert := public._create_alert(p_property, 'PRODUCTION_OVERUSE', 'warn',
      'Sản xuất lô dùng nguyên liệu vượt định mức',
      jsonb_build_object('doc_no', v_d.doc_no, 'output_item_id', v_d.output_item_id,
        'input_value', v_total, 'expected_value', round(v_exp, 2), 'tolerance_pct', v_tol),
      'production', v_d.id);
  end if;
  return jsonb_build_object('ok', true, 'id', v_d.id, 'input_value', v_total,
    'unit_cost', v_unit, 'expected_value', round(v_exp, 2), 'alert', v_alert is not null);
end;
$$;
revoke all on function public.production_approve(uuid, uuid, text) from public, anon;
grant execute on function public.production_approve(uuid, uuid, text) to authenticated;

create or replace function public.production_reject(p_property uuid, p_id uuid, p_reason text)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_d public.production_docs%rowtype;
begin
  perform public.require_perm(p_property, 'production.approve');
  if p_reason is null or char_length(btrim(p_reason)) < 3 then raise exception 'ERR_REASON_REQUIRED'; end if;
  select * into v_d from public.production_docs where id = p_id and property_id = p_property for update;
  if not found or v_d.status <> 'submitted' then raise exception 'ERR_INVALID_STATUS'; end if;
  update public.production_docs set status = 'rejected', decided_by = auth.uid(), decided_at = now(),
    decision_note = btrim(p_reason) where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id);
end;
$$;
revoke all on function public.production_reject(uuid, uuid, text) from public, anon;
grant execute on function public.production_reject(uuid, uuid, text) to authenticated;

create or replace function public.production_reverse(p_property uuid, p_id uuid, p_reason text)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_d public.production_docs%rowtype;
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  m record;
begin
  perform public.require_perm(p_property, 'production.approve');
  if p_reason is null or char_length(btrim(p_reason)) < 3 then raise exception 'ERR_REASON_REQUIRED'; end if;
  select * into v_d from public.production_docs where id = p_id and property_id = p_property for update;
  if not found or v_d.status <> 'posted' then raise exception 'ERR_INVALID_STATUS'; end if;
  -- Đảo thành phẩm (nhập) trước, rồi đảo xuất nguyên liệu.
  for m in select * from public.stock_moves
           where source_doc_type = 'production' and source_doc_id = p_id and move_type <> 'reversal'
           order by (qty < 0), id loop
    perform public._post_move(m.legal_entity_id, m.property_id, m.warehouse_id, m.item_id, m.lot_id,
      'reversal', -m.qty, null, v_today, 'production', p_id, m.source_line_id, null, null, null, m.id);
  end loop;
  update public.production_docs set status = 'reversed', decided_by = auth.uid(), decided_at = now(),
    decision_note = btrim(p_reason) where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id);
end;
$$;
revoke all on function public.production_reverse(uuid, uuid, text) from public, anon;
grant execute on function public.production_reverse(uuid, uuid, text) to authenticated;

create or replace function public.production_list(p_property uuid, p_from date, p_to date, p_status text default null)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_see boolean;
begin
  if auth.uid() is null then raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:production.record'; end if;
  v_see := public._production_can_see(p_property);
  if not v_see and not public.has_perm(p_property, 'production.record') then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:production.record';
  end if;
  return jsonb_build_object('ok', true, 'can_see_all', v_see,
    'can_approve', public.has_perm(p_property, 'production.approve'),
    'can_record', public.has_perm(p_property, 'production.record'),
    'docs', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', d.id, 'doc_no', d.doc_no, 'business_date', d.business_date, 'status', d.status,
        'output_item_id', d.output_item_id, 'output_name', i.name, 'uom', i.stock_uom,
        'output_qty', d.output_qty,
        'input_value', case when v_see then d.input_value end,
        'output_unit_cost', case when v_see then d.output_unit_cost end,
        'warehouse_name', w.name, 'created_by_name', pr.full_name) order by d.created_at desc)
      from public.production_docs d
      join public.items i on i.id = d.output_item_id
      join public.warehouses w on w.id = d.warehouse_id
      left join public.profiles pr on pr.id = d.created_by
      where d.property_id = p_property and d.business_date between p_from and p_to
        and (p_status is null or d.status = p_status)
        and (v_see or d.created_by = auth.uid())), '[]'::jsonb));
end;
$$;
revoke all on function public.production_list(uuid, date, date, text) from public, anon;
grant execute on function public.production_list(uuid, date, date, text) to authenticated;

create or replace function public.production_get(p_property uuid, p_id uuid)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_d public.production_docs%rowtype;
  v_see boolean;
  v_exp numeric;
  v_tol numeric;
begin
  if auth.uid() is null then raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:production.record'; end if;
  v_see := public._production_can_see(p_property);
  select * into v_d from public.production_docs where id = p_id and property_id = p_property;
  if not found or not (v_see or v_d.created_by = auth.uid()) then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:production.view';
  end if;
  if v_see then
    select expected_value, tolerance into v_exp, v_tol
    from public._production_expected(v_d.org_id, v_d.legal_entity_id, v_d.output_item_id, v_d.output_qty);
  end if;
  return jsonb_build_object(
    'ok', true, 'can_approve', public.has_perm(p_property, 'production.approve'),
    'can_see_std', v_see,
    'doc', jsonb_build_object('id', v_d.id, 'doc_no', v_d.doc_no, 'business_date', v_d.business_date,
      'status', v_d.status,
      'output_name', (select name from public.items where id = v_d.output_item_id),
      'uom', (select stock_uom from public.items where id = v_d.output_item_id),
      'output_qty', v_d.output_qty,
      'input_value', case when v_see then v_d.input_value end,
      'output_unit_cost', case when v_see then v_d.output_unit_cost end,
      'expected_value', case when v_see then round(v_exp, 2) end,
      'tolerance_pct', v_tol,
      'note', v_d.note, 'decision_note', v_d.decision_note, 'created_by', v_d.created_by,
      'created_by_name', (select full_name from public.profiles where id = v_d.created_by),
      'warehouse_name', (select name from public.warehouses where id = v_d.warehouse_id)),
    'lines', coalesce((
      select jsonb_agg(jsonb_build_object('item_id', l.item_id, 'name', i.name, 'uom', i.stock_uom,
        'qty', l.qty,
        'unit_cost', case when v_see then l.unit_cost end,
        'std_qty_per_unit', case when v_see then s.qty_per_unit end,
        'expected_qty', case when v_see and s.qty_per_unit is not null
          then round(s.qty_per_unit * v_d.output_qty, 4) end,
        'variance_qty', case when v_see and s.qty_per_unit is not null
          then round(l.qty - s.qty_per_unit * v_d.output_qty, 4) end) order by i.name)
      from public.production_lines l
      join public.items i on i.id = l.item_id
      left join public.production_standards s on s.org_id = v_d.org_id
        and s.output_item_id = v_d.output_item_id and s.input_item_id = l.item_id
      where l.doc_id = v_d.id), '[]'::jsonb));
end;
$$;
revoke all on function public.production_get(uuid, uuid) from public, anon;
grant execute on function public.production_get(uuid, uuid) to authenticated;

-- Báo cáo theo thành phẩm (phiếu đã ghi sổ): giá thành đơn vị thực tế so với giá thành theo định mức hiện hành.
create or replace function public.production_report(p_property uuid, p_from date, p_to date)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_org uuid;
  v_entity uuid;
begin
  if auth.uid() is null or not public._production_can_see(p_property) then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:production.view';
  end if;
  select org_id, legal_entity_id into v_org, v_entity from public.properties where id = p_property;
  return jsonb_build_object('ok', true, 'rows', coalesce((
    select jsonb_agg(x order by (x->>'gap_pct')::numeric desc nulls last)
    from (
      select jsonb_build_object(
        'output_item_id', g.output_item_id, 'output_name', i.name, 'uom', i.stock_uom,
        'docs', g.docs, 'output_qty', g.output_qty, 'input_value', g.input_value,
        'actual_unit_cost', round(g.input_value / g.output_qty, 4),
        'std_unit_cost', round(e.expected_value / nullif(g.output_qty, 0), 4),
        'gap_pct', round((g.input_value / nullif(e.expected_value, 0) - 1) * 100, 2)) as x
      from (
        select d.output_item_id, count(*) as docs, sum(d.output_qty) as output_qty,
          sum(d.input_value) as input_value
        from public.production_docs d
        where d.property_id = p_property and d.status = 'posted'
          and d.business_date between p_from and p_to
        group by d.output_item_id) g
      join public.items i on i.id = g.output_item_id
      left join lateral public._production_expected(v_org, v_entity, g.output_item_id, g.output_qty) e on true) q), '[]'::jsonb));
end;
$$;
revoke all on function public.production_report(uuid, date, date) from public, anon;
grant execute on function public.production_report(uuid, date, date) to authenticated;
