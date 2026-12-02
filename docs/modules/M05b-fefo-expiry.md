# M05b — FEFO và hàng sắp hết hạn (P2, Q326)

> Trạng thái: **đặc tả do Claude Code soạn 02/12/2026** theo yêu cầu "làm chức năng tiếp theo" của Duy. Chỉ ĐỌC: không đổi tồn kho, không bảng mới, không mã quyền mới (dùng `stock.view_qty`). Mã việc: **Q326**.

## 1. Mục đích

Hàng có hạn dùng (sữa, thịt, rau…) quản lý theo lô (`items.track_lot`, bảng `lots` có `expiry_date`). Nguyên tắc FEFO: hết hạn trước, xuất trước. Chức năng cho thủ kho/quản lý thấy **lô đã hết hạn và sắp hết hạn** theo kho và nhận **gợi ý lấy từ lô nào** khi xuất.

## 2. Quy tắc

1. **Báo cáo** (`stock_expiry_report`): lô còn tồn > 0, có hạn dùng, hạn ≤ hôm nay + N ngày (N từ 1 đến 365; giao diện chọn 7/14/30/60/90, mặc định 30), theo ngày Asia/Ho_Chi_Minh. Trạng thái `expired` (hạn < hôm nay) hoặc `near`. Sắp theo hạn tăng dần. Lô không ghi hạn dùng và lô tồn 0 không có trong báo cáo.
2. **Lô xuất tiếp theo** (`is_next`): với mỗi cặp kho + mặt hàng, lô còn hạn có hạn sớm nhất. Lô đã hết hạn không bao giờ là "xuất tiếp theo".
3. **Gợi ý xuất** (`stock_fefo_suggest`): cho kho + mặt hàng + số lượng, lấy lần lượt lô hạn sớm nhất, lô chưa ghi hạn xếp cuối, **bỏ lô đã hết hạn** (xử lý bằng phiếu hủy, không xuất dùng). Trả `shortage` nếu không đủ, `expired_qty` (lượng quá hạn bị bỏ qua), `unlotted_qty` (tồn không quản lý theo lô). Chỉ gợi ý; phiếu xuất vẫn do người dùng chọn lô.
4. Quyền `stock.view_qty` (thủ kho mù giá vẫn dùng được); báo cáo chỉ gồm kho mà người dùng có quyền xem số lượng. Người không có quyền: trang trả 404 (layout), RPC trả `ERR_FORBIDDEN:stock.view_qty`.

## 3. RPC

| RPC | Tham số | Trả về |
|---|---|---|
| `stock_expiry_report` | `p_property_id, p_days default 30, p_warehouse_id default null` | `{ ok, days, today, expired_count, near_count, rows:[{warehouse_*, item_*, uom, lot_id, lot_no, expiry_date, days_left, qty, status, is_next}] }` |
| `stock_fefo_suggest` | `p_property_id, p_warehouse_id, p_item_id, p_qty` | `{ ok, requested, suggested, shortage, expired_qty, unlotted_qty, lines:[{lot_id, lot_no, expiry_date, days_left, qty_available, qty_take}] }` |

Mã lỗi: `ERR_FORBIDDEN:stock.view_qty` (42501), `ERR_INVALID_VALUE`.

## 4. Giao diện

Tab "Hạn dùng" trong khu Kho (`/<KS>/inventory/expiry`, hiện khi có `stock.view_qty`): bộ lọc số ngày + kho, hai thẻ đếm (đã hết hạn / sắp hết hạn), bảng lô (thẻ đỏ/vàng, nhãn "Xuất trước"), và form "Gợi ý xuất theo FEFO" chọn từ các cặp kho + mặt hàng đang có lô trong báo cáo.

## 5. Chưa làm

Xem Q326: cảnh báo/thông báo hằng ngày, chặn hoặc cảnh báo khi phiếu xuất chọn lô không phải FEFO, tự điền lô vào phiếu xuất, hạn dùng mặc định theo `shelf_life_days`.
