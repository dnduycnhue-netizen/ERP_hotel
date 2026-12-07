-- ============================================================================
-- Q359 — Điều chuyển hàng giữa khách sạn (liên pháp nhân) — Phần A: lõi sổ cái; Phần B: bảng, quyền, RPC
--   Đặc tả: docs/modules/M13-inter-entity-transfer.md (giả định mặc định: giá chuyển = giá vốn bình quân, hàng đang đi đường
--   thuộc pháp nhân đi, nhận MÙ, công nợ nội bộ chỉ ghi nhận, ngưỡng duyệt 5.000.000 đ, hạn 30 ngày).
--   Phần A chỉ THÊM hai loại bút toán `interco_out` (xuất khỏi pháp nhân đi, tính theo giá vốn) và `interco_in` (nhập vào
--   pháp nhân nhận theo giá chuyển, tạo lớp giá vốn như phiếu nhập). `_post_move` được sao nguyên văn từ migration 564,
--   chỉ thêm 'interco_in' vào mọi danh sách "nhập có giá" cùng 'merge_in', và hai loại mới vào danh sách hợp lệ.
-- ============================================================================

alter table public.stock_moves drop constraint if exists stock_moves_move_type_check;
alter table public.stock_moves add constraint stock_moves_move_type_check check (move_type in (
  'opening', 'receipt', 'return_out', 'issue_out', 'issue_in', 'transfer_out', 'transfer_in',
  'purpose_issue', 'waste', 'adjust_count', 'production_out', 'production_in', 'minibar_sale',
  'merge_out', 'merge_in', 'interco_out', 'interco_in', 'reversal'));

create or replace function public._post_move(
  p_entity uuid,
  p_property uuid,
  p_wh uuid,
  p_item uuid,
  p_lot uuid,
  p_type text,
  p_qty numeric,
  p_unit_cost numeric,
  p_date date,
  p_doc_type text,
  p_doc_id uuid,
  p_line_id uuid default null,
  p_cost_center uuid default null,
  p_expense_cat uuid default null,
  p_purpose text default null,
  p_reverses bigint default null
) returns bigint
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_org_id uuid;
  v_costing_method text;
  v_cost numeric(18,4);
  v_amount numeric(18,2);
  v_bal numeric(18,4);
  v_ic public.item_costs%rowtype;
  v_id bigint;
  v_orig public.stock_moves%rowtype;
  v_rem_qty numeric(18,4);
  v_rem_val numeric(18,2);
  v_needed numeric(18,4);
  v_take numeric(18,4);
  v_layer_amt numeric(18,2);
  v_total_amt numeric(18,2);
  r_layer record;
  r_alloc record;
  v_caller uuid;
