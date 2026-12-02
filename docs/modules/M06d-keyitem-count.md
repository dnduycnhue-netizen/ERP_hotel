# M06d — Kiểm kê cuối ngày Key Items (P2, Q324)

> Trạng thái: **đặc tả do Claude Code soạn 02/12/2026** theo yêu cầu "làm chức năng tiếp theo" của Duy. Nguồn quy tắc: `docs/05-BUSINESS-RULES.md` §6.2. Là bản **tổng quát** của cân rượu (M06b) cho **bếp/nhà hàng**: đếm theo đơn vị kho thay vì cân. **Chỉ báo cáo, KHÔNG tự điều chỉnh kho, chưa khóa ca, chưa ảnh.** Mã việc: **Q324**.

## 1. Mục đích

Cuối ngày nhân viên bếp/nhà hàng đếm các **Key Items** còn lại (thịt, hải sản, đồ khô đắt tiền…) cộng 1–3 mã ngẫu nhiên; hệ thống so **thực dùng** (đầu kỳ + nhập − đếm cuối) với **lý thuyết** (bán + tặng món đã duyệt × định mức) và báo lệch. Người đếm **mù**: không thấy số sổ, lý thuyết, chênh lệch hay chiều lệch.

## 2. Quy tắc

1. Mỗi **kho `outlet`** mỗi **ngày nghiệp vụ** (Asia/Ho_Chi_Minh, giờ máy chủ) một phiếu (`keyitem_count_sessions`); chỉ phiếu hôm nay.
2. **Danh sách đếm** chốt lúc mở phiếu: mặt hàng `is_key_item` đang hoạt động **có tồn > 0 hoặc có phát sinh kho trong 30 ngày** tại kho đó (không gồm rượu cân được — đã có phiếu cân riêng, M06b) + tối đa **3 mã ngẫu nhiên** (không phải Key Item, có tồn > 0, chọn ổn định theo mã phiếu). Kho không có mặt hàng nào → `ERR_KEYCOUNT_NO_ITEMS`.
3. Đếm theo **đơn vị kho** (`stock_uom`), số không âm ≤ 10.000.000, tối đa 4 chữ số thập phân. Nộp khi mọi dòng đã có số (`ERR_KEYCOUNT_INCOMPLETE`).
4. **Phiếu đầu tiên** của kho là **mốc gốc**: lưu số đếm, chưa tính lệch.
5. Từ phiếu thứ hai: `đầu kỳ` = số đếm của phiếu đã nộp liền trước; `nhập/xuất` = Σ `stock_moves.qty` của kho (bỏ `adjust_count`) sau lúc nộp phiếu trước (lĩnh vào, chuyển, hủy, xuất mục đích đều nằm đây); `thực dùng = đầu kỳ + nhập/xuất − đếm cuối`; `lý thuyết` = Σ (số lượng bán chưa void + tặng món đã duyệt) × định mức dòng công thức trực tiếp × `(1 + hao hụt %)`, theo phiên bản công thức hiệu lực tại ngày bán, đổi về đơn vị kho (dòng công thức dùng `stock_uom` hoặc `recipe_uom` kèm `stock_to_recipe`; đơn vị khác → đếm vào `unconverted_lines`); `lệch = thực dùng − lý thuyết`; `lệch % = lệch ÷ lý thuyết`.
6. **Vượt ngưỡng:** lý thuyết > 0 và |lệch %| > **3%** (hồ sơ `without_cc` nhân 0,7 = 2,1%); lý thuyết = 0 và |lệch| > **0,5 đơn vị kho**. (Mã cố định; cấu hình theo nhóm hàng làm sau — Q324.)
7. Có dòng vượt ngưỡng và chưa đếm lại → phiếu `recount`, dòng đánh `needs_recount` (chỉ báo "cần đếm lại", không số/chiều lệch); đếm lại **đúng một lần** (số lần đầu lưu ở `first_counted_qty`).
8. Sau lần nộp thứ hai nếu **vẫn lệch** → `need_reason`: người đếm chọn **lý do** cho từng dòng lệch (`forgot_waste`, `pos_wrong_item`, `guest_return`, `tasting`, `unknown`, kèm ghi chú tùy chọn), nộp lần cuối → `submitted` + cảnh báo `KEYITEM_VARIANCE` (vàng) cho quản lý. Hết dòng lệch thì nộp thẳng, không cảnh báo.
9. Phiếu đã nộp không sửa; người có `keycount.review` **hủy** được (lý do ≥ 5 ký tự); phiếu hủy bị bỏ qua khi tìm "phiếu trước".
10. RLS bật, chỉ SELECT cho `keycount.review`; người đếm đọc qua `keyitem_count_today` (tối thiểu).

## 3. Quyền (mã mới)

| Mã | Làm được | Gán cho |
|---|---|---|
| `keycount.perform` | Mở phiếu, đếm, nhập lý do, nộp (mù) | `chef`, `sm_kitchen`, `outlet_head`, `bartender` |
| `keycount.review` | Xem kết quả/chênh lệch, hủy phiếu | `gm`, `owner`, `cost_controller`, `internal_audit`, `sm_manager`, `sm_owner` |
| `alert.receive.keyitem_variance` | Nhận cảnh báo lệch | như `keycount.review` |

`outlet_head` **không** có `keycount.review` để người đếm không thấy số lệch.

## 4. RPC

`keyitem_count_open(p_property, p_warehouse)` · `keyitem_count_today(p_property, p_warehouse)` (người đếm, không có số sổ) · `keyitem_count_save_line(p_session, p_item, p_qty)` · `keyitem_count_set_reason(p_session, p_item, p_reason, p_note)` · `keyitem_count_submit(p_session)` → `{ ok, status: recount|need_reason|submitted, over_items }` · `keyitem_count_review_list(p_property, p_from, p_to)` · `keyitem_count_review_get(p_session)` · `keyitem_count_void(p_session, p_reason)`.
Mã lỗi: `ERR_FORBIDDEN:<quyền>`, `ERR_INVALID_VALUE`, `ERR_INVALID_STATUS`, `ERR_KEYCOUNT_NOT_FOUND`, `ERR_KEYCOUNT_NO_ITEMS`, `ERR_KEYCOUNT_INCOMPLETE`, `ERR_KEYCOUNT_REASON_REQUIRED`.

## 5. Màn hình

- Mobile `/m/<KS>/restaurant/key-count` (link trong hub Nhà hàng mobile): chọn kho (nếu > 1) → danh sách mặt hàng, ô số lượng + đơn vị; cần đếm lại hoặc cần lý do hiện nhãn; nộp.
- Văn phòng `/<KS>/restaurant/key-count` (tab "Kiểm kê Key Items"): danh sách phiếu (lọc có lệch), chi tiết phiếu với đầu kỳ, nhập/xuất, đếm, thực dùng, lý thuyết, lệch, lý do, nút Hủy.
- Đủ 4 trạng thái màn hình.

## 6. Ngoài phạm vi

Ảnh bắt buộc khi lệch, khóa ca khi lệch, bắt buộc có `pos_imports` của ca trước, phiếu theo ca (hiện một phiếu/ngày), ngưỡng theo nhóm hàng (thịt cá 3%, rau 5%) và cấu hình được, công thức đệ quy (món con), tự điều chỉnh kho, danh sách đếm cấu hình riêng từng outlet.
