# M03c — Báo giá hằng ngày (P2)

> Trạng thái: **đã chốt với Duy 28/11/2026** — chỉ ghi nhận + so sánh (chưa nối vào giá PO); chọn báo giá cần tối thiểu **3 báo giá từ 3 NCC khác nhau** cho một mặt hàng trong ngày. Mã việc: **Q293**.
> Nguồn: `docs/01-PRD.md` mục P2 ("báo giá hằng ngày"), `docs/05-BUSINESS-RULES.md` (nguồn giá PO), AGENTS.md §3 (quy tắc 1, 5, 7, 8, 9, 10).

## 1. Mục đích

Thu mua nhập báo giá của nhiều nhà cung cấp cho cùng một mặt hàng trong ngày; quản lý xem so sánh và **chọn** báo giá tốt nhất. Chặn "báo giá quân xanh" (NCC giả để hợp thức hóa một giá định sẵn): muốn chọn phải có đủ 3 NCC khác nhau, và **người chọn ≠ người nhập** báo giá đó. Giai đoạn này báo giá **chưa tự điền giá PO** (nối vào `po_create_from_pr` làm ở bước sau); chỉ là sổ ghi nhận và công cụ so sánh.

## 2. Dữ liệu — bảng `supplier_quotes`

| Cột | Ghi chú |
|---|---|
| `id uuid`, `org_id`, `legal_entity_id`, `property_id` | Tách theo khách sạn/pháp nhân (quy tắc 5) |
| `quote_date date` | Ngày nghiệp vụ `Asia/Ho_Chi_Minh` **do máy chủ gán** (hôm nay), không cho lùi/tiến ngày (quy tắc 8) |
| `supplier_id`, `item_id` | NCC đang `active`; mặt hàng đang `active` |
| `uom text` | Đơn vị tồn kho của mặt hàng (`items.stock_uom`); mọi báo giá của một mặt hàng cùng đơn vị nên so sánh được |
| `unit_price numeric(18,4)` | > 0, ≤ 1.000.000.000 (quy tắc 7: tiền tính trong Postgres) |
| `note text null` | Ghi chú của người nhập |
| `status` | `open` · `selected` · `withdrawn` |
| `selected_by`, `selected_at`, `select_reason` | Điền khi chọn; `select_reason` bắt buộc khi chọn ngoại lệ (dưới 3 NCC) |
| `withdrawn_by`, `withdrawn_at`, `withdraw_reason` | Điền khi rút |
| `created_by`, `created_at`, `updated_at` | |

- Mỗi (khách sạn, ngày, NCC, mặt hàng) chỉ có **một báo giá còn hiệu lực** (`status <> 'withdrawn'`): nhập lại cùng NCC/mặt hàng trong ngày = **cập nhật giá** khi còn `open` (ghi vào `audit_log`); đã `selected` thì khóa (`ERR_QUOTE_LOCKED`).
- Mỗi (khách sạn, ngày, mặt hàng) tối đa **một** báo giá `selected`.
- RLS bật; chỉ có policy SELECT (`quote.view`); không có policy ghi — client không INSERT/UPDATE/DELETE trực tiếp, chỉ qua RPC (quy tắc 1). Không phải chứng từ nên không có `doc_no`.

## 3. Quyền (mã mới, gán vào vai trò mẫu)

| Mã | Làm được | Gán cho |
|---|---|---|
| `quote.enter` | Nhập/cập nhật báo giá, rút báo giá do mình nhập | thu mua (`purchaser`, `sm_purchasing_store`) |
| `quote.view` | Xem bảng báo giá và so sánh | thu mua, quản lý (`gm`, `sm_manager`), chủ đầu tư, kế toán |
| `quote.select` | Chọn báo giá; rút báo giá của người khác | quản lý (`gm`, `sm_manager`) |

**Không gán** cho nhận hàng/thủ kho (vai trò mù, quy tắc 9: báo giá lộ đơn giá). UI bọc `useCan(...)`; RPC tự `has_perm`.

## 4. Quy tắc chọn báo giá (`quote_select`)

