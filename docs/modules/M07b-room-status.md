# M07b — Trạng thái phòng buồng phòng (P2, M-09)

> Trạng thái: **đặc tả do Claude Code soạn 30/11/2026** theo yêu cầu "làm chức năng tiếp theo" của Duy (chọn M-09). Chưa kết nối PMS: trạng thái do nhân viên buồng/lễ tân cập nhật bằng tay. Mã việc: **Q308**. Câu hỏi mở (OPEN-QUESTIONS Q308): có cần thêm "Có khách" (occupied) khi nối PMS; vai trò mẫu cho tổ chức tạo mới.

## 1. Mục đích

Buồng phòng đổi được trạng thái từng phòng (Bẩn → Đang dọn → Sạch → Đã kiểm; hoặc Hỏng), lễ tân và quản lý xem bảng phòng theo tầng để biết phòng nào bán được. Có dấu vết ai đổi lúc nào; tách người dọn khỏi người kiểm.

## 2. Trạng thái (`rooms.hk_status`)

| Mã | Tên hiển thị | Ý nghĩa |
|---|---|---|
| `dirty` | Bẩn | Cần dọn (sau trả phòng / có khách dùng) |
| `cleaning` | Đang dọn | Nhân viên buồng đã nhận dọn |
| `clean` | Sạch | Dọn xong, chờ kiểm |
| `inspected` | Đã kiểm | Giám sát đã kiểm, sẵn sàng bán |
| `out_of_order` | Hỏng | Ngưng bán; bắt buộc lý do |

Phòng hiện có mặc định `clean`. Cột phụ: `hk_status_at timestamptz`, `hk_status_by uuid`, `hk_status_reason text` (lý do khi `out_of_order`).

## 3. Chuyển trạng thái (kiểm tra trong RPC, UI chỉ hiện nút hợp lệ)

| Từ → Đến | Quyền cần có |
|---|---|
| `dirty` → `cleaning` | `room.status.update` |
| `cleaning` → `clean` | `room.status.update` |
| `cleaning` → `dirty` (hủy nhận) | `room.status.update` |
| `clean` → `inspected` | `room.status.inspect` + **SoD `SOD_ROOM_INSPECT`**: người kiểm ≠ người đã đặt `clean` |
| `clean` / `inspected` → `dirty` | `room.status.update` hoặc `room.status.mark_dirty` (lễ tân: phòng có khách vừa trả) |
| bất kỳ (trừ `out_of_order`) → `out_of_order` | `room.status.oos` + lý do ≥ 5 ký tự |
| `out_of_order` → `dirty` | `room.status.oos` (sau sửa xong phải dọn lại) |

Mọi chuyển khác → `ERR_INVALID_STATUS`. Đặt đúng trạng thái hiện tại → `ERR_INVALID_STATUS` (không ghi bút toán thừa).

## 4. Dữ liệu

- `rooms.hk_status` (+ 3 cột phụ): chỉ đổi qua RPC (trigger chặn sửa trực tiếp, kể cả từ form Sửa phòng của Danh mục).
- `room_status_events` (**chỉ INSERT**, trigger `forbid_mutation`): `id, org_id, property_id, room_id, from_status, to_status, reason, business_date (Asia/Ho_Chi_Minh), changed_by, changed_at (giờ máy chủ)`. RLS: SELECT cho `room.status.view`; không có policy ghi.

## 5. Quyền (mã mới)

| Mã | Làm được | Gán cho |
|---|---|---|
| `room.status.view` | Xem bảng phòng và lịch sử | nhân viên buồng, giám sát, lễ tân, quản lý, chủ, kỹ thuật |
| `room.status.update` | Dọn: Bẩn↔Đang dọn↔Sạch | `hk_attendant`, `hk_supervisor`, `sm_housekeeping` |
| `room.status.mark_dirty` | Đánh dấu Bẩn | `front_desk`, `sm_frontdesk` |
| `room.status.inspect` | Kiểm: Sạch→Đã kiểm | `hk_supervisor`, `sm_housekeeping` |
| `room.status.oos` | Đặt/gỡ Hỏng | `hk_supervisor`, `engineer`, `gm`, `sm_manager`, `sm_housekeeping` |

UI bọc `useCan(...)`; RPC tự `has_perm`. Vai trò mù (nhận hàng/thủ kho) không được gán.

## 6. RPC

| RPC | Tham số | Trả về |
|---|---|---|
| `room_status_set` | `p_room uuid, p_status text, p_reason text default null` | `{ ok, id, from, to }` |
| `room_status_board` | `p_property uuid` | `{ ok, counts:{status:n}, rooms:[{id, room_no, floor, room_type, status, status_at, status_by_name, reason, next:[status...]}] }` — `next` là các trạng thái người gọi được chuyển tới (UI chỉ hiện nút theo đó) |
| `room_status_history` | `p_room uuid, p_limit int default 20` | `{ ok, events:[{from, to, reason, by_name, at}] }` |

Mã lỗi: `ERR_FORBIDDEN:<quyền>`, `ERR_INVALID_VALUE` (trạng thái lạ, thiếu lý do), `ERR_INVALID_STATUS`, `ERR_ROOM_NOT_FOUND`, `ERR_SOD_ROOM_INSPECT`.

## 7. Màn hình

- `/<KS>/housekeeping/rooms` (sidebar "Trạng thái phòng", hiện khi có `room.status.view`): dùng chung cho văn phòng buồng phòng, lễ tân và quản lý. Bộ lọc theo trạng thái (kèm số đếm) và tầng; phòng nhóm theo tầng, mỗi ô có số phòng, loại, nhãn trạng thái (màu **kèm chữ**), người/giờ cập nhật, lý do khi Hỏng, các nút chuyển theo `next` (RPC quyết định), hộp nhập lý do khi báo Hỏng, nút xem lịch sử.
- `/m/<KS>/rooms`: cùng bảng cho nhân viên buồng trên điện thoại.
- Đủ 4 trạng thái màn hình: tải (`loading.tsx`), rỗng, lỗi (`error.tsx`), có dữ liệu.

## 8. Ngoài phạm vi

Nối PMS (có khách/trả phòng tự động), phân phòng theo nhân viên (P2 khác), tính năng suất dọn, thông báo đẩy khi phòng Sạch, trạng thái "Có khách".