begin
  -- Xác thực thông tin đầu vào cơ bản
  if p_entity is null or p_property is null or p_wh is null or p_item is null
    or p_date is null or not isfinite(p_date) then
    raise exception using errcode = '22023', message = 'ERR_INVALID_MOVE_INPUT';
  end if;

  if p_type is null or p_type not in (
    'opening', 'receipt', 'return_out', 'issue_out', 'issue_in', 'transfer_out',
    'transfer_in', 'purpose_issue', 'waste', 'adjust_count', 'production_out',
    'production_in', 'minibar_sale', 'merge_out', 'merge_in', 'interco_in', 'interco_out', 'reversal'
  ) then
    raise exception using errcode = '22023', message = format('ERR_INVALID_MOVE_TYPE:%s', coalesce(p_type, 'null'));
  end if;

  if p_qty is null or p_qty = 0 then
    raise exception using errcode = '22023', message = 'ERR_ZERO_QUANTITY_MOVE';
  end if;

  if p_doc_type is null or btrim(p_doc_type) = '' or p_doc_id is null then
    raise exception using errcode = '22023', message = 'ERR_SOURCE_DOC_REQUIRED';
  end if;

  -- Kiểm tra tính hợp lệ giữa property, entity và warehouse
  if not exists (
    select 1 from public.properties p
    where p.id = p_property and p.legal_entity_id = p_entity
  ) then
    raise exception using errcode = '23503', message = 'ERR_PROPERTY_ENTITY_MISMATCH';
  end if;

  if not exists (
    select 1 from public.warehouses w
    where w.id = p_wh and w.property_id = p_property
  ) then
    raise exception using errcode = '23503', message = 'ERR_WAREHOUSE_PROPERTY_MISMATCH';
  end if;

  select org_id, costing_method into strict v_org_id, v_costing_method
  from public.legal_entities
  where id = p_entity;

  if not exists (
    select 1 from public.items i
    where i.id = p_item and i.org_id = v_org_id
  ) then
    raise exception using errcode = '23503', message = 'ERR_ITEM_ORG_MISMATCH';
  end if;

  if p_lot is not null and not exists (
    select 1 from public.lots l
    where l.id = p_lot and l.property_id = p_property and l.item_id = p_item and l.org_id = v_org_id
  ) then
    raise exception using errcode = '23503', message = 'ERR_LOT_MISMATCH';
  end if;

  -- 1. Kỳ kế toán phải mở (P0001: ERR_PERIOD_CLOSED)
  if exists (
    select 1 from public.accounting_periods
    where legal_entity_id = p_entity
      and year = extract(year from p_date)::integer
      and month = extract(month from p_date)::integer
      and status = 'closed'
  ) then
    raise exception using errcode = 'P0001', message = 'ERR_PERIOD_CLOSED';
  end if;

  -- 2. Ngày không bị khóa (P0001: ERR_DAY_LOCKED)
  if exists (
    select 1 from public.day_locks
    where warehouse_id = p_wh
      and business_date >= p_date
  ) then
    raise exception using errcode = 'P0001', message = 'ERR_DAY_LOCKED';
  end if;

  -- 3. Xử lý bút toán đảo (reversal)
  if p_type = 'reversal' then
    if p_reverses is null then
      raise exception using errcode = '22023', message = 'ERR_REVERSAL_TARGET_REQUIRED';
    end if;

    select * into v_orig
    from public.stock_moves
    where id = p_reverses
    for update;

    if not found then
      raise exception using errcode = 'P0001', message = 'ERR_ORIGINAL_MOVE_NOT_FOUND';
    end if;

    if exists (
      select 1 from public.stock_moves where reverses_move_id = p_reverses
    ) then
      raise exception using errcode = '23505', message = 'ERR_ALREADY_REVERSED';
    end if;

    if p_qty <> -v_orig.qty then
      raise exception using errcode = '22023', message = 'ERR_REVERSAL_QTY_MISMATCH';
    end if;

    -- Nếu là đảo phiếu nhập trong phương pháp FIFO: kiểm tra lớp nhập chưa bị xuất
    if v_costing_method = 'fifo' and v_orig.qty > 0 and v_orig.move_type in ('receipt', 'opening', 'production_in', 'merge_in', 'interco_in') then
      select * into r_layer
      from public.fifo_layers
      where stock_move_id = v_orig.id
      for update;

      if not found or r_layer.qty_remaining < v_orig.qty then
        raise exception using errcode = 'P0001', message = 'ERR_FIFO_LAYER_CONSUMED';
      end if;
    end if;

    v_cost := v_orig.unit_cost;
    v_amount := -v_orig.amount;
  end if;

  -- 4. Chặn tồn âm tại kho (ERR_NEGATIVE_STOCK)
  select coalesce(qty, 0) into v_bal
  from public.stock_balances
  where warehouse_id = p_wh
    and item_id = p_item
    and lot_id is not distinct from p_lot
  for update;

  if coalesce(v_bal, 0) + p_qty < 0 then
    raise exception using errcode = 'P0001',
      message = format('ERR_NEGATIVE_STOCK: kho %s, mã %s, tồn %s, xuất %s', p_wh, p_item, coalesce(v_bal, 0), -p_qty);
  end if;

  -- 5. Khóa dòng giá vốn pháp nhân để tránh tranh chấp
  select * into v_ic
  from public.item_costs
  where legal_entity_id = p_entity and item_id = p_item
  for update;

  if not found then
    insert into public.item_costs (legal_entity_id, org_id, item_id, avg_cost, qty_on_hand)
    values (p_entity, v_org_id, p_item, 0, 0)
    returning * into v_ic;
  end if;

  -- 6. Tính toán giá vốn theo phương pháp (Moving Average hoặc FIFO)
  if v_costing_method = 'moving_avg' then
    if p_type = 'reversal' then
      if v_orig.qty > 0 and v_orig.move_type in ('receipt', 'opening', 'production_in', 'merge_in', 'interco_in', 'adjust_count') then
        v_rem_qty := v_ic.qty_on_hand - v_orig.qty;
        v_rem_val := (v_ic.qty_on_hand * v_ic.avg_cost) - (v_orig.qty * v_orig.unit_cost);
        if v_rem_qty < 0 or v_rem_val < 0 then
          raise exception using errcode = 'P0001', message = 'ERR_NEGATIVE_STOCK';
        end if;
        update public.item_costs set
          avg_cost = case when v_rem_qty = 0 then 0 else round(v_rem_val / v_rem_qty, 4) end,
          qty_on_hand = v_rem_qty,
          updated_at = now()
        where legal_entity_id = p_entity and item_id = p_item;
      elsif v_orig.qty < 0 and v_orig.move_type not in ('transfer_out', 'transfer_in', 'issue_out', 'issue_in') then
        update public.item_costs set
          qty_on_hand = qty_on_hand - v_orig.qty,
          updated_at = now()
        where legal_entity_id = p_entity and item_id = p_item;
      end if;
    elsif p_type = 'return_out' then
      if p_unit_cost is null or p_unit_cost < 0 then
        raise exception using errcode = '22023', message = 'ERR_RETURN_COST_REQUIRED';
      end if;
      v_cost := p_unit_cost;
      v_amount := round(p_qty * v_cost, 2);
      v_rem_qty := v_ic.qty_on_hand - (-p_qty);
      v_rem_val := (v_ic.qty_on_hand * v_ic.avg_cost) - ((-p_qty) * v_cost);
      if v_rem_qty < 0 or v_rem_val < 0 then
        raise exception using errcode = 'P0001', message = 'ERR_NEGATIVE_STOCK';
      end if;
      update public.item_costs set
        avg_cost = case when v_rem_qty = 0 then 0 else round(v_rem_val / v_rem_qty, 4) end,
        qty_on_hand = v_rem_qty,
        updated_at = now()
      where legal_entity_id = p_entity and item_id = p_item;
    elsif p_qty > 0 and p_type in ('receipt', 'opening', 'production_in', 'merge_in', 'interco_in') then
      if p_unit_cost is null or p_unit_cost < 0 then
        raise exception using errcode = '22023', message = 'ERR_UNIT_COST_REQUIRED';
      end if;
      v_cost := p_unit_cost;
      v_amount := round(p_qty * v_cost, 2);
      update public.item_costs set
        avg_cost = case
          when qty_on_hand + p_qty = 0 then v_cost
          else round((qty_on_hand * avg_cost + p_qty * v_cost) / (qty_on_hand + p_qty), 4)
        end,
        qty_on_hand = qty_on_hand + p_qty,
        updated_at = now()
      where legal_entity_id = p_entity and item_id = p_item;
    else
      v_cost := coalesce(p_unit_cost, v_ic.avg_cost);
      v_amount := round(p_qty * v_cost, 2);
      if p_type not in ('transfer_out', 'transfer_in', 'issue_out', 'issue_in') then
        update public.item_costs set
          qty_on_hand = qty_on_hand + p_qty,
          updated_at = now()
        where legal_entity_id = p_entity and item_id = p_item;
      end if;
    end if;

  else
    -- FIFO Costing
    if exists (
      select 1 from public.stock_moves
      where legal_entity_id = p_entity and item_id = p_item and business_date > p_date
    ) then
      raise exception using errcode = 'P0001', message = 'ERR_FIFO_BACKDATED_FORBIDDEN';
    end if;

    if p_type = 'reversal' then
      if v_orig.qty > 0 and v_orig.move_type in ('receipt', 'opening', 'production_in', 'merge_in', 'interco_in') then
        select * into r_layer
        from public.fifo_layers
        where stock_move_id = v_orig.id
        for update;

        if not found or r_layer.qty_remaining < v_orig.qty then
          raise exception using errcode = 'P0001', message = 'ERR_FIFO_LAYER_CONSUMED';
        end if;

        update public.fifo_layers
        set qty_remaining = qty_remaining - v_orig.qty
        where id = r_layer.id;

        update public.item_costs set
          qty_on_hand = qty_on_hand - v_orig.qty,
          updated_at = now()
        where legal_entity_id = p_entity and item_id = p_item;
      elsif v_orig.qty < 0 and v_orig.move_type not in ('transfer_out', 'transfer_in', 'issue_out', 'issue_in') then
        for r_alloc in (
          select * from public.fifo_allocations
          where issue_move_id = v_orig.id
          for update
        ) loop
          update public.fifo_layers
          set qty_remaining = qty_remaining + r_alloc.qty
          where id = r_alloc.layer_id;
        end loop;

        update public.item_costs set
          qty_on_hand = qty_on_hand - v_orig.qty,
          updated_at = now()
        where legal_entity_id = p_entity and item_id = p_item;
      end if;
    elsif p_type = 'return_out' then
      if p_unit_cost is null or p_unit_cost < 0 then
        raise exception using errcode = '22023', message = 'ERR_RETURN_COST_REQUIRED';
      end if;
      v_cost := p_unit_cost;
      v_amount := round(p_qty * v_cost, 2);

      select id, qty_remaining into r_layer
      from public.fifo_layers
      where legal_entity_id = p_entity and item_id = p_item and unit_cost = v_cost and qty_remaining >= (-p_qty)
      order by business_date asc, id asc
      limit 1
      for update;

      if not found then
        raise exception using errcode = 'P0001', message = 'ERR_FIFO_LAYER_CONSUMED';
      end if;

      update public.fifo_layers
      set qty_remaining = qty_remaining - (-p_qty)
      where id = r_layer.id;

      update public.item_costs set
        qty_on_hand = qty_on_hand + p_qty,
        updated_at = now()
      where legal_entity_id = p_entity and item_id = p_item;
    elsif p_qty > 0 and p_type in ('receipt', 'opening', 'production_in', 'merge_in', 'interco_in') then
      if p_unit_cost is null or p_unit_cost < 0 then
        raise exception using errcode = '22023', message = 'ERR_UNIT_COST_REQUIRED';
      end if;
      v_cost := p_unit_cost;
      v_amount := round(p_qty * v_cost, 2);
      update public.item_costs set
        qty_on_hand = qty_on_hand + p_qty,
        avg_cost = v_cost,
        updated_at = now()
      where legal_entity_id = p_entity and item_id = p_item;
    elsif p_qty < 0 and p_type not in ('transfer_out', 'transfer_in', 'issue_out', 'issue_in') then
      v_needed := -p_qty;
      v_total_amt := 0;
      for r_layer in (
        select * from public.fifo_layers
        where legal_entity_id = p_entity and item_id = p_item and qty_remaining > 0
        order by business_date asc, id asc
        for update
      ) loop
        v_take := least(r_layer.qty_remaining, v_needed);
        v_layer_amt := round(v_take * r_layer.unit_cost, 2);
        v_total_amt := v_total_amt + v_layer_amt;
        v_needed := v_needed - v_take;
        exit when v_needed = 0;
      end loop;

      if v_needed > 0 then
        raise exception using errcode = 'P0001',
          message = format('ERR_NEGATIVE_STOCK: kho %s, mã %s, không đủ tồn trong các lớp FIFO', p_wh, p_item);
      end if;

      v_cost := round(v_total_amt / (-p_qty), 4);
      v_amount := round(p_qty * v_cost, 2);

      update public.item_costs set
        qty_on_hand = qty_on_hand + p_qty,
        updated_at = now()
      where legal_entity_id = p_entity and item_id = p_item;
    else
      v_cost := coalesce(p_unit_cost, v_ic.avg_cost);
      v_amount := round(p_qty * v_cost, 2);
    end if;
  end if;

  v_caller := auth.uid();
  if v_caller is null then
    raise exception using errcode = '42501', message = 'ERR_UNAUTHENTICATED';
  end if;

  -- 7. Ghi sổ cái stock_moves
  insert into public.stock_moves (
    org_id, legal_entity_id, property_id, warehouse_id, item_id, lot_id,
    move_type, qty, unit_cost, amount, business_date, posted_by,
    source_doc_type, source_doc_id, source_line_id, reverses_move_id,
    cost_center_id, expense_category_id, purpose_code
  ) values (
    v_org_id, p_entity, p_property, p_wh, p_item, p_lot,
    p_type, p_qty, v_cost, v_amount, p_date, v_caller,
    p_doc_type, p_doc_id, p_line_id, p_reverses,
    p_cost_center, p_expense_cat, p_purpose
  ) returning id into v_id;

  -- 8. Cập nhật số dư kho stock_balances
  if exists (
    select 1 from public.stock_balances
    where warehouse_id = p_wh
      and item_id = p_item
      and lot_id is not distinct from p_lot
  ) then
    update public.stock_balances
    set qty = qty + p_qty, updated_at = now()
    where warehouse_id = p_wh
      and item_id = p_item
      and lot_id is not distinct from p_lot;
  else
    insert into public.stock_balances (
      org_id, legal_entity_id, property_id, warehouse_id, item_id, lot_id, qty
    ) values (
      v_org_id, p_entity, p_property, p_wh, p_item, p_lot, p_qty
    );
  end if;

  -- 9. Xử lý bổ sung cho FIFO (tạo lớp mới hoặc lưu phân bổ)
  if v_costing_method = 'fifo' then
    if p_qty > 0 and p_type in ('receipt', 'opening', 'production_in', 'merge_in', 'interco_in') then
      insert into public.fifo_layers (
        org_id, legal_entity_id, item_id, stock_move_id,
        unit_cost, qty_initial, qty_remaining, business_date
      ) values (
        v_org_id, p_entity, p_item, v_id,
        v_cost, p_qty, p_qty, p_date
      );
    elsif p_qty < 0 and p_type not in ('transfer_out', 'transfer_in', 'issue_out', 'issue_in')
      and p_type <> 'reversal' and p_type <> 'return_out' then
      v_needed := -p_qty;
      for r_layer in (
        select * from public.fifo_layers
        where legal_entity_id = p_entity and item_id = p_item and qty_remaining > 0
        order by business_date asc, id asc
        for update
      ) loop
        v_take := least(r_layer.qty_remaining, v_needed);
        v_layer_amt := round(v_take * r_layer.unit_cost, 2);

        update public.fifo_layers
        set qty_remaining = qty_remaining - v_take
        where id = r_layer.id;

        insert into public.fifo_allocations (
          org_id, legal_entity_id, issue_move_id, layer_id, qty, unit_cost, amount
        ) values (
          v_org_id, p_entity, v_id, r_layer.id, v_take, r_layer.unit_cost, v_layer_amt
        );

        v_needed := v_needed - v_take;
        exit when v_needed = 0;
      end loop;
    end if;
  end if;

  return v_id;
