-- ============================================================================
-- Q335 — Biến động giá nhập (M03d)
--   Giá nhập thực tế của từng mặt hàng trong một khoảng ngày: đầu kỳ, cuối kỳ, trung bình,
--   thấp/cao nhất, % tăng, so với kỳ liền trước cùng độ dài, so với giá trần hiện hành.
--   Nguồn: dòng nhập kho `receipt` của sổ cái (stock_moves). Chỉ ĐỌC, quyền stock.view_value.
-- ============================================================================

create or replace function public.price_variance(p_property uuid, p_from date, p_to date)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_days integer;
  v_prev_from date;
  v_prev_to date;
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_rows jsonb;
begin
  perform public.require_perm(p_property, 'stock.view_value');
  if p_from is null or p_to is null or p_from > p_to or p_to - p_from > 365 then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  v_days := p_to - p_from + 1;
  v_prev_to := p_from - 1;
  v_prev_from := p_from - v_days;

  with cur as (
    select m.item_id, m.unit_cost, m.business_date, m.id, m.qty,
      row_number() over (partition by m.item_id order by m.business_date, m.id) as rn_first,
      row_number() over (partition by m.item_id order by m.business_date desc, m.id desc) as rn_last
    from public.stock_moves m
    where m.property_id = p_property and m.move_type = 'receipt' and m.qty > 0
      and m.business_date between p_from and p_to
  ),
  agg as (
    select item_id, count(*) as receipts,
      sum(qty) as qty_total,
      round(sum(unit_cost * qty) / nullif(sum(qty), 0), 4) as avg_price,
      min(unit_cost) as min_price, max(unit_cost) as max_price,
      max(unit_cost) filter (where rn_first = 1) as first_price,
      max(unit_cost) filter (where rn_last = 1) as last_price,
      max(business_date) filter (where rn_last = 1) as last_date
    from cur group by item_id
  ),
  prev as (
    select m.item_id,
      round(sum(m.unit_cost * m.qty) / nullif(sum(m.qty), 0), 4) as prev_avg
    from public.stock_moves m
    where m.property_id = p_property and m.move_type = 'receipt' and m.qty > 0
      and m.business_date between v_prev_from and v_prev_to
    group by m.item_id
  ),
  ceil as (
    select distinct on (cp.item_id, cp.uom) cp.item_id, cp.uom, cp.price
    from public.ceiling_prices cp
    where (cp.property_id is null or cp.property_id = p_property)
      and cp.valid_from <= v_today and cp.valid_to >= v_today
    order by cp.item_id, cp.uom, cp.property_id nulls last, cp.valid_from desc
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'item_id', a.item_id, 'code', i.code, 'name', i.name, 'uom', i.stock_uom,
      'receipts', a.receipts, 'qty_total', a.qty_total,
      'first_price', a.first_price, 'last_price', a.last_price, 'last_date', a.last_date,
      'avg_price', a.avg_price, 'min_price', a.min_price, 'max_price', a.max_price,
      'change_pct', case when a.receipts >= 2 and a.first_price > 0
        then round((a.last_price - a.first_price) / a.first_price * 100, 1) end,
      'prev_avg_price', p.prev_avg,
      'vs_prev_pct', case when p.prev_avg > 0
        then round((a.avg_price - p.prev_avg) / p.prev_avg * 100, 1) end,
      'ceiling_price', c.price,
      'over_ceiling', c.price is not null and a.last_price > c.price
    ) order by
      case when a.receipts >= 2 and a.first_price > 0
        then (a.last_price - a.first_price) / a.first_price end desc nulls last,
      i.name), '[]'::jsonb)
  into v_rows
  from agg a
  join public.items i on i.id = a.item_id
  left join prev p on p.item_id = a.item_id
  left join ceil c on c.item_id = a.item_id and c.uom = i.stock_uom;

  return jsonb_build_object('ok', true, 'from', p_from, 'to', p_to,
    'prev_from', v_prev_from, 'prev_to', v_prev_to, 'rows', v_rows);
end;
$$;
revoke all on function public.price_variance(uuid, date, date) from public, anon, authenticated;
grant execute on function public.price_variance(uuid, date, date) to authenticated;
