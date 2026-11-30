# M06b — Cân rượu quầy bar (P2, M-08)

> Trạng thái: **đặc tả do Claude Code soạn 30/11/2026**, phạm vi Duy chọn: **cân + so với bán theo công thức, KHÔNG tự điều chỉnh kho** (quản lý xem báo cáo rồi quyết). Nguồn quy tắc: `docs/05-BUSINESS-RULES.md` §6.2 (kiểm kê cuối ca Key Items: ngưỡng, đếm lại đúng 1 lần, không lộ số) và §6.3 (rượu theo cân). Mã việc: **Q310**.

## 1. Mục đích

Cuối ngày bartender cân từng chai rượu đã mở và đếm chai chưa mở; hệ thống tính **ml còn** theo công thức §6.3, so với **ml lý thuyết đã bán** (số ly bán × định lượng trong công thức món) và báo lệch. Bartender **mù** (không thấy số sổ, lý thuyết, chênh lệch); quản lý xem kết quả.

## 2. Dữ liệu nền (đã có)

Mặt hàng rượu cân được = `items` có **`tare_g` (vỏ, gram)** và **`density_g_ml`** khác rỗng, `recipe_uom = 'ml'`, `stock_to_recipe` > 0 (= ml mỗi chai). Hiện chưa mặt hàng nào có `tare_g`/`density_g_ml` → quản lý nhập ở Danh mục → Vật tư trước khi dùng.

## 3. Quy tắc

1. Mỗi **kho quầy bar** (loại `outlet`) mỗi **ngày nghiệp vụ** (Asia/Ho_Chi_Minh, giờ máy chủ) một phiên cân (`spirit_weigh_sessions`); không cân ngày quá khứ/tương lai.
2. Mỗi mặt hàng cân được phải có một dòng: số chai nguyên (chưa mở) + danh sách **cân (gram)** từng chai đã mở. `ml còn` của dòng = chai nguyên × ml/chai + Σ max(0, (gram − `tare_g`) ÷ `density_g_ml`). Gram hợp lệ: từ `tare_g` đến `tare_g + ml/chai × tỷ trọng × 1,05` (cân đầy thừa 5%), nếu không → `ERR_INVALID_VALUE`.
3. **Phiên đầu tiên** của kho là **mốc gốc** (baseline): lưu ml còn, chưa tính lệch.
4. Từ phiên thứ hai: `đầu kỳ` = ml còn của phiên đã nộp liền trước; `nhập` = Σ biến động tồn kho của kho đó (`stock_moves.qty` × ml/chai, bỏ `adjust_count`) sau lúc nộp phiên trước; `thực dùng` = đầu kỳ + nhập − ml còn; `lý thuyết` = Σ (số lượng bán × định lượng mặt hàng trong công thức, nhân `1 + loss_pct/100`, **chỉ dòng định lượng trực tiếp**, không đệ quy công thức con) của `dish_sales` chưa void có `business_date` > ngày phiên trước và ≤ ngày phiên này, **cộng thêm `dish_comps` đã duyệt** (Q314, M06c) cùng cửa sổ ngày; dùng phiên bản công thức có `valid_from` mới nhất ≤ ngày bán; đơn vị dòng công thức phải là `recipe_uom` (ml) hoặc `stock_uom` (nhân `stock_to_recipe`), đơn vị khác không đổi được → đếm vào `unconverted_lines` để quản lý biết. `lệch ml = thực dùng − lý thuyết`; `lệch % = lệch ml ÷ lý thuyết` (rỗng nếu lý thuyết = 0).
5. **Vượt ngưỡng** khi `lý thuyết > 0` và |lệch %| > **1,5%**, hoặc `lý thuyết = 0` và |lệch ml| > **30 ml**. (Ngưỡng mã cố định ở bản này; cấu hình sau — OPEN-QUESTIONS Q310.)
6. Có dòng vượt ngưỡng và chưa cân lại → phiên chuyển **`recount`**, các dòng vượt ngưỡng đánh `needs_recount` (UI chỉ báo "cần cân lại" cho mặt hàng đó, **không hiện số/chiều lệch**); bartender cân lại **đúng một lần** (lần đầu lưu ở `first_counted_ml`), nộp lại. Sau lần nộp thứ hai (hoặc không vượt ngưỡng) phiên **`submitted`**; còn dòng vượt ngưỡng → cảnh báo `SPIRIT_VARIANCE` cho quản lý.
7. Phiên đã nộp không sửa; quản lý có quyền `spirit.weigh.review` được **hủy** (`voided`, lý do ≥ 5 ký tự). Phiên hủy bị bỏ qua khi tính "phiên trước".
8. RLS bật; bảng không có policy ghi; mọi ghi qua RPC. Bartender **không SELECT** được cột tính toán: chỉ đọc qua RPC `spirit_weigh_today` (tối thiểu). Không tự ghi điều chỉnh tồn kho.

