# M06f — AvT hằng ngày (Thực tế so với Lý thuyết) bằng tiền (P2, Q334)

> Trạng thái: **đặc tả do Claude Code soạn 03/12/2026** theo yêu cầu "làm chức năng tiếp theo" của Duy (PRD P2 "AvT"; `docs/08-REPORTS-ALERTS.md` §3 `AVT_DAILY`). Gộp kết quả của kiểm kê cuối ngày Key Items (M06d) và cân rượu (M06b). **Chỉ đọc, không tự điều chỉnh kho.** Mã việc: **Q334**.

## 1. Mục đích

Hai chức năng kiểm đếm mù đã tính chênh lệch từng mặt hàng nhưng ở hai nơi, theo đơn vị khác nhau (kg, cái, ml). Quản lý cần **một con số tiền mỗi ngày**: hôm qua dùng nhiều hơn lý thuyết bao nhiêu đồng.

## 2. Quy tắc

1. **Nguồn:** dòng của phiếu **đã nộp**, **không phải mốc gốc**, **không hủy**, theo `business_date` (Asia/Ho_Chi_Minh), có `variance` (đã so với lý thuyết).
2. **Giá trị** = chênh lệch × giá vốn bình quân hiện hành (`item_costs.avg_cost` của pháp nhân). Key Items tính theo đơn vị kho; rượu = chênh ml × (giá chai ÷ ml mỗi chai, `stock_to_recipe`). Mặt hàng chưa có giá vốn → giá trị rỗng, không tính vào tổng, đếm vào "dòng thiếu giá vốn".
3. **Dấu:** dương = thực dùng nhiều hơn lý thuyết (hao hụt); âm = thừa. Tổng: **hao hụt** (cộng các dòng dương), **thừa** (cộng trị tuyệt đối các dòng âm), **ròng** = hao hụt − thừa; kèm số dòng vượt ngưỡng.
4. **Xu hướng:** từng ngày trong N ngày gần nhất (1–60, giao diện 14), kể cả ngày không có phiếu.
5. **Cảnh báo `AVT_DAILY` (đỏ):** quét mỗi ngày 07:45 cùng cảnh báo Q332; nếu hao hụt của **ngày hôm qua** ≥ ngưỡng (`amount_vnd` của luật AVT_DAILY, mặc định 2.000.000 đ) và luật đang **bật** (`alert_rules.active`; mặc định tắt theo Q100) thì tạo một cảnh báo cho ngày đó (không trùng). Quyền nhận `alert.receive.avt_daily` (đã gán sẵn cho owner, gm, chief_accountant, sm_*).

## 3. Quyền (mã mới)

| Mã | Làm được | Gán cho |
|---|---|---|
| `avt.view` | Xem AvT hằng ngày + xu hướng | `gm`, `owner`, `cost_controller`, `internal_audit`, `sm_manager`, `sm_owner` |

## 4. RPC

| RPC | Tham số | Trả về / quyền |
|---|---|---|
| `avt_daily` | `p_property, p_date` (mặc định hôm qua) | `avt.view`: `{ ok, date, rows[], totals{loss_value, gain_value, net_value, over_count, unknown_cost_count, lines} }` |
| `avt_trend` | `p_property, p_days` (1–60) | `avt.view`: `{ ok, days[{date, loss_value, gain_value, net_value, over_count, lines}] }` |

Hàm nội bộ: `_avt_lines_range`, `ops_avt_alert_scan` (gọi từ `ops_alerts_scan_all`). Mã lỗi: `ERR_FORBIDDEN:avt.view` (42501), `ERR_INVALID_VALUE`.

## 5. Giao diện

Tab "AvT hằng ngày" trong khu Nhà hàng (`/<KS>/restaurant/avt`, 404 nếu không có `avt.view`): chọn ngày (mặc định hôm qua), 5 thẻ tổng, bảng dòng (nguồn, kho/quầy, mặt hàng, lý thuyết, thực dùng, lệch, giá vốn, giá trị, tình trạng, lý do), bảng xu hướng 14 ngày (bấm ngày để xem).

## 6. Chưa làm

Xem Q334: AvT theo món/nhóm (Food cost %, Beverage cost %), AvT cho phòng/amenities, so sánh chéo khách sạn, bản tin 8h kèm tổng lệch AvT, quy đổi theo giá vốn tại ngày kiểm (hiện dùng giá hiện hành).
