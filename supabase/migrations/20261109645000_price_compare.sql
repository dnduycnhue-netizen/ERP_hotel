-- Q375: doi chieu gia nhap giua cac khach san (M03d / thu mua tap trung).
-- Chi DOC. Moi mat hang: gia nhap binh quan gia quyen (theo so luong) cua tung khach san trong ky, nguon la
-- dong nhap kho `receipt` cua so cai (nhu price_variance), cung don vi kho. Chenh lech = (cao nhat - thap nhat) / thap nhat.
-- Quyen: chi hien khach san ma nguoi goi co CA `chain.compare.view` VA `stock.view_value` (gia nhap la so lieu nhay cam;
-- vai tro dem mu khong co stock.view_value). Khong co khach san nao thoa -> ERR_FORBIDDEN:chain.compare.view.
create or replace function public.price_compare(p_from date, p_to date)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_props uuid[];
  v_rows jsonb;
begin
  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:chain.compare.view';
  end if;
  if p_from is null or p_to is null or p_from > p_to or p_to - p_from > 366 then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  select coalesce(array_agg(p.id order by p.name), '{}') into v_props
  from public.properties p
  where p.id in (select public.my_property_ids())
    and public.has_perm(p.id, 'chain.compare.view') and public.has_perm(p.id, 'stock.view_value');
  if coalesce(array_length(v_props, 1), 0) = 0 then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:chain.compare.view';
  end if;

  with agg as (
    select m.item_id, m.property_id, count(*) as receipts, sum(m.qty) as qty_total,
      round(sum(m.unit_cost * m.qty) / nullif(sum(m.qty), 0), 4) as avg_price
    from public.stock_moves m
    where m.property_id = any (v_props) and m.move_type = 'receipt' and m.qty > 0
      and m.business_date between p_from and p_to
    group by m.item_id, m.property_id
  ),
  per_item as (
    select a.item_id,
      min(a.avg_price) as min_price, max(a.avg_price) as max_price, count(*) as n_props,
      jsonb_agg(jsonb_build_object('property_id', a.property_id, 'avg_price', a.avg_price,
        'qty_total', a.qty_total, 'receipts', a.receipts) order by a.property_id) as cells
    from agg a group by a.item_id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'item_id', pi.item_id, 'code', i.code, 'name', i.name, 'uom', i.stock_uom,
      'n_properties', pi.n_props, 'min_price', pi.min_price, 'max_price', pi.max_price,
      'spread_pct', case when pi.n_props >= 2 and pi.min_price > 0
        then round((pi.max_price - pi.min_price) / pi.min_price * 100, 1) end,
      'cheapest_property_id', (select a.property_id from agg a where a.item_id = pi.item_id order by a.avg_price, a.property_id limit 1),
      'cells', pi.cells
    ) order by
      case when pi.n_props >= 2 and pi.min_price > 0 then (pi.max_price - pi.min_price) / pi.min_price end desc nulls last,
      i.name), '[]'::jsonb)
  into v_rows
  from per_item pi join public.items i on i.id = pi.item_id;

  return jsonb_build_object('ok', true, 'from', p_from, 'to', p_to,
    'properties', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'code', p.code, 'name', p.name) order by p.name), '[]'::jsonb)
                   from public.properties p where p.id = any (v_props)),
    'rows', v_rows);
end;
$$;
revoke all on function public.price_compare(date, date) from public, anon, authenticated;
grant execute on function public.price_compare(date, date) to authenticated;
