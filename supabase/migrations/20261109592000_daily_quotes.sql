-- ============================================================================
-- Q293 — 20261109592000_daily_quotes
--   Bao gia hang ngay (P2) theo docs/modules/M03c-daily-quotes.md (Duy chot 28/11/2026):
--   chi ghi nhan + so sanh (CHUA noi vao gia PO); chon bao gia can >= 3 NCC khac nhau,
--   duoi 3 phai ghi ly do; SoD SOD_QUOTE_SELECT: nguoi chon != nguoi nhap.
--   * Quyen moi: quote.enter (thu mua), quote.view (thu mua/quan ly/chu/ke toan),
--     quote.select (quan ly). KHONG gan cho nhan hang/thu kho (vai tro mu).
--   * Bang supplier_quotes: RLS chi co policy SELECT; ghi CHI qua RPC; trigger audit.
--   * RPC: quote_save, quote_withdraw, quote_select, quote_compare, quote_form_options.
--   Ngay nghiep vu do may chu gan (gio Asia/Ho_Chi_Minh), khong cho lui/tien ngay.
-- ============================================================================

insert into public.permissions (code, module, name_vi, description_vi, risk_level, sort_order)
values
  ('quote.enter', 'Thu mua', 'Nhập báo giá',
   'Nhập, cập nhật báo giá của nhà cung cấp trong ngày và rút báo giá do mình nhập.', 'normal', 361),
  ('quote.view', 'Thu mua', 'Xem báo giá',
   'Xem bảng báo giá hằng ngày và so sánh giữa các nhà cung cấp.', 'sensitive', 362),
  ('quote.select', 'Thu mua', 'Chọn báo giá',
   'Chọn báo giá tốt nhất cho mặt hàng trong ngày; rút báo giá của người khác.', 'sensitive', 363)
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_code)
select r.id, g.code
from public.roles r
join (values
  ('purchaser', 'quote.enter'),
  ('sm_purchasing_store', 'quote.enter'),
  ('purchaser', 'quote.view'),
  ('gm', 'quote.view'),
  ('owner', 'quote.view'),
  ('chief_accountant', 'quote.view'),
  ('accountant', 'quote.view'),
  ('cost_controller', 'quote.view'),
  ('sm_purchasing_store', 'quote.view'),
  ('sm_manager', 'quote.view'),
  ('sm_owner', 'quote.view'),
  ('sm_accountant', 'quote.view'),
  ('gm', 'quote.select'),
  ('sm_manager', 'quote.select')
) as g(role_code, code) on g.role_code = r.code
where r.is_system
on conflict do nothing;

create table if not exists public.supplier_quotes (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  legal_entity_id uuid not null references public.legal_entities(id),
  property_id uuid not null references public.properties(id),
  quote_date date not null,
  supplier_id uuid not null,
  item_id uuid not null,
  uom text not null,
  unit_price numeric(18,4) not null check (unit_price > 0 and unit_price <= 1000000000),
  note text check (note is null or char_length(note) <= 500),
  status text not null default 'open' check (status in ('open', 'selected', 'withdrawn')),
  selected_by uuid references auth.users(id),
  selected_at timestamptz,
  select_reason text,
  withdrawn_by uuid references auth.users(id),
  withdrawn_at timestamptz,
  withdraw_reason text,
  created_by uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, org_id),
  foreign key (supplier_id, org_id) references public.suppliers(id, org_id),
  foreign key (item_id, org_id) references public.items(id, org_id),
  check ((status = 'selected') = (selected_at is not null)),
  check ((status = 'withdrawn') = (withdrawn_at is not null))
);

comment on table public.supplier_quotes is
  'Q293: bao gia hang ngay cua NCC theo mat hang (don vi ton kho). Chi ghi qua RPC quote_*.';

-- Mot bao gia con hieu luc cho moi (khach san, ngay, NCC, mat hang); toi da 1 bao gia da chon / mat hang / ngay.
create unique index if not exists supplier_quotes_live_uniq
  on public.supplier_quotes (property_id, quote_date, supplier_id, item_id)
  where status <> 'withdrawn';
create unique index if not exists supplier_quotes_selected_uniq
  on public.supplier_quotes (property_id, quote_date, item_id)
  where status = 'selected';
create index if not exists supplier_quotes_day_item_idx
  on public.supplier_quotes (property_id, quote_date, item_id);

alter table public.supplier_quotes enable row level security;