end;
$$;

-- ============================================================================
-- Phần B — quyền, bảng, RPC điều chuyển liên pháp nhân (Q359; đặc tả docs/modules/M13-inter-entity-transfer.md)
-- ============================================================================

insert into public.permissions (code, module, name_vi, description_vi, risk_level, sort_order)
values
  ('interco.send', 'Kho', 'Lập và gửi hàng liên khách sạn', 'Lập phiếu điều chuyển sang khách sạn khác (pháp nhân khác), gửi hàng.', 'sensitive', 500),
  ('interco.approve', 'Kho', 'Duyệt gửi hàng liên khách sạn', 'Duyệt phiếu điều chuyển liên khách sạn giá trị lớn (người duyệt khác người lập).', 'sensitive', 501),
  ('interco.receive', 'Kho', 'Nhận hàng liên khách sạn (nhận mù)', 'Đếm và xác nhận nhận hàng từ khách sạn khác; không thấy số lượng gửi và giá.', 'normal', 502),
  ('interco.close', 'Kho', 'Đóng thiếu và hủy phiếu liên khách sạn', 'Đưa phần hàng nhận thiếu về kho đi, hủy phiếu chưa gửi.', 'sensitive', 503),
  ('interco.view', 'Kho', 'Xem điều chuyển và công nợ nội bộ', 'Xem phiếu điều chuyển liên khách sạn và báo cáo công nợ nội bộ giữa các pháp nhân.', 'sensitive', 504)
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_code)
select r.id, g.code
from public.roles r
join (values
  ('storekeeper', 'interco.send'), ('outlet_head', 'interco.send'), ('purchaser', 'interco.send'),
  ('gm', 'interco.approve'), ('sm_manager', 'interco.approve'), ('cost_controller', 'interco.approve'),
  ('receiver', 'interco.receive'), ('storekeeper', 'interco.receive'),
  ('gm', 'interco.close'), ('sm_manager', 'interco.close'),
  ('owner', 'interco.view'), ('sm_owner', 'interco.view'), ('chief_accountant', 'interco.view'),
  ('cost_controller', 'interco.view'), ('internal_audit', 'interco.view'), ('gm', 'interco.view'), ('sm_manager', 'interco.view')
) as g(role_code, code) on g.role_code = r.code
where r.is_system
on conflict do nothing;

