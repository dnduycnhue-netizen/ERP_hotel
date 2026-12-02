# M07d — Phân phòng buồng phòng và đối soát theo nhân viên (P2, Q328)

> Trạng thái: **đặc tả do Claude Code soạn 02/12/2026** theo yêu cầu "làm chức năng tiếp theo" của Duy (PRD P2: "phân phòng & đối soát theo nhân viên buồng"). Dựa trên trạng thái phòng M07b: **không ghi thêm dữ liệu dọn**, đối soát đọc từ `room_status_events`. Mã việc: **Q328**.

## 1. Mục đích

Giám sát giao phòng cho từng nhân viên buồng theo ngày; nhân viên thấy phòng của mình; cuối ngày đối soát: giao bao nhiêu, dọn xong bao nhiêu, đã kiểm, phải dọn lại, thời gian dọn, và ai dọn phòng không được giao (dấu hiệu chia việc ngoài sổ hoặc ghi nhận sai người).

## 2. Quy tắc

1. Mỗi phòng một người được giao mỗi ngày (`hk_assignments`, unique phòng + ngày). Giao lại = đổi người; bỏ giao = xóa dòng (có nhật ký `audit_log`).
2. Chỉ phân được cho **hôm nay và ngày mai** (giờ Asia/Ho_Chi_Minh); các ngày khác chỉ xem đối soát (`ERR_INVALID_VALUE`).
3. Người được giao phải có vai trò tại khách sạn mang quyền `room.status.update` (`ERR_HK_ATTENDANT_INVALID`). Chỉ xét theo gán vai trò, chưa xét quyền cấp riêng từng người.
4. **Đối soát một ngày** (theo `business_date` của sự kiện): *Được giao*; *Dọn xong* = phòng được giao có sự kiện → Sạch do chính người đó đặt; *Chưa dọn* = giao − dọn xong; *Đã kiểm* = phòng được giao có sự kiện → Đã kiểm (bất kỳ ai); *Phải dọn lại* = phòng được giao có sự kiện Sạch/Đã kiểm → Bẩn trong ngày; *Dọn phòng không được giao* = phòng người này đặt Sạch nhưng không được giao cho họ; *Phút/phòng* = trung bình (Sạch − Đang dọn gần nhất của cùng người, cùng phòng, cùng ngày), phòng thiếu mốc bắt đầu bị bỏ khỏi trung bình. Thêm hai số toàn khách sạn: phòng được dọn nhưng không ai được giao, phòng giao người này nhưng người khác dọn.
5. Chỉ báo cáo, **không tự cảnh báo, không tính lương/thưởng, không khóa**.

## 3. Quyền (mã mới)

| Mã | Làm được | Gán cho |
|---|---|---|
| `hk.assign.manage` | Phân phòng + xem đối soát | `hk_supervisor`, `sm_housekeeping`, `gm`, `sm_manager` |
| `hk.assign.view` | Chỉ xem đối soát | `owner`, `sm_owner`, `internal_audit`, `cost_controller` |

Nhân viên buồng xem phòng của mình qua `hk_my_rooms` (quyền `room.status.update` sẵn có); không đọc được bảng phân phòng của người khác (RLS chỉ cho `hk.assign.*`).

## 4. RPC

| RPC | Tham số | Trả về / quyền |
|---|---|---|
| `hk_assign_board` | `p_property, p_date` | `hk.assign.manage`: `{ ok, date, today, editable, attendants[], rooms[] }` |
| `hk_assign_save` | `p_property, p_date, p_lines [{room_id, attendant_id|null}]` | `hk.assign.manage`: `{ ok, assigned, cleared }` |
| `hk_my_rooms` | `p_property, p_date default hôm nay` | `room.status.update`: phòng được giao cho người gọi |
| `hk_assign_reconcile` | `p_property, p_date` | `hk.assign.manage` hoặc `hk.assign.view`: `{ ok, date, rows[], unassigned_cleaned, cleaned_by_other }` |

Mã lỗi: `ERR_FORBIDDEN:<quyền>` (42501), `ERR_INVALID_VALUE`, `ERR_ROOM_NOT_FOUND`, `ERR_HK_ATTENDANT_INVALID`.

## 5. Giao diện

`/<KS>/housekeeping/assignments` (mục "Phân phòng" ở sidebar nhóm Buồng phòng; 404 nếu không có `hk.assign.*`): chọn ngày, bảng phân phòng (chọn nhân viên từng phòng, chỉ gửi phòng đổi), bảng đối soát. Điện thoại: khối "Phòng được giao hôm nay" ở đầu `/m/<KS>/rooms`.

## 6. Chưa làm

Xem Q328: tự chia phòng theo tầng/số phòng, giao theo ca, cân bằng khối lượng, định mức phòng/giờ và cảnh báo, đối soát với tiêu hao vật tư xe đẩy, phòng trả/ở lại (cần PMS).
