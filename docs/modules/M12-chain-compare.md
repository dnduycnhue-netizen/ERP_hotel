# M12 — So sánh chéo các khách sạn (Q342)

Một bảng, mỗi khách sạn một dòng, cùng một kỳ, để chủ đầu tư/kế toán trưởng/kiểm soát nội bộ thấy khách sạn nào lệch.

## Chỉ số
| Cột | Nguồn |
|---|---|
| Công suất phòng, phòng bán | `pms_daily_stats` (Σ phòng bán ÷ Σ phòng khả dụng) |
| Doanh thu F&B, % giá vốn lý thuyết, % giá vốn ước tính thực tế, AvT ròng | `_fnb_flash_range` (Q337) |
| Mua hàng | phiếu nhập kho `posted`, theo ngày nhận (giờ Việt Nam) |
| Mua hàng / phòng bán | mua hàng ÷ phòng bán |
| Hủy hàng, hủy / doanh thu F&B | phiếu hủy `posted` × giá vốn dòng |
| Cảnh báo đỏ chưa xử lý | `alerts` đỏ chưa xác nhận — **số tồn tại thời điểm xem**, không theo kỳ |

Dòng "Toàn bộ" tính trên tổng (không lấy trung bình cộng các %). Ô tô đỏ = khách sạn kém nhất của cột, chỉ khi có ≥ 2 khách sạn và không hòa.

## Quyền
`chain.compare.view` (nhạy cảm), kiểm **từng khách sạn**: người dùng chỉ thấy các khách sạn họ có quyền này. Không có ở khách sạn nào → `ERR_FORBIDDEN:chain.compare.view`. Vai trò mẫu: owner, sm_owner, internal_audit, chief_accountant, cost_controller, gm, sm_manager. Lưu ý: gm chỉ có quyền ở khách sạn của mình nên chỉ thấy khách sạn đó; muốn thấy cả chuỗi cần gán vai trò ở cấp chuỗi.

## Giao diện
`/{property}/chain-compare` (menu "So sánh khách sạn", nhóm Báo cáo); bộ lọc từ–đến ngày (mặc định từ đầu tháng đến hôm qua, tối đa 366 ngày).

## Giới hạn
Chưa có xuất Excel; chưa có chỉ số doanh thu phòng/ADR/RevPAR (chưa nhận doanh thu phòng từ PMS); chưa có opex/CPOR theo khách sạn; giá vốn F&B dùng giá trần hiện hành như Q337.
