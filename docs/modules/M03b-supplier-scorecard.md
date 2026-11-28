# M03b — Chấm điểm nhà cung cấp (scorecard NCC, P2)

> Trạng thái: **đã chốt với Duy 28/11/2026** (4 tiêu chí; quyền xem: thu mua + quản lý + chủ đầu tư + kế toán). Mã việc: **Q290**.
> Nguồn: `docs/01-PRD.md` mục P2 ("chấm điểm NCC"), `docs/08-REPORTS-ALERTS.md` ("scorecard NCC").

## 1. Mục đích

Cho người mua và quản lý thấy nhà cung cấp nào giao đúng hạn, đủ số lượng, hàng tốt, giá đúng, bằng con số tính từ dữ liệu có sẵn (PO, nhận hàng, trả hàng). **Điểm là thông tin nội bộ, nhà cung cấp tuyệt đối không xem.** Điểm chỉ để tham khảo khi chọn NCC, không tự chặn hay tự duyệt gì.

## 2. Phạm vi dữ liệu

- Tính **theo từng khách sạn** (dữ liệu tách theo pháp nhân — AGENTS.md quy tắc 5). Cùng một NCC có thể có điểm khác nhau ở khách sạn khác.
- Cửa sổ **90 ngày gần nhất** (tham số `p_days`, mặc định 90, tối đa 366), tính theo `business_date` (giờ `Asia/Ho_Chi_Minh`).
- Chỉ tính phiếu nhận hàng **đã ghi sổ** (`status = 'posted'`), không tính phiếu đã đảo (`reversed_at` không null).
- **Chưa đủ dữ liệu:** NCC có dưới **3 lần giao** (phiếu nhận hàng đã ghi sổ trong cửa sổ) thì không có điểm tổng, hiển thị "Chưa đủ dữ liệu".

## 3. Bốn tiêu chí (trọng số)

Mỗi tiêu chí là phần trăm 0–100, làm tròn 1 chữ số thập phân. Tiêu chí không có dữ liệu thì là `null` và **trọng số được chia lại** cho các tiêu chí còn lại (điểm tổng = tổng điểm·trọng số / tổng trọng số của tiêu chí có dữ liệu).

| Tiêu chí | Trọng số | Cách tính |
|---|---|---|
| **Đúng hạn** | 30% | Trên các phiếu nhận hàng của PO có `expected_date`: phiếu đúng hạn khi ngày nhận (giờ VN, từ `received_at`) ≤ `expected_date`. Đúng hạn % = số phiếu đúng hạn / tổng phiếu có `expected_date`. |
| **Đủ số lượng** | 25% | Trên dòng PO (`purchase_order_lines`) của PO có ngày đặt trong cửa sổ và trạng thái `partially_received`/`received`/`closed`: mỗi dòng = `min(1, received_qty_stock / qty_stock)`. Đủ SL % = trung bình các dòng × 100. |
| **Chất lượng** | 30% | Giá trị hàng lỗi = (`rejected_qty_stock` của dòng nhận hàng + `qty_stock` của dòng trả hàng NCC đã xác nhận) × `unit_cost`. Giá trị hàng nhận = (`accepted_qty_stock` + `rejected_qty_stock`) × `unit_cost`. Chất lượng % = `100 − 100 × giá trị lỗi / giá trị nhận`, kẹp trong 0–100. |
| **Giá** | 15% | Trên dòng PO có `ceiling_price` không null: dòng đạt khi `over_ceiling` = false. Giá % = số dòng đạt / số dòng có giá trần × 100. |

## 4. Điểm tổng và hạng

`score` = điểm tổng 0–100 (1 chữ số thập phân). Hạng: **A** ≥ 90 · **B** 75–89,9 · **C** 60–74,9 · **D** < 60.

## 5. Quyền

- Mã quyền mới: **`supplier.score.view`** (xem bảng điểm NCC và chi tiết).
- Gán vào vai trò mẫu: thu mua, quản lý, chủ đầu tư, kế toán (cả bộ vai trò gọn `sm_*` và bộ cũ nếu có). **Không gán** cho người nhận hàng/thủ kho (vai trò mù — AGENTS.md quy tắc 9: điểm lộ giá trị hàng lỗi và giá).
- UI bọc `useCan('supplier.score.view')`; RPC tự gọi `require_perm`. Nhà cung cấp không có tài khoản nên không thể xem.

## 6. RPC (chỉ đọc)

| RPC | Tham số | Trả về |
|---|---|---|
| `supplier_scorecard_list` | `p_property uuid`, `p_days int default 90` | `jsonb` `{ ok: true, days, rows: [ SupplierScoreRow ] }`, sắp xếp: có điểm trước (điểm giảm dần), chưa đủ dữ liệu sau (theo tên) |
| `supplier_scorecard_detail` | `p_property uuid`, `p_supplier uuid`, `p_days int default 90` | `jsonb` `{ ok: true, supplier: {...}, summary: SupplierScoreRow, orders: [ SupplierScoreOrder ] }`, tối đa 50 PO gần nhất |

Mã lỗi: `ERR_FORBIDDEN:supplier.score.view` (thiếu quyền), `ERR_INVALID_VALUE` (`p_days` ngoài 1–366), `ERR_SUPPLIER_NOT_FOUND` (chỉ ở `supplier_scorecard_detail`, NCC không tồn tại). Kiểu TypeScript tương ứng: `src/features/supplier-score/types.ts` (hợp đồng giữa DB và giao diện; **không đổi tên trường nếu chưa báo bên kia**).

## 7. Màn hình

- Tab **"Chấm điểm NCC"** trong khu Thu mua (`/<property>/procurement/supplier-scores`), chỉ hiện khi `useCan('supplier.score.view')`.
- Bảng: NCC · số lần giao · Đúng hạn % · Đủ SL % · Chất lượng % · Giá % · Điểm · Hạng. Chọn kỳ 30/60/90/180 ngày.
- Bấm một NCC → chi tiết `/<property>/procurement/supplier-scores/<supplierId>` liệt kê tối đa 50 PO gần nhất với từng chỉ số.
- Đủ 4 trạng thái: đang tải, rỗng, lỗi, có dữ liệu.

## 8. Ngoài phạm vi (không làm ở Q290)

Điểm toàn chuỗi (gộp nhiều khách sạn), cảnh báo tự động khi điểm giảm, gắn điểm vào duyệt PO, xuất Excel.
