# M10 — Chỉ số điện – nước (P2, Q316)

> Trạng thái: **đặc tả do Claude Code soạn 30/11/2026** theo yêu cầu "làm chức năng tiếp theo" của Duy. Nguồn: `docs/01-PRD.md` (P2 "năng lượng–nước", vai trò Kỹ thuật "ghi chỉ số đồng hồ"), `docs/08-REPORTS-ALERTS.md` (`WATER_NIGHT_SPIKE`: nước ban đêm > 150% TB 7 ngày), OPEN-QUESTIONS Q100 (chờ nguồn số liệu nước ban đêm). Chưa kết nối đồng hồ thông minh/IoT: người ghi bằng tay trên điện thoại.

## 1. Mục đích

Kỹ thuật ghi **chỉ số đồng hồ** điện/nước/gas **2 lần mỗi ngày** (sáng và tối); hệ thống tính **tiêu thụ ban ngày** (tối − sáng cùng ngày) và **ban đêm** (sáng hôm sau − tối hôm trước), so với số phòng bán (`pms_daily_stats.rooms_sold`) để ra **tiêu thụ trên mỗi phòng-đêm**, và **cảnh báo rò rỉ nước ban đêm**.

## 2. Dữ liệu

- `utility_meters`: `id, org_id, legal_entity_id, property_id, code` (duy nhất theo khách sạn), `name`, `utility` (`electric` kWh · `water` m³ · `gas` m³), `unit`, `location`, `multiplier` (hệ số nhân đồng hồ, mặc định 1), `active`.
- `utility_readings`: `id, org_id, property_id, meter_id, business_date` (giờ máy chủ Asia/Ho_Chi_Minh), `slot` (`morning` | `evening`), `reading` (≥ 0), `read_at` (giờ máy chủ), `read_by`, `is_reset` + `reset_reason` (đồng hồ thay/quay vòng), `voided_at/by/reason`. RLS chỉ SELECT; ghi qua RPC; trigger audit.

## 3. Quy tắc

1. Chỉ ghi cho **ngày hôm nay** (không lùi/tiến ngày); mỗi (đồng hồ, ngày, buổi) một chỉ số còn hiệu lực.
2. Chỉ số mới phải **≥ chỉ số hiệu lực liền trước** của đồng hồ, trừ khi đánh dấu `is_reset` với lý do ≥ 5 ký tự (đồng hồ thay/quay vòng). Đoạn qua điểm reset không tính tiêu thụ.
3. Tiêu thụ = (chỉ số sau − chỉ số trước) × `multiplier`, chỉ tính cho cặp liền kề **sáng→tối cùng ngày** (ban ngày, ghi ở ngày đó) hoặc **tối→sáng hôm sau** (ban đêm, ghi ở ngày của buổi tối). Cặp có khoảng trống (thiếu một lần ghi) không tính.
4. **Cảnh báo `WATER_NIGHT_SPIKE`** (mức đỏ): khi ghi chỉ số **sáng** của đồng hồ nước, nếu có ≥ 3 đêm trước đó và tiêu thụ đêm vừa rồi **≥ 0,5 m³** và **> 150%** trung bình tối đa 7 đêm liền trước.
5. Hủy (void) chỉ áp dụng cho **chỉ số hiệu lực mới nhất** của đồng hồ, lý do ≥ 5 ký tự, người có quyền quản lý đồng hồ (không phải người ghi mặc định); dòng bị hủy giữ nguyên trong sổ.
6. Số tiêu thụ và số/phòng-đêm tính trong Postgres; JS chỉ hiển thị.

## 4. Quyền (mã mới)

| Mã | Làm được | Gán cho |
|---|---|---|
| `meter.read` | Ghi chỉ số, xem danh sách đồng hồ | `engineer` |
| `meter.view` | Xem tiêu thụ và lịch sử | `engineer`, `gm`, `owner`, `cost_controller`, `internal_audit`, `sm_manager`, `sm_owner` |
| `meter.manage` | Thêm/sửa đồng hồ, hủy chỉ số | `gm`, `sm_manager` |

## 5. RPC

| RPC | Tham số | Trả về |
|---|---|---|
| `meter_save` | `p_property, p_id default null, p_code, p_name, p_utility, p_location, p_multiplier, p_active` | `{ ok, id }` |
| `meter_list` | `p_property` | `{ ok, meters:[{id, code, name, utility, unit, location, multiplier, active, last:{value, date, slot, by_name}\|null}] }` |
| `meter_record` | `p_meter, p_slot, p_reading, p_is_reset default false, p_reason default null` | `{ ok, id, spike }` |
| `meter_void` | `p_reading, p_reason` | `{ ok }` |
| `meter_usage` | `p_property, p_from, p_to` | `{ ok, meters:[{...meter, days:[{date, day_usage, night_usage, total, rooms_sold, per_room, night_avg7, spike}]}] }` |

Mã lỗi: `ERR_FORBIDDEN:<quyền>` (42501), `ERR_INVALID_VALUE`, `ERR_INVALID_STATUS`, `ERR_METER_NOT_FOUND`, `ERR_METER_READING_LOWER` (chỉ số thấp hơn lần trước, chưa đánh dấu thay đồng hồ), `ERR_METER_DUPLICATE_SLOT`.

## 6. Màn hình

- Mobile `/m/<KS>/meters` (kỹ thuật): danh sách đồng hồ + chỉ số lần trước, ô nhập chỉ số cho buổi hiện tại (mặc định theo giờ: trước 14:00 là sáng), tùy chọn "Đồng hồ thay/quay vòng" + lý do.
- Desktop `/<KS>/engineering/meters`: bảng đồng hồ (thêm/sửa cho `meter.manage`), tiêu thụ 14 ngày gần nhất theo đồng hồ (ban ngày, ban đêm, tổng, phòng bán, số/phòng-đêm, cờ đêm vọt), hủy chỉ số mới nhất.
- Đủ 4 trạng thái màn hình.

## 7. Ngoài phạm vi

Đọc đồng hồ thông minh/IoT, chi phí tiền theo biểu giá điện/nước, nhập hàng loạt từ Excel, ghi bù ngày quá khứ, phân bổ theo khu vực, nối vào báo cáo chi phí vận hành chính.