## 4. Quyền (mã mới)

| Mã | Làm được | Gán cho |
|---|---|---|
| `spirit.weigh.perform` | Mở phiên, nhập cân, nộp | `bartender`, `outlet_head`, `sm_kitchen` |
| `spirit.weigh.review` | Xem kết quả/chênh lệch, hủy phiên | `gm`, `owner`, `cost_controller`, `internal_audit`, `outlet_head`, `sm_manager`, `sm_owner` |
| `alert.receive.spirit_variance` | Nhận cảnh báo lệch | `gm`, `owner`, `cost_controller`, `internal_audit`, `sm_manager`, `sm_owner` |

## 5. RPC

| RPC | Tham số | Trả về |
|---|---|---|
| `spirit_weigh_open` | `p_property, p_warehouse` | `{ ok, id }` — tạo hoặc trả phiên hôm nay (open/recount); đã nộp → `ERR_INVALID_STATUS` |
| `spirit_weigh_today` | `p_property, p_warehouse` | Cho người cân: `{ ok, session:{id,status}, items:[{id,code,name,bottle_ml,tare_g,density_g_ml, sealed_count, open_weights_g, needs_recount}] }` (không có số sổ/lệch) |
| `spirit_weigh_save_line` | `p_session, p_item, p_sealed int, p_open_weights numeric[]` | `{ ok }` |
| `spirit_weigh_submit` | `p_session` | `{ ok, status:'recount'|'submitted', recount_items:[item_id] }` |
| `spirit_weigh_review_list` | `p_property, p_from, p_to` | Phiên + số dòng vượt ngưỡng (`spirit.weigh.review`) |
| `spirit_weigh_review_get` | `p_session` | Dòng đầy đủ: đầu kỳ, nhập, ml còn, thực dùng, lý thuyết, lệch ml/%, `first_counted_ml`, `unconverted_lines` |
| `spirit_weigh_void` | `p_session, p_reason` | `{ ok }` |

Mã lỗi: `ERR_FORBIDDEN:<quyền>`, `ERR_INVALID_VALUE`, `ERR_INVALID_STATUS`, `ERR_SPIRIT_NOT_FOUND`, `ERR_SPIRIT_INCOMPLETE` (nộp khi còn mặt hàng chưa có dòng).

## 6. Màn hình

- Mobile bartender `/m/<KS>/restaurant/bar-weigh` (link trong hub Nhà hàng mobile): chọn kho quầy bar (nếu >1) → danh sách mặt hàng; mỗi mặt hàng nhập số chai nguyên và thêm/xóa dòng gram từng chai mở; hiện ml tạm tính (chỉ từ số vừa nhập, không số sổ) và nút "Nộp"; sau nộp có thể ra trạng thái "cần cân lại" cho vài mặt hàng.
- Văn phòng `/<KS>/restaurant/spirit-weigh` (tab "Cân rượu"): danh sách phiên theo ngày (lọc có lệch), chi tiết phiên với bảng số liệu và nút Hủy phiên.
- Đủ 4 trạng thái màn hình.

## 7. Ngoài phạm vi

Tự điều chỉnh tồn kho (đề xuất → duyệt), cân theo ca (hiện một phiên/ngày), công thức đệ quy, lý do lệch bắt buộc (`forgot_waste`, `tasting`…) và ảnh, cấu hình ngưỡng, nhập tare/density hàng loạt.
