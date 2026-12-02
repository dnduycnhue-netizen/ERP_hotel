# M09c — Ngân sách chi phí vận hành (P2, Q330)

> Trạng thái: **đặc tả do Claude Code soạn 02/12/2026** theo yêu cầu "làm chức năng tiếp theo" của Duy (PRD P2: "ngân sách"). Dùng lại báo cáo `RPT_OPEX` làm nguồn chi phí thực tế: **không ghi thêm dữ liệu chi phí**. Mã việc: **Q330**.

## 1. Mục đích

Chủ đầu tư/tổng quản lý đặt ngân sách mỗi tháng cho từng khoản mục chi phí và thấy ngay: đã dùng bao nhiêu, vượt hay còn, cuối tháng sẽ ra sao nếu giữ nhịp hiện tại.

## 2. Quy tắc

1. Ngân sách theo **khách sạn × tháng × khoản mục** (`opex_budgets`, unique ba cột). Tiền `numeric(18,2)`, ≥ 0.
2. Chỉ lập/sửa/sao chép **từ tháng hiện tại trở đi** (giờ Asia/Ho_Chi_Minh) và tối đa 12 tháng tới: tháng đã qua → `ERR_BUDGET_LOCKED`; xa hơn 12 tháng → `ERR_INVALID_VALUE`. Có nhật ký `audit_log` mọi thay đổi.
3. **Thực tế** = tổng `total_cost` của `RPT_OPEX` cùng tháng gộp theo khoản mục (xuất kho mục đích + hủy hàng, dịch vụ đã nghiệm thu, hóa đơn đã duyệt có khoản mục trên đơn mua). Chi phí chưa gắn khoản mục hiện thành dòng "Chưa phân khoản mục".
4. **Tình trạng** mỗi dòng: `ok` (dưới 80% ngân sách), `warn` (từ 80% đến hết ngân sách), `over` (vượt; ngân sách 0 mà đã chi cũng là vượt), `no_budget` (có chi phí nhưng chưa có ngân sách). Chênh lệch = thực tế − ngân sách; đã dùng % = thực tế ÷ ngân sách (không tính khi ngân sách 0).
5. **Dự báo cuối tháng** (chỉ tháng hiện tại) = thực tế ÷ số ngày đã qua × số ngày trong tháng; dòng chưa vượt nhưng dự báo vượt được gắn "Dự báo vượt". Chỉ để tham khảo (chi phí không đều theo ngày).
6. **Sao chép** từ tháng khác sang tháng đích: chỉ điền khoản mục chưa có ngân sách, không ghi đè.
7. Chỉ báo cáo, **không tự chặn chi, không cảnh báo tự động**.

## 3. Quyền (mã mới)

| Mã | Làm được | Gán cho |
|---|---|---|
| `budget.manage` | Lập/sửa/sao chép + xem so sánh | `gm`, `sm_manager`, `cost_controller`, `chief_accountant` |
| `budget.view` | Chỉ xem so sánh | `owner`, `sm_owner`, `internal_audit`, `accountant` |

Người chỉ có quyền ngân sách vẫn thấy mục "Tài chính" ở sidebar và được chuyển thẳng tới trang Ngân sách.

## 4. RPC

| RPC | Tham số | Trả về / quyền |
|---|---|---|
| `budget_get` | `p_property, p_month 'YYYY-MM'` | `budget.manage`/`budget.view`: `{ ok, month, editable, is_current_month, rows[], categories[] (chỉ người lập), totals }` |
| `budget_save` | `p_property, p_month, p_lines [{expense_category_id, amount\|null}]` | `budget.manage`: `{ ok, saved, deleted }`; `amount` null = xóa dòng |
| `budget_copy` | `p_property, p_from, p_to` | `budget.manage`: `{ ok, copied }` |

Mã lỗi: `ERR_FORBIDDEN:<quyền>` (42501), `ERR_INVALID_VALUE`, `ERR_BUDGET_LOCKED`.

## 5. Giao diện

Tab "Ngân sách" trong khu Tài chính (`/<KS>/finance/budget`, 404 nếu không có `budget.*`): chọn tháng, thẻ tổng, bảng so sánh (nhãn màu), khối "Lập ngân sách" (ô số tiền theo khoản mục, thêm khoản mục, Lưu chỉ gửi dòng đổi, Sao chép từ tháng trước).

## 6. Chưa làm

Xem Q330: ngân sách theo cost center, theo CPOR (chi phí trên phòng-đêm), cảnh báo tự động `BUDGET_OVER`, duyệt ngân sách nhiều bước, ngân sách năm/quý, ngân sách doanh thu.