create table if not exists public.interco_transfers (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  doc_no text not null,
  from_property_id uuid not null references public.properties(id),
  from_legal_entity_id uuid not null references public.legal_entities(id),
  from_warehouse_id uuid not null references public.warehouses(id),
  to_property_id uuid not null references public.properties(id),
  to_legal_entity_id uuid not null references public.legal_entities(id),
  to_warehouse_id uuid not null references public.warehouses(id),
  business_date date not null,
  status text not null default 'draft' check (status in
    ('draft', 'pending_approval', 'approved', 'in_transit', 'received', 'short_pending', 'closed_short', 'cancelled')),
  markup_pct numeric(7,4) not null default 0 check (markup_pct >= 0 and markup_pct <= 100),
  note text check (note is null or char_length(note) <= 300),
  reject_reason text,
  cancel_reason text,
  close_reason text,
  approved_by uuid references auth.users(id),
  approved_at timestamptz,
  sent_by uuid references auth.users(id),
  sent_at timestamptz,
  received_by uuid references auth.users(id),
  received_at timestamptz,
  closed_by uuid references auth.users(id),
  closed_at timestamptz,
  created_by uuid not null references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (from_legal_entity_id, doc_no),
  check (from_legal_entity_id <> to_legal_entity_id),
  check (from_property_id <> to_property_id)
);
create index if not exists interco_transfers_from_idx on public.interco_transfers (from_property_id, status);
create index if not exists interco_transfers_to_idx on public.interco_transfers (to_property_id, status);

create table if not exists public.interco_transfer_lines (
  id uuid primary key default gen_random_uuid(),
  transfer_id uuid not null references public.interco_transfers(id) on delete cascade,
  org_id uuid not null references public.organizations(id) on delete cascade,
  item_id uuid not null references public.items(id),
  lot_id uuid references public.lots(id),
  qty_stock numeric(18,4) not null check (qty_stock > 0),
  sent_qty numeric(18,4) not null default 0 check (sent_qty >= 0),
  unit_cost numeric(18,4) check (unit_cost is null or unit_cost >= 0),
  unit_price numeric(18,4) check (unit_price is null or unit_price >= 0),
  received_qty numeric(18,4) check (received_qty is null or received_qty >= 0),
  created_at timestamptz not null default now(),
  unique (transfer_id, item_id)
);

create table if not exists public.interco_ledger (
  id bigint generated always as identity primary key,
  org_id uuid not null references public.organizations(id),
  legal_entity_id uuid not null references public.legal_entities(id),
  counterparty_entity_id uuid not null references public.legal_entities(id),
  transfer_id uuid not null references public.interco_transfers(id),
  direction text not null check (direction in ('receivable', 'payable')),
  amount numeric(18,2) not null check (amount > 0),
  entry_date date not null,
  due_date date not null,
  created_at timestamptz not null default now(),
  check (legal_entity_id <> counterparty_entity_id)
);
create index if not exists interco_ledger_entity_idx on public.interco_ledger (legal_entity_id, counterparty_entity_id);
drop trigger if exists trg_interco_ledger_immutable on public.interco_ledger;
create trigger trg_interco_ledger_immutable before update or delete on public.interco_ledger
  for each row execute function public.forbid_mutation();

alter table public.interco_transfers enable row level security;
alter table public.interco_transfer_lines enable row level security;
alter table public.interco_ledger enable row level security;

-- Phiếu: thấy được từ cả hai phía; dòng (có số lượng/giá): CHỈ phía gửi; sổ nợ: phía có interco.view của pháp nhân đó.
drop policy if exists interco_transfers_select on public.interco_transfers;
create policy interco_transfers_select on public.interco_transfers for select to authenticated
  using (
    (from_property_id in (select public.my_property_ids()) and (
        (select public.has_perm(from_property_id, 'interco.send')) or (select public.has_perm(from_property_id, 'interco.approve'))
        or (select public.has_perm(from_property_id, 'interco.close')) or (select public.has_perm(from_property_id, 'interco.view'))))
    or (to_property_id in (select public.my_property_ids()) and (
        (select public.has_perm(to_property_id, 'interco.receive')) or (select public.has_perm(to_property_id, 'interco.view'))))
  );
drop policy if exists interco_transfer_lines_select on public.interco_transfer_lines;
create policy interco_transfer_lines_select on public.interco_transfer_lines for select to authenticated
  using (exists (
    select 1 from public.interco_transfers t
    where t.id = interco_transfer_lines.transfer_id
      and t.from_property_id in (select public.my_property_ids())
      and ((select public.has_perm(t.from_property_id, 'interco.send')) or (select public.has_perm(t.from_property_id, 'interco.approve'))
        or (select public.has_perm(t.from_property_id, 'interco.close')) or (select public.has_perm(t.from_property_id, 'interco.view')))));
drop policy if exists interco_ledger_select on public.interco_ledger;
create policy interco_ledger_select on public.interco_ledger for select to authenticated
  using (exists (
    select 1 from public.properties p
    where p.legal_entity_id = interco_ledger.legal_entity_id
      and p.id in (select public.my_property_ids())
      and (select public.has_perm(p.id, 'interco.view'))));
revoke all on public.interco_transfers, public.interco_transfer_lines, public.interco_ledger from anon, authenticated;
grant select on public.interco_transfers, public.interco_transfer_lines, public.interco_ledger to authenticated;

do $$
declare t text;
begin
  foreach t in array array['interco_transfers', 'interco_transfer_lines'] loop
    execute format('drop trigger if exists %I on public.%I', 'trg_' || t || '_audit', t);
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public.audit_trigger()', 'trg_' || t || '_audit', t);
  end loop;
end $$;
drop trigger if exists trg_interco_transfers_updated_at on public.interco_transfers;
create trigger trg_interco_transfers_updated_at before update on public.interco_transfers
  for each row execute function public.set_updated_at();

-- Ngưỡng cần duyệt trước khi gửi (đ). Đặt tập trung để sau này chuyển sang cấu hình.
create or replace function public._interco_threshold() returns numeric
language sql immutable as $$ select 5000000::numeric $$;
revoke all on function public._interco_threshold() from public, anon, authenticated;

create or replace function public._interco_today() returns date
language sql stable as $$ select (now() at time zone 'Asia/Ho_Chi_Minh')::date $$;
revoke all on function public._interco_today() from public, anon, authenticated;

