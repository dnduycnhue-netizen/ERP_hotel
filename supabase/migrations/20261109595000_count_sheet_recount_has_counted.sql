-- ============================================================================
-- Q298 (M-03, Muse blocked-flows 29/11) — 20261109595000_count_sheet_recount_has_counted
--   Loi: v_count_sheet luon coi dong dang o trang thai dem lai (stock_counts.status =
--   'recount' va stock_count_lines.flag = 'recount') la "chua dem": my_counted_qty/
--   my_count_detail = NULL va has_counted = false KE CA KHI nguoi dem da luu so dem moi.
--   Hau qua: man mobile hien "Chua dem 0/N" mai mai, khong nop lai duoc, vong kiem ke ket
--   o ĐANG ĐEM LAI (CNT-TEST47-LE-2611-0006: ca 2 dong da du 2 nguoi dem trong DB nhung
--   giao dien khong nhin thay).
--   Nguyen nhan: dieu kien an so cu la thua — count_submit da XOA SACH counted_qty_1/2,
--   counted_by_1/2, count_detail, count_detail_by, bottle_weight_g cua dong flag 'recount'
--   truoc khi mo vong dem lai (20261109560000), nen moi gia tri khac NULL la cua vong moi.
--   Sua: bo dieu kien an; my_counted_qty/my_count_detail/has_counted tinh theo nguoi goi
--   nhu cac dong khac. Cac cot, ten cot va quyen giu nguyen (create or replace view).
-- ============================================================================
create or replace view public.v_count_sheet as
select
  c.id as count_id,
  c.warehouse_id,
  c.business_date,
  c.status as count_status,
  l.id as line_id,
  l.item_id,
  i.code as item_code,
  i.name as item_name,
  i.stock_uom,
  case
    when auth.uid() = l.counted_by_1 then l.counted_qty_1
    when auth.uid() = l.counted_by_2 then l.counted_qty_2
    else null
  end as my_counted_qty,
  case
    when auth.uid() = l.count_detail_by then l.count_detail
    else null
  end as my_count_detail,
  coalesce(
    auth.uid() = l.counted_by_1 or auth.uid() = l.counted_by_2,
    false
  ) as has_counted,
  l.final_qty,
  l.flag,
  l.reason_code,
  l.explanation,
  l.photo_ids
from public.stock_counts c
join public.stock_count_lines l on l.count_id = c.id
join public.items i on i.id = l.item_id
where auth.uid() = any(c.counter_ids);
