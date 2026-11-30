# M06c — Tặng món (comp) có duyệt (P2, Q314)

> Trạng thái: **đặc tả do Claude Code soạn 30/11/2026** theo yêu cầu "làm chức năng tiếp theo" của Duy. Lý do làm: `docs/05-BUSINESS-RULES.md` §6.2 tính lý thuyết tiêu hao = "(món bán **+ comp có duyệt**) × định mức"; thiếu comp thì rượu/NVL tặng khách bị coi là thất thoát, và comp không duyệt là kẽ hở che thất thoát. Khớp với Cân rượu (M06b). Void (hủy dòng bán tay) đã có ở M06 (`dish_sale_void`), không làm lại.

## 1. Mục đích

Nhân viên quầy bar/bếp ghi **món tặng khách** (khiếu nại, khách VIP, nếm thử, ăn nhân viên, marketing) kèm lý do; **người khác** có quyền duyệt xác nhận. Comp đã duyệt: (1) vào lý thuyết tiêu hao của cân rượu, (2) tính "giá trị tặng" theo giá bán để quản lý theo dõi. Comp **không** tạo doanh thu và **không** trừ kho tự động (giống bán hàng ở M06).

## 2. Dữ liệu — `dish_comps`

`id, org_id, legal_entity_id, property_id, business_date` (Asia/Ho_Chi_Minh, chỉ hôm nay hoặc lùi tối đa 2 ngày, không tương lai), `recipe_id` (món đang bán), `qty` > 0, `reason_code` (`guest_complaint` Khách khiếu nại · `vip` Khách VIP · `tasting` Nếm thử · `staff_meal` Ăn nhân viên · `marketing` Marketing · `other` Khác), `note` (≤ 300; **bắt buộc ≥ 5 ký tự khi `other`**), `status` (`pending` · `approved` · `rejected` · `cancelled`), `value_amount` (= qty × giá bán món lúc ghi, tính trong Postgres; 0 nếu món chưa có giá bán), `requested_by/at`, `decided_by/at`, `decision_note` (bắt buộc ≥ 5 ký tự khi từ chối). RLS: chỉ SELECT; ghi qua RPC; trigger audit.

## 3. Quy tắc

1. Ghi comp cần `restaurant.comp.request`; duyệt/từ chối cần `restaurant.comp.approve`.
2. **SoD `SOD_COMP_APPROVE`:** người duyệt ≠ người ghi (ngoại lệ qua `sod_exceptions`, sinh cảnh báo `SOD_EXCEPTION_USED`).
3. Chỉ `pending` mới duyệt/từ chối/hủy; người ghi được **hủy** comp của mình khi còn `pending` (`cancelled`). Đã quyết định thì khóa (sai → ghi comp mới, không sửa).
4. Món phải đang bán (`recipes.is_active`) thuộc tổ chức của khách sạn.
5. Lý thuyết cân rượu cộng thêm **comp `approved`** có `business_date` trong cửa sổ so sánh (sau ngày phiên trước đến ngày phiên này). Comp duyệt **sau** khi phiên đã nộp không tính ngược lại phiên đó.

## 4. Quyền (mã mới)

| Mã | Làm được | Gán cho |
|---|---|---|
| `restaurant.comp.request` | Ghi/hủy comp của mình, xem danh sách | `bartender`, `chef`, `outlet_head`, `sm_kitchen` |
| `restaurant.comp.approve` | Duyệt/từ chối, xem danh sách | `gm`, `owner`, `outlet_head`, `sm_manager`, `sm_owner` |

## 5. RPC

| RPC | Tham số | Trả về |
|---|---|---|
| `comp_request` | `p_property, p_recipe, p_qty, p_reason_code, p_note default null, p_date default null` | `{ ok, id }` |
| `comp_decide` | `p_comp, p_approve boolean, p_note default null` | `{ ok, status }` |
| `comp_cancel` | `p_comp` | `{ ok }` |
| `comp_list` | `p_property, p_from, p_to, p_status default null` | `{ ok, totals:{pending,approved,rejected,cancelled,approved_value}, comps:[{id, business_date, recipe_name, qty, reason_code, note, status, value_amount, requested_by_name, decided_by_name, decision_note, mine}] }` |

Mã lỗi: `ERR_FORBIDDEN:<quyền>` (42501), `ERR_INVALID_VALUE`, `ERR_INVALID_STATUS`, `ERR_COMP_NOT_FOUND`, `ERR_SOD_COMP_APPROVE`.

## 6. Màn hình

- Desktop `/<KS>/restaurant/comps` (tab "Tặng món"): thẻ tổng (chờ duyệt, đã duyệt, giá trị tặng đã duyệt), form ghi comp (món, số lượng, lý do, ghi chú) cho người có quyền ghi, bảng comp với nút Duyệt/Từ chối (hộp ghi chú) cho người có quyền duyệt và Hủy cho comp của mình.
- Mobile `/m/<KS>/restaurant/comps`: cùng thành phần, cột hẹp.
- Đủ 4 trạng thái màn hình.

## 7. Ngoài phạm vi

Tự trừ kho theo comp, hạn mức comp theo vai trò/ngày, comp theo bàn/khách, đưa giá trị tặng vào báo cáo F&B chính (RPT_FNB_REVENUE), thông báo đẩy cho người duyệt.