-- Lập / sửa nháp. p_transfer: {id?, from_warehouse_id, to_warehouse_id, note, lines:[{item_id, qty_stock, lot_id?}]}
create or replace function public.interco_save_draft(p_transfer jsonb)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_id uuid := nullif(p_transfer ->> 'id', '')::uuid;
  v_from_wh uuid := nullif(p_transfer ->> 'from_warehouse_id', '')::uuid;
  v_to_wh uuid := nullif(p_transfer ->> 'to_warehouse_id', '')::uuid;
  v_fp public.properties%rowtype;
  v_tp public.properties%rowtype;
  v_fw public.warehouses%rowtype;
  v_tw public.warehouses%rowtype;
  v_tr public.interco_transfers%rowtype;
  v_line jsonb;
  v_item public.items%rowtype;
  v_qty numeric(18,4);
  v_lot uuid;
  v_seen uuid[] := '{}';
  v_n integer := 0;
begin
  if v_from_wh is null or v_to_wh is null or jsonb_typeof(coalesce(p_transfer -> 'lines', '[]'::jsonb)) <> 'array' then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  select * into v_fw from public.warehouses where id = v_from_wh;
  select * into v_tw from public.warehouses where id = v_to_wh;
  if v_fw.id is null or v_tw.id is null then raise exception 'ERR_INVALID_VALUE'; end if;
  select * into v_fp from public.properties where id = v_fw.property_id;
  select * into v_tp from public.properties where id = v_tw.property_id;
  perform public.require_perm(v_fp.id, 'interco.send', v_from_wh);
  if v_fp.org_id <> v_tp.org_id then raise exception 'ERR_INTERCO_OTHER_ORG'; end if;
  if v_fp.legal_entity_id = v_tp.legal_entity_id then raise exception 'ERR_INTERCO_SAME_ENTITY'; end if;
  if v_fw.kind not in ('main', 'outlet') or v_tw.kind not in ('main', 'outlet') then raise exception 'ERR_INVALID_VALUE'; end if;
  perform public._inventory_transit_wh(v_fp.id);

  if v_id is null then
    insert into public.interco_transfers (org_id, doc_no, from_property_id, from_legal_entity_id, from_warehouse_id,
      to_property_id, to_legal_entity_id, to_warehouse_id, business_date, note, created_by)
    values (v_fp.org_id, public.next_doc_no(v_fp.legal_entity_id, 'ICT', public._interco_today()), v_fp.id, v_fp.legal_entity_id, v_from_wh,
      v_tp.id, v_tp.legal_entity_id, v_to_wh, public._interco_today(), nullif(btrim(p_transfer ->> 'note'), ''), auth.uid())
    returning * into v_tr;
  else
    select * into v_tr from public.interco_transfers where id = v_id for update;
    if not found or v_tr.from_property_id <> v_fp.id or v_tr.status <> 'draft' then raise exception 'ERR_INVALID_STATUS'; end if;
    if v_tr.created_by <> auth.uid() then
      raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:interco.send';
    end if;
    update public.interco_transfers
       set to_property_id = v_tp.id, to_legal_entity_id = v_tp.legal_entity_id, to_warehouse_id = v_to_wh,
           from_warehouse_id = v_from_wh, note = nullif(btrim(p_transfer ->> 'note'), '')
     where id = v_id returning * into v_tr;
    delete from public.interco_transfer_lines where transfer_id = v_id;
  end if;

  for v_line in select * from jsonb_array_elements(coalesce(p_transfer -> 'lines', '[]'::jsonb)) loop
    select * into v_item from public.items where id = nullif(v_line ->> 'item_id', '')::uuid and org_id = v_fp.org_id and status = 'active';
    if not found then raise exception 'ERR_INVALID_VALUE'; end if;
    v_qty := (v_line ->> 'qty_stock')::numeric(18,4);
    if v_qty is null or v_qty <= 0 or v_item.id = any (v_seen) then raise exception 'ERR_INVALID_VALUE'; end if;
    v_lot := nullif(v_line ->> 'lot_id', '')::uuid;
    if v_item.track_lot then
      if v_lot is null or not exists (select 1 from public.lots l where l.id = v_lot and l.property_id = v_fp.id and l.item_id = v_item.id) then
        raise exception 'ERR_INVALID_VALUE';
      end if;
    elsif v_lot is not null then
      raise exception 'ERR_INVALID_VALUE';
    end if;
    v_seen := v_seen || v_item.id;
    insert into public.interco_transfer_lines (transfer_id, org_id, item_id, lot_id, qty_stock)
    values (v_tr.id, v_fp.org_id, v_item.id, v_lot, v_qty);
    v_n := v_n + 1;
  end loop;
  return jsonb_build_object('ok', true, 'id', v_tr.id, 'doc_no', v_tr.doc_no, 'lines', v_n, 'status', 'draft');
end;
$$;
revoke all on function public.interco_save_draft(jsonb) from public, anon, authenticated;
grant execute on function public.interco_save_draft(jsonb) to authenticated;

-- Gửi duyệt: giá trị ước tính (số lượng × giá vốn bình quân hiện tại) ≥ ngưỡng thì chờ duyệt, ngược lại duyệt sẵn.
create or replace function public.interco_submit(p_id uuid)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_tr public.interco_transfers%rowtype;
  v_value numeric;
  v_status text;
begin
  select * into v_tr from public.interco_transfers where id = p_id for update;
  if not found then raise exception 'ERR_INTERCO_NOT_FOUND'; end if;
  perform public.require_perm(v_tr.from_property_id, 'interco.send', v_tr.from_warehouse_id);
  if v_tr.status <> 'draft' then raise exception 'ERR_INVALID_STATUS'; end if;
  if not exists (select 1 from public.interco_transfer_lines where transfer_id = p_id) then raise exception 'ERR_INVALID_VALUE'; end if;
  select coalesce(sum(l.qty_stock * coalesce(ic.avg_cost, 0)), 0) into v_value
  from public.interco_transfer_lines l
  left join public.item_costs ic on ic.legal_entity_id = v_tr.from_legal_entity_id and ic.item_id = l.item_id
  where l.transfer_id = p_id;
  v_status := case when v_value >= public._interco_threshold() then 'pending_approval' else 'approved' end;
  update public.interco_transfers set status = v_status, reject_reason = null,
    approved_by = case when v_status = 'approved' then auth.uid() end,
    approved_at = case when v_status = 'approved' then now() end
   where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id, 'status', v_status, 'est_value', round(v_value, 2));
end;
$$;
revoke all on function public.interco_submit(uuid) from public, anon, authenticated;
grant execute on function public.interco_submit(uuid) to authenticated;

create or replace function public.interco_approve(p_id uuid)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare v_tr public.interco_transfers%rowtype;
begin
  select * into v_tr from public.interco_transfers where id = p_id for update;
  if not found then raise exception 'ERR_INTERCO_NOT_FOUND'; end if;
  perform public.require_perm(v_tr.from_property_id, 'interco.approve');
  if v_tr.status <> 'pending_approval' then raise exception 'ERR_INVALID_STATUS'; end if;
  if v_tr.created_by = auth.uid() then perform public._sod_check(v_tr.from_property_id, 'SOD_INTERCO_SEND'); end if;
  update public.interco_transfers set status = 'approved', approved_by = auth.uid(), approved_at = now() where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id, 'status', 'approved');
