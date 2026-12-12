-- Q371: nhan hang lien khach san co khoa chong trung (idempotency).
-- Vi sao: hang cho offline (Q368) gui lai sau khi mat phan hoi; truoc day phai doan theo trang thai phieu,
-- nen so dem cua may nay co the bi bo am tham neu nguoi khac nhan truoc. Nay may gui kem uuid; cung uuid
-- => tra ket qua cu (duplicate), uuid khac tren phieu da nhan => ERR_INVALID_STATUS (job bao loi cho nguoi dung).
alter table public.interco_transfers add column if not exists receive_client_uuid uuid;

-- Doi chu ky: bo ban 2 tham so de khong sinh ham trung ten (PostgREST bi nhap nhang).
drop function if exists public.interco_receive(uuid, jsonb);

create or replace function public.interco_receive(p_id uuid, p_lines jsonb, p_client_uuid uuid default null)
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
  -- Q371: gui lai cung khoa (hang cho offline mat phan hoi) tra ket qua cu, khong ghi so lan hai.
  if p_client_uuid is not null and v_tr.receive_client_uuid = p_client_uuid then
    return jsonb_build_object('ok', true, 'id', p_id, 'status', v_tr.status, 'duplicate', true);
  end if;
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
     set status = case when v_short then 'short_pending' else 'received' end, received_by = auth.uid(), received_at = now(), receive_client_uuid = p_client_uuid
   where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id, 'status', case when v_short then 'short_pending' else 'received' end);
end;
$$;

revoke all on function public.interco_receive(uuid, jsonb, uuid) from public, anon, authenticated;
grant execute on function public.interco_receive(uuid, jsonb, uuid) to authenticated;