1. Báo giá phải `open`; ngày là hôm nay.
2. **SoD `SOD_QUOTE_SELECT`:** người chọn ≠ người nhập báo giá được chọn (`created_by`). Vi phạm → `ERR_SOD_QUOTE_SELECT`, trừ khi có ngoại lệ `sod_exceptions` còn hạn (cơ chế `_sod_check` sẵn có, sinh cảnh báo `SOD_EXCEPTION_USED`).
3. Đếm NCC khác nhau có báo giá `open`/`selected` cho mặt hàng trong ngày. **Từ 3 trở lên** → chọn bình thường. **Dưới 3** → phải có `p_reason` (≥ 10 ký tự) → ghi vào `select_reason`; thiếu → `ERR_QUOTE_MIN_SUPPLIERS`.
4. Đã có báo giá khác `selected` cho mặt hàng đó hôm nay → `ERR_QUOTE_ALREADY_SELECTED`.

## 5. RPC

| RPC | Tham số | Trả về |
|---|---|---|
| `quote_save` | `p_property uuid, p_supplier uuid, p_item uuid, p_unit_price numeric, p_note text default null` | `jsonb` `{ ok, id, updated: bool }`. Cần `quote.enter`. |
| `quote_withdraw` | `p_quote_id uuid, p_reason text` | `{ ok, id }`. Người nhập (cần `quote.enter`) hoặc `quote.select`; chỉ khi `open`. Lý do ≥ 5 ký tự. |
| `quote_select` | `p_quote_id uuid, p_reason text default null` | `{ ok, id, exception: bool }`. Cần `quote.select`. Quy tắc mục 4. |
| `quote_compare` | `p_property uuid, p_date date default null (= hôm nay), p_item uuid default null` | `jsonb` `{ ok, date, is_today, items: [QuoteItemCompare] }` (mỗi báo giá kèm `is_mine` = do người gọi nhập). Cần `quote.view`. |
| `quote_form_options` | `p_property uuid` | `{ ok, suppliers: [{id, code, name}], items: [{id, code, name, uom}] }` (NCC/mặt hàng `active` cho ô chọn). Cần `quote.enter`. |

Mã lỗi: `ERR_FORBIDDEN:<quyền>`, `ERR_INVALID_VALUE`, `ERR_SUPPLIER_NOT_FOUND`, `ERR_ITEM_NOT_FOUND`, `ERR_QUOTE_NOT_FOUND`, `ERR_QUOTE_LOCKED`, `ERR_QUOTE_NOT_OWNER` (cập nhật giá báo giá do người khác nhập), `ERR_QUOTE_MIN_SUPPLIERS`, `ERR_QUOTE_ALREADY_SELECTED`, `ERR_SOD_QUOTE_SELECT`. Kiểu TypeScript tương ứng: `src/features/daily-quote/types.ts` (hợp đồng DB ↔ giao diện).

## 6. Màn hình

- Tab **"Báo giá"** trong khu Thu mua (`/<property>/procurement/quotes`), hiện khi `useCan('quote.view')` hoặc `quote.enter`.
- Chọn ngày xem (`?date=yyyy-mm-dd`, mặc định hôm nay; chỉ ngày hôm nay mới nhập/chọn/rút được, ngày cũ chỉ xem).
- Bảng so sánh theo **mặt hàng**: mỗi mặt hàng một khối liệt kê báo giá (NCC, giá, người nhập, trạng thái), nổi bật **giá thấp nhất**, hiện thấp/cao/trung bình và chênh lệch %, nhãn "Đủ 3 NCC" hoặc "Mới có N/3 NCC".
- Nút **Nhập báo giá** (NCC + mặt hàng + giá + ghi chú) khi có `quote.enter`; nút **Chọn** (kèm hộp lý do khi chưa đủ 3 NCC) khi có `quote.select`; nút **Rút**.
- Đủ 4 trạng thái: đang tải, rỗng, lỗi, có dữ liệu.

## 7. Ngoài phạm vi (không làm ở Q293)

Tự điền giá PO từ báo giá đã chọn, nhập báo giá hàng loạt từ Excel, báo giá nhiều ngày/nhiều mức số lượng, cảnh báo khi giá lệch lớn so với trung bình 7 ngày, xuất Excel.