end;
$$;
revoke all on function public.interco_approve(uuid) from public, anon, authenticated;
grant execute on function public.interco_approve(uuid) to authenticated;

create or replace function public.interco_reject(p_id uuid, p_reason text)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare v_tr public.interco_transfers%rowtype;
begin
  select * into v_tr from public.interco_transfers where id = p_id for update;
  if not found then raise exception 'ERR_INTERCO_NOT_FOUND'; end if;
  perform public.require_perm(v_tr.from_property_id, 'interco.approve');
  if p_reason is null or char_length(btrim(p_reason)) < 3 then raise exception 'ERR_REASON_REQUIRED'; end if;
  if v_tr.status <> 'pending_approval' then raise exception 'ERR_INVALID_STATUS'; end if;
  update public.interco_transfers set status = 'draft', reject_reason = btrim(p_reason) where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id, 'status', 'draft');
end;
$$;
revoke all on function public.interco_reject(uuid, text) from public, anon, authenticated;
grant execute on function public.interco_reject(uuid, text) to authenticated;

-- Gửi hàng: xuất khỏi kho đi sang kho trung chuyển của KHÁCH SẠN ĐI (hàng vẫn thuộc pháp nhân đi); chốt giá vốn và giá chuyển.
create or replace function public.interco_send(p_id uuid)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_tr public.interco_transfers%rowtype;
  v_line public.interco_transfer_lines%rowtype;
  v_transit uuid;
  v_cost numeric(18,4);
  v_date date := public._interco_today();
begin
  select * into v_tr from public.interco_transfers where id = p_id for update;
  if not found then raise exception 'ERR_INTERCO_NOT_FOUND'; end if;
  perform public.require_perm(v_tr.from_property_id, 'interco.send', v_tr.from_warehouse_id);
  if v_tr.status <> 'approved' then raise exception 'ERR_INVALID_STATUS'; end if;
  v_transit := public._inventory_transit_wh(v_tr.from_property_id);
  perform set_config('app.inventory_guard_bypass', 'on', true);
  for v_line in select * from public.interco_transfer_lines where transfer_id = p_id order by created_at, id loop
    select coalesce(ic.avg_cost, 0) into v_cost
    from (select 1) x left join public.item_costs ic on ic.legal_entity_id = v_tr.from_legal_entity_id and ic.item_id = v_line.item_id;
    perform public._post_move(v_tr.from_legal_entity_id, v_tr.from_property_id, v_tr.from_warehouse_id, v_line.item_id, v_line.lot_id,
      'transfer_out', -v_line.qty_stock, null, v_date, 'interco', p_id, v_line.id);
    perform public._post_move(v_tr.from_legal_entity_id, v_tr.from_property_id, v_transit, v_line.item_id, v_line.lot_id,
      'transfer_in', v_line.qty_stock, null, v_date, 'interco', p_id, v_line.id);
    update public.interco_transfer_lines
       set sent_qty = qty_stock, unit_cost = v_cost,
           unit_price = round(v_cost * (1 + v_tr.markup_pct / 100), 4)
     where id = v_line.id;
  end loop;
  update public.interco_transfers set status = 'in_transit', sent_by = auth.uid(), sent_at = now(), business_date = v_date where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id, 'status', 'in_transit');
end;
$$;
revoke all on function public.interco_send(uuid) from public, anon, authenticated;
grant execute on function public.interco_send(uuid) to authenticated;

-- Nhận MÙ: p_lines = [{line_id, qty_received}] phải đủ MỌI dòng. Pháp nhân đi ghi interco_out theo giá vốn đã chốt,
-- pháp nhân nhận ghi interco_in theo giá chuyển; sinh công nợ nội bộ theo số thực nhận.
create or replace function public.interco_receive(p_id uuid, p_lines jsonb)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_tr public.interco_transfers%rowtype;
  v_line public.interco_transfer_lines%rowtype;
  v_entry jsonb;
  v_transit uuid;
  v_recv numeric(18,4);
  v_date date := public._interco_today();
  v_lot_no text;
  v_lot_exp date;
  v_dest_lot uuid;
  v_total numeric(18,2) := 0;
  v_short boolean := false;
  v_count integer;
  v_seen uuid[] := '{}';
begin
  select * into v_tr from public.interco_transfers where id = p_id for update;
  if not found then raise exception 'ERR_INTERCO_NOT_FOUND'; end if;
  perform public.require_perm(v_tr.to_property_id, 'interco.receive', v_tr.to_warehouse_id);
  if v_tr.status <> 'in_transit' then raise exception 'ERR_INVALID_STATUS'; end if;
  if jsonb_typeof(coalesce(p_lines, '[]'::jsonb)) <> 'array' then raise exception 'ERR_INVALID_VALUE'; end if;
  select count(*) into v_count from public.interco_transfer_lines where transfer_id = p_id;
  if jsonb_array_length(coalesce(p_lines, '[]'::jsonb)) <> v_count then raise exception 'ERR_INVALID_VALUE'; end if;
  v_transit := public._inventory_transit_wh(v_tr.from_property_id);
  perform set_config('app.inventory_guard_bypass', 'on', true);

  for v_entry in select * from jsonb_array_elements(p_lines) loop
    select * into v_line from public.interco_transfer_lines
     where id = nullif(v_entry ->> 'line_id', '')::uuid and transfer_id = p_id for update;
    if not found or v_line.id = any (v_seen) then raise exception 'ERR_INVALID_VALUE'; end if;
    v_seen := v_seen || v_line.id;
    v_recv := (v_entry ->> 'qty_received')::numeric(18,4);
    if v_recv is null or v_recv < 0 then raise exception 'ERR_INVALID_VALUE'; end if;
    if v_recv > v_line.sent_qty then raise exception 'ERR_INTERCO_OVER_RECEIVED'; end if;
    if v_recv < v_line.sent_qty then v_short := true; end if;

    if v_recv > 0 then
      perform public._post_move(v_tr.from_legal_entity_id, v_tr.from_property_id, v_transit, v_line.item_id, v_line.lot_id,
        'interco_out', -v_recv, v_line.unit_cost, v_date, 'interco', p_id, v_line.id);
      v_dest_lot := null;
      if v_line.lot_id is not null then
        select l.lot_no, l.expiry_date into v_lot_no, v_lot_exp from public.lots l where l.id = v_line.lot_id;
        insert into public.lots (org_id, property_id, item_id, lot_no, expiry_date)
        values (v_tr.org_id, v_tr.to_property_id, v_line.item_id, v_lot_no, v_lot_exp)
        on conflict (property_id, item_id, lot_no) do update set updated_at = now()
        returning id into v_dest_lot;
      end if;
      perform public._post_move(v_tr.to_legal_entity_id, v_tr.to_property_id, v_tr.to_warehouse_id, v_line.item_id, v_dest_lot,
        'interco_in', v_recv, v_line.unit_price, v_date, 'interco', p_id, v_line.id);
      v_total := v_total + round(v_recv * v_line.unit_price, 2);
    end if;
    update public.interco_transfer_lines set received_qty = v_recv where id = v_line.id;
  end loop;

  if v_total > 0 then
    insert into public.interco_ledger (org_id, legal_entity_id, counterparty_entity_id, transfer_id, direction, amount, entry_date, due_date)
    values (v_tr.org_id, v_tr.from_legal_entity_id, v_tr.to_legal_entity_id, p_id, 'receivable', v_total, v_date, v_date + 30),
           (v_tr.org_id, v_tr.to_legal_entity_id, v_tr.from_legal_entity_id, p_id, 'payable', v_total, v_date, v_date + 30);
  end if;
  update public.interco_transfers
     set status = case when v_short then 'short_pending' else 'received' end, received_by = auth.uid(), received_at = now()
   where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id, 'status', case when v_short then 'short_pending' else 'received' end);
