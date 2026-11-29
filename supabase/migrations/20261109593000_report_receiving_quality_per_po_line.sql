-- ============================================================================
-- Q295 (N-13) — 20261109593000_report_receiving_quality_per_po_line
--   Sua bao cao "Chat luong nhan hang" (_report_receiving_quality, sinh lai NGUYEN VAN
--   tu 20261109370000, chi doi cach tinh so dat/so thieu):
--   Truoc: moi DONG PHIEU NHAN cong so luong dat cua dong PO mot lan va so thieu tinh
--   rieng tung phieu -> PO nhan nhieu dot bi cong trung (vd PO 200 nhan 3 dot: dat 600,
--   thieu bao khong). Nhan du 280 ma bao thieu 400 (58,82%).
--   Nay: moi dong PO cham toi trong ky chi tinh MOT lan; so nhan = tong so thuc nhan
--   (phieu da ghi so) cua dong PO den het ky; thieu = max(dat - nhan, 0). Dong nhan
--   khong gan dong PO (mua cho) chi cong vao so nhan. line_count, gr_count, reweigh,
--   qc_fail, tra hang giu nguyen. Khong doi ten/tham so/quyen cua ham.
-- ============================================================================
create or replace function public._report_receiving_quality(
  p_property_id uuid, p_params jsonb
)
returns jsonb
language sql stable security definer set search_path = public, auth, pg_temp
as $$
  with p as (
    select
      coalesce((p_params ->> 'from')::date, date_trunc('month', public._report_today())::date) as d_from,
      coalesce((p_params ->> 'to')::date, public._report_today()) as d_to,
      nullif(p_params ->> 'supplier_id', '')::uuid as supplier_id
  ),
  grs as (
    select g.supplier_id, count(*)::bigint as gr_count
    from public.goods_receipts g cross join p
    where g.property_id = p_property_id and g.status = 'posted'
      and (g.received_at at time zone 'Asia/Ho_Chi_Minh')::date between p.d_from and p.d_to
      and (p.supplier_id is null or g.supplier_id = p.supplier_id)
    group by g.supplier_id
  ),
  win_lines as (
    select g.supplier_id, l.po_line_id, l.net_qty_stock, l.weigh_count, l.qc_status
    from public.goods_receipt_lines l
    join public.goods_receipts g on g.id = l.gr_id
    cross join p
    where g.property_id = p_property_id and g.status = 'posted'
      and (g.received_at at time zone 'Asia/Ho_Chi_Minh')::date between p.d_from and p.d_to
      and (p.supplier_id is null or g.supplier_id = p.supplier_id)
  ),
  touched as (
    select distinct w.supplier_id, w.po_line_id
    from win_lines w
    where w.po_line_id is not null
  ),
  pol_totals as (
    select t.supplier_id,
      pol.qty_stock as ordered,
      coalesce((
        select sum(l2.net_qty_stock)
        from public.goods_receipt_lines l2
        join public.goods_receipts g2 on g2.id = l2.gr_id
        where l2.po_line_id = pol.id and g2.status = 'posted'
          and (g2.received_at at time zone 'Asia/Ho_Chi_Minh')::date <= p.d_to
      ), 0) as received_total
    from touched t
    join public.purchase_order_lines pol on pol.id = t.po_line_id
    cross join p
  ),
  pol_sum as (
    select supplier_id,
      coalesce(sum(ordered), 0) as ordered_qty,
      coalesce(sum(received_total), 0) as received_po,
      coalesce(sum(greatest(coalesce(ordered, received_total) - received_total, 0)), 0) as short_qty
    from pol_totals
    group by supplier_id
  ),
  lines as (
    select w.supplier_id,
      count(*)::bigint as line_count,
      coalesce(sum(w.net_qty_stock) filter (where w.po_line_id is null), 0) as received_no_po,
      count(*) filter (where w.weigh_count = 2)::bigint as reweigh_count,
      count(*) filter (where w.qc_status = 'fail')::bigint as qc_fail_count
    from win_lines w
    group by w.supplier_id
  ),
  rets as (
    select r.supplier_id, count(distinct r.id)::bigint as return_count,
      coalesce(sum(rl.qty_stock), 0) as return_qty
    from public.supplier_returns r
    join public.supplier_return_lines rl on rl.return_id = r.id
    cross join p
    where r.property_id = p_property_id and r.status = 'posted'
      and (r.created_at at time zone 'Asia/Ho_Chi_Minh')::date between p.d_from and p.d_to
      and (p.supplier_id is null or r.supplier_id = p.supplier_id)
    group by r.supplier_id
  ),
  suppliers as (
    select supplier_id from grs
    union select supplier_id from lines
    union select supplier_id from rets
  ),
  rows as (
    select jsonb_build_object(
      'supplier_id', s.supplier_id,
      'supplier_code', sup.code, 'supplier_name', sup.name,
      'gr_count', coalesce(g.gr_count, 0),
      'line_count', coalesce(ln.line_count, 0),
      'ordered_qty', coalesce(ps.ordered_qty, 0),
      'received_qty', coalesce(ps.received_po, 0) + coalesce(ln.received_no_po, 0),
      'short_qty', coalesce(ps.short_qty, 0),
      'short_pct', case when coalesce(ps.ordered_qty, 0) > 0
        then round(100 * coalesce(ps.short_qty, 0) / ps.ordered_qty, 2) end,
      'reweigh_count', coalesce(ln.reweigh_count, 0),
      'qc_fail_count', coalesce(ln.qc_fail_count, 0),
      'return_count', coalesce(rt.return_count, 0),
      'return_qty', coalesce(rt.return_qty, 0)
    ) as row,
    coalesce(ps.short_qty, 0) as short_qty
    from suppliers s
    join public.suppliers sup on sup.id = s.supplier_id
    left join grs g on g.supplier_id = s.supplier_id
    left join lines ln on ln.supplier_id = s.supplier_id
    left join pol_sum ps on ps.supplier_id = s.supplier_id
    left join rets rt on rt.supplier_id = s.supplier_id
    order by coalesce(ps.short_qty, 0) desc, sup.code
  )
  select jsonb_build_object(
    'ok', true, 'code', 'RPT_RECEIVING_QUALITY',
    'params', jsonb_build_object('from', p.d_from, 'to', p.d_to,
      'supplier_id', p.supplier_id),
    'rows', coalesce((select jsonb_agg(r.row) from rows r), '[]'::jsonb),
    'totals', jsonb_build_object(
      'gr_count', coalesce((select sum((r.row ->> 'gr_count')::bigint) from rows r), 0),
      'short_qty', coalesce((select sum(r.short_qty) from rows r), 0),
      'reweigh_count', coalesce((select sum((r.row ->> 'reweigh_count')::bigint) from rows r), 0),
      'qc_fail_count', coalesce((select sum((r.row ->> 'qc_fail_count')::bigint) from rows r), 0),
      'return_count', coalesce((select sum((r.row ->> 'return_count')::bigint) from rows r), 0)),
    'notes', jsonb_build_array(
      'Thieu can = tong (so luong PO - so luong thuc nhan den het ky) tren tung dong PO, moi dong PO tinh mot lan; dong nhan vuot khong bu tru; dong mua cho (khong gan dong PO) chi cong vao so nhan.')
  ) from p;
$$;
revoke all on function public._report_receiving_quality(uuid, jsonb) from public, anon, authenticated;