drop policy if exists supplier_quotes_select on public.supplier_quotes;
create policy supplier_quotes_select on public.supplier_quotes for select to authenticated
  using (
    public.has_perm(property_id, 'quote.view')
    or public.has_perm(property_id, 'quote.enter')
    or public.has_perm(property_id, 'quote.select')
  );

revoke insert, update, delete on public.supplier_quotes from anon, authenticated;

drop trigger if exists trg_supplier_quotes_updated_at on public.supplier_quotes;
create trigger trg_supplier_quotes_updated_at before update on public.supplier_quotes
  for each row execute function public.set_updated_at();

drop trigger if exists trg_supplier_quotes_audit on public.supplier_quotes;
create trigger trg_supplier_quotes_audit after insert or update or delete on public.supplier_quotes
  for each row execute function public.audit_trigger();

-- ----------------------------------------------------------------------------
-- quote_save: nhap / cap nhat bao gia cua NCC cho mat hang (hom nay).
-- ----------------------------------------------------------------------------
create or replace function public.quote_save(
  p_property uuid,
  p_supplier uuid,
  p_item uuid,
  p_unit_price numeric,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_prop record;
  v_item record;
  v_existing record;
  v_id uuid;
  v_updated boolean := false;
begin
  if auth.uid() is null or not public.has_perm(p_property, 'quote.enter') then
    raise exception using errcode = 'P0001', message = 'ERR_FORBIDDEN:quote.enter';
  end if;

  if p_unit_price is null or p_unit_price <= 0 or p_unit_price > 1000000000
     or (p_note is not null and char_length(p_note) > 500) then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;

  select pr.org_id, pr.legal_entity_id into v_prop
  from public.properties pr where pr.id = p_property;
  if not found then
    raise exception using errcode = 'P0001', message = 'ERR_FORBIDDEN:quote.enter';
  end if;

  if not exists (
    select 1 from public.suppliers s
    where s.id = p_supplier and s.org_id = v_prop.org_id and s.status = 'active'
  ) then
    raise exception using errcode = 'P0001', message = 'ERR_SUPPLIER_NOT_FOUND';
  end if;

  select i.stock_uom into v_item
  from public.items i
  where i.id = p_item and i.org_id = v_prop.org_id and i.status = 'active';
  if not found then
    raise exception using errcode = 'P0001', message = 'ERR_ITEM_NOT_FOUND';
  end if;

  select q.id, q.status, q.created_by into v_existing
  from public.supplier_quotes q
  where q.property_id = p_property and q.quote_date = v_today
    and q.supplier_id = p_supplier and q.item_id = p_item
    and q.status <> 'withdrawn'
  for update;

  if found then
    if v_existing.status <> 'open' then
      raise exception using errcode = 'P0001', message = 'ERR_QUOTE_LOCKED';
    end if;
    -- Chi nguoi nhap moi sua gia bao gia cua minh (chong sua bao gia nguoi khac de lach SoD).
    if v_existing.created_by is distinct from auth.uid() then
      raise exception using errcode = 'P0001', message = 'ERR_QUOTE_NOT_OWNER';
    end if;
    update public.supplier_quotes
    set unit_price = p_unit_price, note = p_note, uom = v_item.stock_uom
    where id = v_existing.id;
    v_id := v_existing.id;
    v_updated := true;
  else
    insert into public.supplier_quotes (
      org_id, legal_entity_id, property_id, quote_date, supplier_id, item_id,
      uom, unit_price, note
    ) values (
      v_prop.org_id, v_prop.legal_entity_id, p_property, v_today, p_supplier, p_item,
      v_item.stock_uom, p_unit_price, p_note
    )
    returning id into v_id;
  end if;

  return jsonb_build_object('ok', true, 'id', v_id, 'updated', v_updated);
end;
$$;

-- ----------------------------------------------------------------------------
-- quote_withdraw: rut bao gia (chi khi con 'open', chi hom nay).
-- ----------------------------------------------------------------------------
create or replace function public.quote_withdraw(
  p_quote_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_q record;
begin
  if auth.uid() is null then
    raise exception using errcode = 'P0001', message = 'ERR_FORBIDDEN:quote.enter';
  end if;

  select q.id, q.property_id, q.status, q.quote_date, q.created_by into v_q
  from public.supplier_quotes q
  where q.id = p_quote_id
  for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ERR_QUOTE_NOT_FOUND';
  end if;

  -- Nguoi nhap rut bao gia cua minh (can quote.enter); rut bao gia nguoi khac can quote.select.
  if v_q.created_by is not distinct from auth.uid() then
    if not public.has_perm(v_q.property_id, 'quote.enter') then
      raise exception using errcode = 'P0001', message = 'ERR_FORBIDDEN:quote.enter';
    end if;
  elsif not public.has_perm(v_q.property_id, 'quote.select') then
    raise exception using errcode = 'P0001', message = 'ERR_FORBIDDEN:quote.select';
  end if;

  if p_reason is null or char_length(btrim(p_reason)) < 5 then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;

  if v_q.status <> 'open' or v_q.quote_date <> v_today then
    raise exception using errcode = 'P0001', message = 'ERR_QUOTE_LOCKED';
  end if;

  update public.supplier_quotes
  set status = 'withdrawn',
      withdrawn_by = auth.uid(),
      withdrawn_at = now(),
      withdraw_reason = btrim(p_reason)
  where id = v_q.id;

  return jsonb_build_object('ok', true, 'id', v_q.id);
end;
$$;

-- ----------------------------------------------------------------------------
-- quote_select: chon bao gia (SoD, >= 3 NCC hoac co ly do ngoai le).
-- ----------------------------------------------------------------------------
create or replace function public.quote_select(
  p_quote_id uuid,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_q record;
  v_suppliers integer;
  v_exception boolean := false;
begin
  if auth.uid() is null then
    raise exception using errcode = 'P0001', message = 'ERR_FORBIDDEN:quote.select';
  end if;

  select q.id, q.property_id, q.item_id, q.status, q.quote_date, q.created_by into v_q
  from public.supplier_quotes q
  where q.id = p_quote_id
  for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ERR_QUOTE_NOT_FOUND';
  end if;

  if not public.has_perm(v_q.property_id, 'quote.select') then
    raise exception using errcode = 'P0001', message = 'ERR_FORBIDDEN:quote.select';
  end if;

  if v_q.status <> 'open' or v_q.quote_date <> v_today then
    raise exception using errcode = 'P0001', message = 'ERR_QUOTE_LOCKED';
  end if;

  -- SoD: nguoi chon != nguoi nhap bao gia duoc chon (ngoai le theo sod_exceptions con han).
  if v_q.created_by is not distinct from auth.uid() then
    perform public._sod_check(v_q.property_id, 'SOD_QUOTE_SELECT');
  end if;

  if exists (
    select 1 from public.supplier_quotes q
    where q.property_id = v_q.property_id and q.quote_date = v_q.quote_date
      and q.item_id = v_q.item_id and q.status = 'selected'
  ) then
    raise exception using errcode = 'P0001', message = 'ERR_QUOTE_ALREADY_SELECTED';
  end if;

  select count(distinct q.supplier_id)::integer into v_suppliers
  from public.supplier_quotes q
  where q.property_id = v_q.property_id and q.quote_date = v_q.quote_date
    and q.item_id = v_q.item_id and q.status in ('open', 'selected');

  if v_suppliers < 3 then
    if p_reason is null or char_length(btrim(p_reason)) < 10 then
      raise exception using errcode = 'P0001', message = 'ERR_QUOTE_MIN_SUPPLIERS';
    end if;
    v_exception := true;
  end if;

  update public.supplier_quotes
  set status = 'selected',
      selected_by = auth.uid(),
      selected_at = now(),
      select_reason = case when p_reason is null then null else btrim(p_reason) end
  where id = v_q.id;

  return jsonb_build_object('ok', true, 'id', v_q.id, 'exception', v_exception);
end;
$$;

-- ----------------------------------------------------------------------------
-- quote_compare: bang so sanh theo mat hang cua mot ngay.
-- ----------------------------------------------------------------------------
create or replace function public.quote_compare(
  p_property uuid,
  p_date date default null,
  p_item uuid default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_date date := coalesce(p_date, (now() at time zone 'Asia/Ho_Chi_Minh')::date);
  v_items jsonb;
begin
  if auth.uid() is null or not (
    public.has_perm(p_property, 'quote.view')
    or public.has_perm(p_property, 'quote.enter')
    or public.has_perm(p_property, 'quote.select')
  ) then
    raise exception using errcode = 'P0001', message = 'ERR_FORBIDDEN:quote.view';
  end if;

  if v_date > v_today then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;

  select coalesce(jsonb_agg(x.obj order by x.item_name), '[]'::jsonb) into v_items
  from (
    select
      i.name as item_name,
      jsonb_build_object(
        'item_id', i.id,
        'item_code', i.code,
        'item_name', i.name,
        'uom', agg.uom,
        'distinct_suppliers', agg.distinct_suppliers,
        'min_price', agg.min_price,
        'max_price', agg.max_price,
        'avg_price', agg.avg_price,
        'spread_pct', case
          when agg.live_count > 1 and agg.min_price > 0
          then round(100.0 * (agg.max_price - agg.min_price) / agg.min_price, 1)
          else null end,
        'can_select_without_reason', agg.distinct_suppliers >= 3,
        'has_selected', agg.has_selected,
        'quotes', agg.quotes
      ) as obj
    from (
      select
        q.item_id,
        min(q.uom) as uom,
        count(distinct q.supplier_id) filter (where q.status <> 'withdrawn')::integer as distinct_suppliers,
        count(*) filter (where q.status <> 'withdrawn')::integer as live_count,
        min(q.unit_price) filter (where q.status <> 'withdrawn') as min_price,
        max(q.unit_price) filter (where q.status <> 'withdrawn') as max_price,
        round(avg(q.unit_price) filter (where q.status <> 'withdrawn'), 4) as avg_price,
        coalesce(bool_or(q.status = 'selected'), false) as has_selected,
        jsonb_agg(
          jsonb_build_object(
            'quote_id', q.id,
            'supplier_id', s.id,
            'supplier_code', s.code,
            'supplier_name', s.name,
            'unit_price', q.unit_price,
            'status', q.status,
            'note', q.note,
            'entered_by_name', pe.full_name,
            'is_mine', q.created_by is not distinct from auth.uid(),
            'is_lowest', q.status <> 'withdrawn' and q.unit_price = (
              select min(q2.unit_price) from public.supplier_quotes q2
              where q2.property_id = q.property_id and q2.quote_date = q.quote_date
                and q2.item_id = q.item_id and q2.status <> 'withdrawn'),
            'selected_by_name', ps.full_name,
            'select_reason', q.select_reason
          )
          order by (q.status = 'withdrawn'), q.unit_price, s.name
        ) as quotes
      from public.supplier_quotes q
      join public.suppliers s on s.id = q.supplier_id and s.org_id = q.org_id
      left join public.profiles pe on pe.id = q.created_by
      left join public.profiles ps on ps.id = q.selected_by
      where q.property_id = p_property
        and q.quote_date = v_date
        and (p_item is null or q.item_id = p_item)
      group by q.item_id
    ) agg
    join public.items i on i.id = agg.item_id
  ) x;

  return jsonb_build_object(
    'ok', true, 'date', v_date, 'is_today', v_date = v_today, 'items', v_items);
end;
$$;

-- ----------------------------------------------------------------------------
-- quote_form_options: NCC va mat hang dang hoat dong cho o chon cua form nhap.
-- ----------------------------------------------------------------------------
create or replace function public.quote_form_options(
  p_property uuid
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_org uuid;
begin
  if auth.uid() is null or not public.has_perm(p_property, 'quote.enter') then
    raise exception using errcode = 'P0001', message = 'ERR_FORBIDDEN:quote.enter';
  end if;

  select pr.org_id into v_org from public.properties pr where pr.id = p_property;

  return jsonb_build_object(
    'ok', true,
    'suppliers', coalesce((
      select jsonb_agg(jsonb_build_object('id', s.id, 'code', s.code, 'name', s.name) order by s.name)
      from public.suppliers s
      where s.org_id = v_org and s.status = 'active'
    ), '[]'::jsonb),
    'items', coalesce((
      select jsonb_agg(
        jsonb_build_object('id', i.id, 'code', i.code, 'name', i.name, 'uom', i.stock_uom)
        order by i.name)
      from public.items i
      where i.org_id = v_org and i.status = 'active'
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.quote_save(uuid, uuid, uuid, numeric, text) from public, anon;
revoke all on function public.quote_withdraw(uuid, text) from public, anon;
revoke all on function public.quote_select(uuid, text) from public, anon;
revoke all on function public.quote_compare(uuid, date, uuid) from public, anon;
revoke all on function public.quote_form_options(uuid) from public, anon;
grant execute on function public.quote_save(uuid, uuid, uuid, numeric, text) to authenticated;
grant execute on function public.quote_withdraw(uuid, text) to authenticated;
grant execute on function public.quote_select(uuid, text) to authenticated;
grant execute on function public.quote_compare(uuid, date, uuid) to authenticated;
grant execute on function public.quote_form_options(uuid) to authenticated;
