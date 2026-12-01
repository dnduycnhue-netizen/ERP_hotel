# M07c — Đồ vải / giặt là (P2, Q322)

> Trạng thái: **đặc tả do Claude Code soạn 01/12/2026** theo yêu cầu "làm chức năng tiếp theo" của Duy (PRD P2 "đồ vải, giặt là"). MVP chỉ **luồng gửi giặt → nhận lại đếm mù → so sánh thiếu/hỏng**. Chưa có tồn đồ vải theo vị trí, par level, thanh lý, hóa đơn nhà giặt.

## 1. Mục đích

Chặn thất thoát đồ vải (khăn, ga, áo choàng) ở khâu giặt: người gửi ghi số lượng đưa đi, người **khác** đếm lại khi nhận về **mà không thấy số đã gửi** (quy tắc 9); hệ thống tự tính thiếu = gửi − đạt − hỏng, cảnh báo khi tỷ lệ thiếu cao.

## 2. Dữ liệu

- `linen_batches`: `id, org_id, legal_entity_id, property_id, doc_no` (`next_doc_no` loại `LND`), `business_date` (Asia/Ho_Chi_Minh), `laundry_name` (2–80), `note` (≤ 300), `status` (`sent` · `received` · `cancelled`), `sent_by/at`, `received_by/at`, `loss_pct`, `cancel_reason`, `cancelled_by/at`.
- `linen_batch_lines`: `batch_id, item_id, qty_sent > 0, qty_good, qty_damaged, qty_missing` (điền khi nhận). Mỗi mặt hàng một dòng/phiếu. Mặt hàng phải thuộc nhóm `kind = 'linen'`, đang hoạt động.
- RLS chỉ SELECT; dòng chi tiết (có `qty_sent`) chỉ đọc được bởi `linen.send/manage/view`. Ghi chỉ qua RPC; trigger audit.

## 3. Luồng và quy tắc

| Bước | Ai | Điều kiện |
|---|---|---|
| Gửi giặt (`sent`) | `linen.send` | 1–50 dòng, không trùng mặt hàng, số lượng > 0 |
| Nhận lại (`sent → received`) | `linen.receive` | Đếm mù, phải khai **đủ mọi dòng** (đạt, hỏng); đạt + hỏng ≤ đã gửi (`ERR_LINEN_OVER`); **SoD `SOD_LINEN_RECEIVE`**: người nhận ≠ người gửi |
| Hủy (`sent → cancelled`) | `linen.manage`, hoặc người gửi (`linen.send`) | Lý do ≥ 5 ký tự |

- Thiếu = gửi − đạt − hỏng (Postgres). `loss_pct = tổng thiếu / tổng gửi × 100` (2 chữ số).
- `loss_pct ≥ 3%` → cảnh báo `LINEN_LOSS` mức vàng; `≥ 10%` → đỏ. Hỏng **không** tính vào tỷ lệ thiếu.
- Đã `received`/`cancelled` thì khóa. Sau khi nhận xong, mọi người có quyền xem thấy số gửi.
- Lưu ý đếm mù: lỗi `ERR_LINEN_OVER` chỉ cho biết số đếm vượt số gửi, không tiết lộ số gửi.

## 4. Quyền (mã mới)

| Mã | Làm được | Gán cho |
|---|---|---|
| `linen.send` | Gửi giặt, xem số gửi, hủy phiếu của mình, xem báo cáo hao hụt | `hk_supervisor`, `sm_housekeeping` |
| `linen.receive` | Nhận lại (đếm mù), **không** thấy số gửi tới khi nhận xong | `hk_supervisor`, `sm_housekeeping` |
| `linen.manage` | Hủy mọi phiếu, xem số gửi và báo cáo | `gm`, `sm_manager` |
| `linen.view` | Chỉ xem phiếu và báo cáo | `owner`, `cost_controller`, `internal_audit`, `sm_owner` |
| `alert.receive.linen_loss` | Nhận cảnh báo thất thoát đồ vải | `gm`, `sm_manager`, `owner`, `hk_supervisor` |

Người có cả `send` và `receive` vẫn bị SoD chặn khi tự nhận phiếu mình gửi. Khi vào trang chi tiết phiếu `sent`, người có `linen.receive` chỉ thấy form đếm mù (bảng số gửi bị ẩn).

## 5. RPC

Xem `docs/09-API-RPC.md` mục "Đồ vải giặt (Q322)". Mã lỗi riêng: `ERR_LINEN_NOT_FOUND`, `ERR_LINEN_OVER`, `ERR_SOD_LINEN_RECEIVE`.

## 6. Màn hình

- `/<KS>/housekeeping/linen` (mục "Đồ vải giặt", nhóm Buồng phòng): form gửi giặt (nhiều dòng), bộ lọc trạng thái, bảng phiếu (số gửi/thiếu/hỏng khi được xem), hủy phiếu, bảng hao hụt 30 ngày cho người có quyền xem số lượng.
- `/<KS>/housekeeping/linen/<id>`: chi tiết; người nhận thấy form đếm mù; sau khi nhận hiện đạt/hỏng/thiếu.
- Đủ 4 trạng thái; chưa có màn mobile riêng (trang desktop responsive).

## 7. Ngoài phạm vi

Tồn đồ vải theo vị trí/par, luân chuyển buồng ↔ kho, thanh lý đồ hỏng, giá giặt và đối soát hóa đơn nhà giặt, ghi sổ kho, ảnh chụp lúc nhận, ngưỡng cảnh báo cấu hình được.