end;
$$;
revoke all on function public.interco_receive(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.interco_receive(uuid, jsonb) to authenticated;

-- Đóng thiếu: phần chưa nhận ở kho trung chuyển của khách sạn đi quay về kho đi (không ghi công nợ).
create or replace function public.interco_close_short(p_id uuid, p_reason text)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_tr public.interco_transfers%rowtype;
  v_line public.interco_transfer_lines%rowtype;
  v_transit uuid;
  v_rem numeric(18,4);
  v_date date := public._interco_today();
begin
  select * into v_tr from public.interco_transfers where id = p_id for update;
  if not found then raise exception 'ERR_INTERCO_NOT_FOUND'; end if;
  perform public.require_perm(v_tr.from_property_id, 'interco.close');
  if p_reason is null or char_length(btrim(p_reason)) < 3 then raise exception 'ERR_REASON_REQUIRED'; end if;
  if v_tr.status <> 'short_pending' then raise exception 'ERR_INVALID_STATUS'; end if;
  v_transit := public._inventory_transit_wh(v_tr.from_property_id);
  perform set_config('app.inventory_guard_bypass', 'on', true);
  for v_line in select * from public.interco_transfer_lines where transfer_id = p_id loop
    v_rem := v_line.sent_qty - coalesce(v_line.received_qty, 0);
    if v_rem > 0 then
      perform public._post_move(v_tr.from_legal_entity_id, v_tr.from_property_id, v_transit, v_line.item_id, v_line.lot_id,
        'transfer_out', -v_rem, null, v_date, 'interco', p_id, v_line.id);
      perform public._post_move(v_tr.from_legal_entity_id, v_tr.from_property_id, v_tr.from_warehouse_id, v_line.item_id, v_line.lot_id,
        'transfer_in', v_rem, null, v_date, 'interco', p_id, v_line.id);
    end if;
  end loop;
  update public.interco_transfers set status = 'closed_short', close_reason = btrim(p_reason), closed_by = auth.uid(), closed_at = now() where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id, 'status', 'closed_short');
end;
$$;
revoke all on function public.interco_close_short(uuid, text) from public, anon, authenticated;
grant execute on function public.interco_close_short(uuid, text) to authenticated;

create or replace function public.interco_cancel(p_id uuid, p_reason text)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare v_tr public.interco_transfers%rowtype;
begin
  select * into v_tr from public.interco_transfers where id = p_id for update;
  if not found then raise exception 'ERR_INTERCO_NOT_FOUND'; end if;
  if not public.has_perm(v_tr.from_property_id, 'interco.close') then
    perform public.require_perm(v_tr.from_property_id, 'interco.send', v_tr.from_warehouse_id);
    if v_tr.created_by <> auth.uid() then
      raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:interco.close';
    end if;
  end if;
  if p_reason is null or char_length(btrim(p_reason)) < 3 then raise exception 'ERR_REASON_REQUIRED'; end if;
  if v_tr.status not in ('draft', 'pending_approval', 'approved') then raise exception 'ERR_INVALID_STATUS'; end if;
  update public.interco_transfers set status = 'cancelled', cancel_reason = btrim(p_reason) where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id, 'status', 'cancelled');
end;
$$;
revoke all on function public.interco_cancel(uuid, text) from public, anon, authenticated;
grant execute on function public.interco_cancel(uuid, text) to authenticated;

-- Chi tiết. Phía NHẬN thuần (không có quyền phía gửi) bị MÙ: không thấy số lượng gửi, giá vốn, giá chuyển cho đến khi phiếu nhận xong.
-- Phía GỬI không thấy số bên nhận đếm cho đến khi bên nhận nộp.
create or replace function public.interco_get(p_id uuid)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_tr public.interco_transfers%rowtype;
  v_src boolean;
  v_dst boolean;
  v_done boolean;
  v_blind boolean;
  v_hide_recv boolean;
begin
  select * into v_tr from public.interco_transfers where id = p_id;
  if not found then raise exception 'ERR_INTERCO_NOT_FOUND'; end if;
  v_src := public.has_perm(v_tr.from_property_id, 'interco.send') or public.has_perm(v_tr.from_property_id, 'interco.approve')
    or public.has_perm(v_tr.from_property_id, 'interco.close') or public.has_perm(v_tr.from_property_id, 'interco.view');
  v_dst := public.has_perm(v_tr.to_property_id, 'interco.receive') or public.has_perm(v_tr.to_property_id, 'interco.view');
  if not v_src and not v_dst then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:interco.view';
  end if;
  v_done := v_tr.status in ('received', 'short_pending', 'closed_short');
  v_blind := not v_src and not v_done;
  v_hide_recv := not v_dst and not v_done;
  return jsonb_build_object('ok', true,
    'transfer', jsonb_build_object('id', v_tr.id, 'doc_no', v_tr.doc_no, 'status', v_tr.status, 'business_date', v_tr.business_date,
      'from_property_id', v_tr.from_property_id, 'to_property_id', v_tr.to_property_id,
      'from_property', (select name from public.properties where id = v_tr.from_property_id),
      'to_property', (select name from public.properties where id = v_tr.to_property_id),
      'from_warehouse', (select name from public.warehouses where id = v_tr.from_warehouse_id),
      'to_warehouse', (select name from public.warehouses where id = v_tr.to_warehouse_id),
      'note', v_tr.note, 'reject_reason', v_tr.reject_reason, 'cancel_reason', v_tr.cancel_reason, 'close_reason', v_tr.close_reason,
      'created_by', v_tr.created_by, 'created_by_name', (select full_name from public.profiles where id = v_tr.created_by)),
    'can_send', public.has_perm(v_tr.from_property_id, 'interco.send', v_tr.from_warehouse_id),
    'can_approve', public.has_perm(v_tr.from_property_id, 'interco.approve'),
    'can_close', public.has_perm(v_tr.from_property_id, 'interco.close'),
    'can_receive', public.has_perm(v_tr.to_property_id, 'interco.receive', v_tr.to_warehouse_id),
    'blind', v_blind,
    'lines', coalesce((select jsonb_agg(jsonb_build_object(
        'id', l.id, 'item_id', l.item_id, 'code', i.code, 'name', i.name, 'uom', i.stock_uom,
        'lot_no', lt.lot_no, 'expiry_date', lt.expiry_date,
        'qty_stock', case when v_blind then null else l.qty_stock end,
        'sent_qty', case when v_blind then null else l.sent_qty end,
        'unit_cost', case when v_blind or not v_src then null else l.unit_cost end,
        'unit_price', case when v_blind then null else l.unit_price end,
        'received_qty', case when v_hide_recv then null else l.received_qty end
      ) order by i.name)
      from public.interco_transfer_lines l
      join public.items i on i.id = l.item_id
      left join public.lots lt on lt.id = l.lot_id
      where l.transfer_id = p_id), '[]'::jsonb));
