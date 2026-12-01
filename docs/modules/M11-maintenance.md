# M11 — Bảo trì: phiếu sửa chữa (P2, Q320)

> Trạng thái: **đặc tả do Claude Code soạn 01/12/2026** theo yêu cầu "làm chức năng tiếp theo" của Duy (PRD P2 "bảo trì & tài sản"; vai trò Kỹ thuật "phiếu sửa chữa"). MVP **chỉ phiếu sửa chữa** (báo hỏng → nhận việc → xong → đóng); chưa có danh bạ tài sản/lịch bảo dưỡng định kỳ/vật tư sửa chữa. Gắn với khu Kỹ thuật (`/<KS>/engineering`) và trạng thái phòng "Hỏng" (M07b) nhưng **không tự đổi trạng thái phòng**.

## 1. Mục đích

Nhân viên báo **sự cố** ở phòng hoặc khu vực (điều hòa, vòi nước, bóng đèn…) kèm mức ưu tiên; kỹ thuật **nhận việc, ghi kết quả**; **người khác** xác nhận đóng phiếu. Có dấu vết ai làm gì lúc nào, cảnh báo khi báo sự cố **khẩn**.

## 2. Dữ liệu

- `maintenance_tickets`: `id, org_id, legal_entity_id, property_id, doc_no` (`next_doc_no` loại `MNT`), `title` (≤ 120), `description` (≤ 1000), `location_kind` (`room` | `area`), `room_id` (khi `room`), `area` (≤ 80, khi `area`), `priority` (`low` · `normal` · `high` · `urgent`), `status` (`open` · `in_progress` · `done` · `closed` · `cancelled`), `reported_by/at`, `assigned_to/at`, `done_by/at`, `resolution_note`, `closed_by/at`, `cancel_reason`, `cancelled_by/at`. RLS chỉ SELECT; ghi qua RPC; trigger audit.
- `maintenance_events`: **chỉ INSERT** (`forbid_mutation`): `ticket_id, property_id, from_status, to_status, note, by, at`.

## 3. Luồng và quy tắc

| Bước | Ai | Điều kiện |
|---|---|---|
| Báo sự cố (`open`) | `maintenance.report` | Tiêu đề bắt buộc; phòng thuộc khách sạn hoặc khu vực ≥ 2 ký tự |
| Nhận việc (`open → in_progress`, `assigned_to = mình`) | `maintenance.work` | Phiếu chưa có người nhận |
| Giao việc (`open|in_progress → in_progress`, người nhận khác) | `maintenance.manage` | Người nhận phải có quyền `maintenance.work` tại khách sạn |
| Hoàn thành (`in_progress → done`) | Người nhận (có `maintenance.work`) hoặc `maintenance.manage` | Ghi chú kết quả ≥ 5 ký tự |
| Đóng phiếu (`done → closed`) | `maintenance.manage` **hoặc** người báo | **SoD `SOD_MAINT_CLOSE`:** người đóng ≠ người đã đánh dấu xong |
| Mở lại (`done → in_progress`) | `maintenance.manage` **hoặc** người báo | Lý do ≥ 5 ký tự (sửa chưa đạt) |
| Hủy (`open|in_progress → cancelled`) | `maintenance.manage`, hoặc người báo khi phiếu còn `open` | Lý do ≥ 5 ký tự |

- Phiếu `urgent` → cảnh báo `MAINTENANCE_URGENT` (mức vàng) cho kỹ thuật, quản lý.
- Đã `closed`/`cancelled` thì khóa. Không tự đổi trạng thái phòng; nếu cần ngưng bán phòng, người có `room.status.oos` đặt "Hỏng" riêng (M07b).

## 4. Quyền (mã mới)

| Mã | Làm được | Gán cho |
|---|---|---|
| `maintenance.report` | Báo sự cố, xem phiếu, hủy phiếu của mình khi còn `open`, đóng/mở lại phiếu mình báo | `hk_attendant`, `hk_supervisor`, `front_desk`, `chef`, `outlet_head`, `engineer`, `gm`, `sm_housekeeping`, `sm_frontdesk`, `sm_kitchen`, `sm_manager` |
| `maintenance.work` | Nhận việc, hoàn thành phiếu của mình | `engineer` |
| `maintenance.manage` | Giao việc, hủy/đóng/mở lại mọi phiếu | `gm`, `sm_manager` |
| `maintenance.view` | Chỉ xem | `owner`, `cost_controller`, `internal_audit`, `sm_owner` |
| `alert.receive.maintenance_urgent` | Nhận cảnh báo sự cố khẩn | `engineer`, `gm`, `sm_manager`, `owner` |

Người có bất kỳ mã trên đều xem được mọi phiếu của khách sạn.

## 5. RPC

`maintenance_report(p_property, p_title, p_description, p_location_kind, p_room, p_area, p_priority)` → `{ok,id,doc_no}` · `maintenance_claim(p_ticket)` · `maintenance_assign(p_ticket, p_user)` · `maintenance_complete(p_ticket, p_note)` · `maintenance_close(p_ticket, p_note default null)` · `maintenance_reopen(p_ticket, p_reason)` · `maintenance_cancel(p_ticket, p_reason)` · `maintenance_list(p_property, p_status default null, p_limit default 100)` · `maintenance_get(p_ticket)` (kèm sự kiện) · `maintenance_assignees(p_property)`.
Mã lỗi: `ERR_FORBIDDEN:<quyền>` (42501), `ERR_INVALID_VALUE`, `ERR_INVALID_STATUS`, `ERR_MAINT_NOT_FOUND`, `ERR_SOD_MAINT_CLOSE`.

## 6. Màn hình

- Desktop `/<KS>/engineering/maintenance` (mục "Bảo trì"): bộ lọc trạng thái, form báo sự cố (phòng hoặc khu vực, ưu tiên), bảng phiếu (mã, vị trí, tiêu đề, ưu tiên, trạng thái, người nhận) với nút theo quyền/trạng thái; trang chi tiết `/<KS>/engineering/maintenance/<id>` có mô tả, lịch sử sự kiện.
- Mobile `/m/<KS>/maintenance`: báo sự cố nhanh + danh sách phiếu của mình/đang mở.
- Đủ 4 trạng thái màn hình.

## 7. Ngoài phạm vi

Danh bạ tài sản/mã tài sản, lịch bảo dưỡng định kỳ, vật tư/chi phí sửa chữa, ảnh đính kèm, SLA tự động, giao cho nhà thầu ngoài, tự đặt phòng "Hỏng".
