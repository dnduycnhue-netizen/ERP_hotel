# M06e — Buffet theo mẻ (P2, Q325)

> Trạng thái: **đặc tả do Claude Code soạn 02/12/2026** theo yêu cầu "làm chức năng tiếp theo" của Duy. Bổ sung cho M06 (phiên buffet). **Không tạo bút toán kho, không mã quyền mới.** Mã việc: **Q325**.

## 1. Mục đích

Phiên buffet hiện chỉ ghi doanh thu theo khách khi đóng phiên nên báo cáo F&B không có giá vốn buffet. Bếp nấu theo mẻ và thường dư; chỗ thất thoát (nấu thừa, bỏ phí) không ai thấy. Chức năng này cho bếp ghi **từng mẻ** trong phiên và **số phần còn thừa** cuối phiên để tính: phần đã nấu, phần ăn hết, phần bỏ phí, giá vốn thật của phiên, giá vốn mỗi khách.

## 2. Quy tắc

1. Chỉ ghi mẻ cho **món nằm trong thực đơn phiên** (`buffet_session_dishes`), khi phiên `planned`/`open`. Ghi mẻ đầu tiên đổi phiên `planned` → `open`.
2. Số phần của mẻ: nhập tay (> 0, tối đa 4 chữ số thập phân) hoặc để trống = `recipes.portions_per_batch` của món; cả hai trống → `ERR_INVALID_VALUE` (xem Q167).
3. **Hủy mẻ** ghi nhầm: lý do bắt buộc, chỉ khi phiên chưa đóng; mẻ hủy giữ lại trong danh sách nhưng không tính vào tổng.
4. **Số phần thừa** theo món (upsert, mỗi món một dòng): ≥ 0 và **không vượt tổng phần đã nấu** của món (`ERR_BUFFET_LEFTOVER_OVER`); sửa được cả khi phiên đã đóng (chỉ là số liệu báo cáo), không khi phiên đã hủy.
5. **Giá vốn/phần** = `_restaurant_foodcost_list` (giá trần hiện hành, định lượng 1 mẻ ÷ `portions_per_batch`). Món chưa tính được (thiếu công thức hoặc giá) → `has_unknown_cost`, không cộng vào tổng giá vốn, không tính tỷ lệ giá vốn/doanh thu.
6. Tổng kết: `cost_cooked = Σ đã nấu × giá vốn/phần`; `cost_waste = Σ thừa × giá vốn/phần`; `waste_pct = cost_waste ÷ cost_cooked` (chỉ khi đã nhập phần thừa cho mọi món có mẻ); `cost_per_guest = cost_cooked ÷ số khách`; `foodcost_pct = cost_cooked ÷ doanh thu buffet` (doanh thu từ `dish_sales` nguồn `buffet`, chưa void).
7. Ghi chỉ qua RPC (write guard + RLS chỉ-SELECT). Không đụng `stock_moves`.

## 3. Dữ liệu

`buffet_batches` (phiên, món, `portions`, `note`, `status` active|voided, `void_reason`, người/giờ hủy) và `buffet_leftovers` (phiên, món, `leftover_portions`, `note`; unique phiên+món).

## 4. RPC

| RPC | Quyền | Ghi chú |
|---|---|---|
| `buffet_batch_record(p_property_id, p_session_id, p_recipe_id, p_portions, p_note)` | `restaurant.buffet.manage` | `{ ok, id, portions }` |
| `buffet_batch_void(p_property_id, p_batch_id, p_reason)` | `restaurant.buffet.manage` | `{ ok, id }` |
| `buffet_leftover_save(p_property_id, p_session_id, p_lines jsonb)` | `restaurant.buffet.manage` | `[{recipe_id, leftover_portions, note}]` → `{ ok, lines }` |
| `buffet_session_batches_get(p_property_id, p_session_id)` | `restaurant.view` | từng món + danh sách mẻ + tổng kết |

Mã lỗi: `ERR_FORBIDDEN:<quyền>` (42501), `ERR_INVALID_VALUE`, `ERR_INVALID_STATUS`, `ERR_BUFFET_DISH_NOT_IN_SESSION`, `ERR_BUFFET_LEFTOVER_OVER`.

## 5. Giao diện

Khối "Mẻ nấu và giá vốn buffet" (`buffet-batches-panel.tsx`) ở chi tiết phiên desktop `/<KS>/restaurant/buffet/<id>` và mobile `/m/<KS>/restaurant/buffet`: bảng theo món, thẻ tổng kết, form ghi mẻ, danh sách mẻ (hủy kèm lý do), form số phần thừa. Người chỉ có `restaurant.view` xem được, không thấy nút ghi.

## 6. Chưa làm

Xem Q325: đưa giá vốn buffet vào `RPT_FNB_REVENUE`, cảnh báo bỏ phí vượt ngưỡng, tự trừ kho theo mẻ, người nấu cụ thể.