end;
$$;
revoke all on function public.interco_get(uuid) from public, anon, authenticated;
grant execute on function public.interco_get(uuid) to authenticated;

-- Danh sách theo khách sạn đang xem: out = phiếu đi, in = phiếu đến.
create or replace function public.interco_list(p_property uuid, p_direction text default 'out')
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_out boolean := p_direction = 'out';
begin
  if p_direction not in ('out', 'in') then raise exception 'ERR_INVALID_VALUE'; end if;
  if v_out then
    if not (public.has_perm(p_property, 'interco.send') or public.has_perm(p_property, 'interco.approve')
      or public.has_perm(p_property, 'interco.close') or public.has_perm(p_property, 'interco.view')) then
      raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:interco.view';
    end if;
  elsif not (public.has_perm(p_property, 'interco.receive') or public.has_perm(p_property, 'interco.view')) then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:interco.receive';
  end if;
  return jsonb_build_object('ok', true, 'direction', p_direction, 'rows', coalesce((select jsonb_agg(jsonb_build_object(
      'id', t.id, 'doc_no', t.doc_no, 'status', t.status, 'business_date', t.business_date,
      'from_property', fp.name, 'to_property', tp.name,
      'lines', (select count(*) from public.interco_transfer_lines l where l.transfer_id = t.id),
      'created_by_name', pr.full_name) order by t.created_at desc)
    from public.interco_transfers t
    join public.properties fp on fp.id = t.from_property_id
    join public.properties tp on tp.id = t.to_property_id
    left join public.profiles pr on pr.id = t.created_by
    where (v_out and t.from_property_id = p_property) or (not v_out and t.to_property_id = p_property
      and t.status in ('in_transit', 'received', 'short_pending', 'closed_short'))), '[]'::jsonb));
end;
$$;
revoke all on function public.interco_list(uuid, text) from public, anon, authenticated;
grant execute on function public.interco_list(uuid, text) to authenticated;

-- Công nợ nội bộ của pháp nhân (theo khách sạn đang xem) với từng pháp nhân đối tác.
create or replace function public.interco_ledger_report(p_property uuid, p_from date, p_to date)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare v_entity uuid;
begin
  perform public.require_perm(p_property, 'interco.view');
  if p_from is null or p_to is null or p_from > p_to or p_to - p_from > 366 then raise exception 'ERR_INVALID_VALUE'; end if;
  select legal_entity_id into v_entity from public.properties where id = p_property;
  return jsonb_build_object('ok', true, 'from', p_from, 'to', p_to,
    'pairs', coalesce((select jsonb_agg(jsonb_build_object(
        'counterparty_entity_id', x.cp, 'counterparty', le.name,
        'receivable', x.rec, 'payable', x.pay, 'net', x.rec - x.pay) order by le.name)
      from (select counterparty_entity_id as cp,
          coalesce(sum(amount) filter (where direction = 'receivable'), 0) as rec,
          coalesce(sum(amount) filter (where direction = 'payable'), 0) as pay
        from public.interco_ledger where legal_entity_id = v_entity and entry_date between p_from and p_to
        group by counterparty_entity_id) x
      join public.legal_entities le on le.id = x.cp), '[]'::jsonb),
    'docs', coalesce((select jsonb_agg(jsonb_build_object(
        'transfer_id', g.transfer_id, 'doc_no', t.doc_no, 'direction', g.direction, 'amount', g.amount,
        'entry_date', g.entry_date, 'due_date', g.due_date, 'counterparty', le.name) order by g.entry_date desc, g.id desc)
      from public.interco_ledger g
      join public.interco_transfers t on t.id = g.transfer_id
      join public.legal_entities le on le.id = g.counterparty_entity_id
      where g.legal_entity_id = v_entity and g.entry_date between p_from and p_to), '[]'::jsonb));
end;
$$;
revoke all on function public.interco_ledger_report(uuid, date, date) from public, anon, authenticated;
grant execute on function public.interco_ledger_report(uuid, date, date) to authenticated;

-- Danh sách khách sạn nhận (cùng tổ chức, KHÁC pháp nhân) và kho nhận hợp lệ, để lập phiếu.
create or replace function public.interco_destinations(p_property uuid)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare v_p public.properties%rowtype;
begin
  perform public.require_perm(p_property, 'interco.send');
  select * into v_p from public.properties where id = p_property;
  return jsonb_build_object('ok', true, 'properties', coalesce((select jsonb_agg(jsonb_build_object(
      'property_id', q.id, 'name', q.name, 'code', q.code,
      'warehouses', (select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'name', w.name) order by w.name), '[]'::jsonb)
        from public.warehouses w where w.property_id = q.id and w.kind in ('main', 'outlet'))
    ) order by q.name)
    from public.properties q
    where q.org_id = v_p.org_id and q.legal_entity_id <> v_p.legal_entity_id), '[]'::jsonb));
end;
$$;
revoke all on function public.interco_destinations(uuid) from public, anon, authenticated;
grant execute on function public.interco_destinations(uuid) to authenticated;

-- Hàng đang có ở kho gửi (kèm lô còn tồn) để chọn khi lập phiếu. Chỉ người có interco.send tại kho đó.
create or replace function public.interco_stock(p_warehouse uuid)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare v_w public.warehouses%rowtype;
begin
  select * into v_w from public.warehouses where id = p_warehouse;
  if not found then raise exception 'ERR_INVALID_VALUE'; end if;
  perform public.require_perm(v_w.property_id, 'interco.send', p_warehouse);
  return jsonb_build_object('ok', true, 'items', coalesce((select jsonb_agg(jsonb_build_object(
      'item_id', i.id, 'code', i.code, 'name', i.name, 'uom', i.stock_uom, 'track_lot', i.track_lot, 'qty', x.qty,
      'lots', (select coalesce(jsonb_agg(jsonb_build_object('lot_id', sb.lot_id, 'lot_no', lt.lot_no, 'expiry_date', lt.expiry_date, 'qty', sb.qty)
          order by lt.expiry_date nulls last), '[]'::jsonb)
        from public.stock_balances sb join public.lots lt on lt.id = sb.lot_id
        where sb.warehouse_id = p_warehouse and sb.item_id = i.id and sb.qty > 0)
    ) order by i.name)
    from (select item_id, sum(qty) as qty from public.stock_balances where warehouse_id = p_warehouse and qty > 0 group by item_id) x
    join public.items i on i.id = x.item_id and i.status = 'active'), '[]'::jsonb));
end;
$$;
revoke all on function public.interco_stock(uuid) from public, anon, authenticated;
grant execute on function public.interco_stock(uuid) to authenticated;
