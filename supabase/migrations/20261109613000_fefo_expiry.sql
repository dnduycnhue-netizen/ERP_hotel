-- ===========================================================================
-- Q326 — FEFO + hàng sắp hết hạn (M05b)
-- Chỉ ĐỌC: báo cáo lô sắp/đã hết hạn theo kho và gợi ý xuất theo FEFO
-- (hết hạn trước, xuất trước). Không đổi tồn kho, không mã quyền mới:
-- dùng `stock.view_qty` (thủ kho mù giá vẫn thấy số lượng).
-- ===========================================================================

create or replace function public.stock_expiry_report(
  p_property_id uuid,
  p_days integer default 30,
  p_warehouse_id uuid default null
)
returns jsonb
language plpgsql stable security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_rows jsonb;
  v_expired integer;
  v_near integer;
begin
  perform public.require_perm(p_property_id, 'stock.view_qty');

  if p_days is null or p_days < 1 or p_days > 365 then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  if p_warehouse_id is not null and not exists (
    select 1 from public.warehouses
    where id = p_warehouse_id and property_id = p_property_id) then
    raise exception 'ERR_INVALID_VALUE';
  end if;

  with base as (
    select sb.warehouse_id, w.code as warehouse_code, w.name as warehouse_name,
      sb.item_id, i.code as item_code, i.name as item_name,
      i.stock_uom as uom, sb.lot_id, l.lot_no, l.expiry_date, sb.qty,
      (l.expiry_date - v_today) as days_left
    from public.stock_balances sb
    join public.lots l on l.id = sb.lot_id
    join public.items i on i.id = sb.item_id
    join public.warehouses w on w.id = sb.warehouse_id
    where sb.property_id = p_property_id
      and sb.qty > 0
      and l.expiry_date is not null
      and l.expiry_date <= v_today + p_days
      and (p_warehouse_id is null or sb.warehouse_id = p_warehouse_id)
      and public.has_perm(p_property_id, 'stock.view_qty', sb.warehouse_id)
  ),
  ranked as (
    select b.*,
      case when b.days_left < 0 then 'expired' else 'near' end as status,
      (b.days_left >= 0 and row_number() over (
        partition by b.warehouse_id, b.item_id
        order by (b.days_left < 0), b.expiry_date, b.lot_no) = 1) as is_next
    from base b
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'warehouse_id', warehouse_id,
      'warehouse_name', warehouse_name,
      'item_id', item_id,
      'item_code', item_code,
      'item_name', item_name,
      'uom', uom,
      'lot_id', lot_id,
      'lot_no', lot_no,
      'expiry_date', expiry_date,
      'days_left', days_left,
      'qty', qty,
      'status', status,
      'is_next', is_next
    ) order by expiry_date, warehouse_name, item_name, lot_no), '[]'::jsonb),
    count(*) filter (where status = 'expired')::integer,
    count(*) filter (where status = 'near')::integer
  into v_rows, v_expired, v_near
  from ranked;

  return jsonb_build_object(
    'ok', true, 'days', p_days, 'today', v_today,
    'expired_count', v_expired, 'near_count', v_near, 'rows', v_rows
  );
end;
$$;

revoke all on function public.stock_expiry_report(uuid, integer, uuid)
  from public, anon, authenticated;
grant execute on function public.stock_expiry_report(uuid, integer, uuid)
  to authenticated;

-- ---------------------------------------------------------------------------
-- Gợi ý xuất FEFO cho 1 mặt hàng ở 1 kho: lô hết hạn sớm nhất trước, lô chưa
-- có hạn dùng cuối cùng, BỎ lô đã hết hạn (không nên xuất — xử lý bằng phiếu
-- hủy). Chỉ gợi ý, người xuất vẫn tự chọn lô ở phiếu.
-- ---------------------------------------------------------------------------
create or replace function public.stock_fefo_suggest(
  p_property_id uuid,
  p_warehouse_id uuid,
  p_item_id uuid,
  p_qty numeric
)
returns jsonb
language plpgsql stable security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_lines jsonb := '[]'::jsonb;
  v_left numeric := p_qty;
  v_take numeric;
  v_rec record;
  v_expired numeric;
  v_unlotted numeric;
begin
  perform public.require_perm(p_property_id, 'stock.view_qty');

  if p_qty is null or p_qty <= 0 then raise exception 'ERR_INVALID_VALUE'; end if;
  if not exists (select 1 from public.warehouses
    where id = p_warehouse_id and property_id = p_property_id)
    or not exists (select 1 from public.items i
      join public.properties p on p.org_id = i.org_id
      where i.id = p_item_id and p.id = p_property_id) then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  if not public.has_perm(p_property_id, 'stock.view_qty', p_warehouse_id) then
    raise exception 'ERR_FORBIDDEN:stock.view_qty' using errcode = '42501';
  end if;

  for v_rec in
    select sb.lot_id, l.lot_no, l.expiry_date, sb.qty
    from public.stock_balances sb
    join public.lots l on l.id = sb.lot_id
    where sb.warehouse_id = p_warehouse_id and sb.item_id = p_item_id
      and sb.qty > 0
      and (l.expiry_date is null or l.expiry_date >= v_today)
    order by l.expiry_date nulls last, l.received_at, l.lot_no
  loop
    exit when v_left <= 0;
    v_take := least(v_rec.qty, v_left);
    v_lines := v_lines || jsonb_build_object(
      'lot_id', v_rec.lot_id, 'lot_no', v_rec.lot_no,
      'expiry_date', v_rec.expiry_date,
      'days_left', case when v_rec.expiry_date is null then null
        else v_rec.expiry_date - v_today end,
      'qty_available', v_rec.qty, 'qty_take', v_take);
    v_left := v_left - v_take;
  end loop;

  select coalesce(sum(sb.qty), 0) into v_expired
  from public.stock_balances sb join public.lots l on l.id = sb.lot_id
  where sb.warehouse_id = p_warehouse_id and sb.item_id = p_item_id
    and l.expiry_date < v_today;

  select coalesce(sum(qty), 0) into v_unlotted
  from public.stock_balances
  where warehouse_id = p_warehouse_id and item_id = p_item_id
    and lot_id is null;

  return jsonb_build_object(
    'ok', true,
    'requested', p_qty,
    'suggested', p_qty - v_left,
    'shortage', v_left,
    'expired_qty', v_expired,
    'unlotted_qty', v_unlotted,
    'lines', v_lines
  );
end;
$$;

revoke all on function public.stock_fefo_suggest(uuid, uuid, uuid, numeric)
  from public, anon, authenticated;
grant execute on function public.stock_fefo_suggest(uuid, uuid, uuid, numeric)
  to authenticated;
