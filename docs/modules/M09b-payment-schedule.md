# M09b — Lịch thanh toán (P2, Q318)

> Trạng thái: **đặc tả do Claude Code soạn 01/12/2026** theo yêu cầu "làm chức năng tiếp theo" của Duy (PRD P2 "lịch thanh toán"). Chỉ ĐỌC: không tạo chứng từ, không đổi sổ công nợ. Tận dụng sổ `ap_ledger` đã có (cách phân bổ FIFO của `export_payables`), đề nghị thanh toán (`payment_requests`) và lịch hợp đồng dịch vụ (`service_schedules`).

## 1. Mục đích

Kế toán/quản lý thấy **tuần nào phải chi bao nhiêu cho ai**: công nợ quá hạn, tuần này, 8 tuần tới; phần nào đã có đề nghị thanh toán đang chờ duyệt/chờ chi; và khoản dịch vụ định kỳ sắp đến hạn **chưa có hóa đơn** (dự báo). Mục tiêu: lập kế hoạch tiền mặt và ưu tiên thanh toán, không bỏ sót hạn.

## 2. Quy tắc

1. Nguồn công nợ mở = `ap_ledger` của pháp nhân của khách sạn tại ngày hôm nay (Asia/Ho_Chi_Minh): mỗi dòng dương là một khoản phải trả với hạn `coalesce(due_date, entry_date)`; tổng các dòng âm của NCC (thanh toán, trả hàng, tạm ứng…) **trừ dần vào các khoản cũ nhất trước** (FIFO theo hạn) — cùng cách `export_payables`. Chỉ giữ phần còn lại > 0.
2. Nhóm theo hạn: **Quá hạn** (hạn < hôm nay), rồi từng tuần bắt đầu hôm nay (`tuần 1` = hôm nay … +6 ngày, …) tới `p_weeks` tuần (mặc định 8, tối đa 26), rồi **Xa hơn**.
3. Mỗi nhóm trả tổng và danh sách theo NCC (tổng còn lại, hạn sớm nhất).
4. `requested` mỗi NCC = tổng `payment_requests` trạng thái `submitted`/`approved` (chưa `paid`/`cancelled`). `Chưa có đề nghị` = tổng công nợ mở − tổng `requested` (không âm). Không phân bổ đề nghị vào từng khoản (đề nghị gom theo NCC và hạn).
5. **Dự báo dịch vụ:** các dòng `service_schedules` trạng thái `scheduled`/`performed`/`accepted` (chưa `invoiced`/`paid`/`skipped`) có `due_date` trong khoảng của lịch, số tiền = `service_contracts.amount_per_cycle`. Đây là khoản **chưa vào công nợ** nên tách riêng, không cộng vào tổng công nợ.
6. Quyền: `ap.view`. Không có quyền ghi mới.

## 3. RPC

`payment_schedule(p_property uuid, p_weeks integer default 8)` →
`{ ok, as_of, weeks, summary:{ total_open, overdue, due_7d, due_30d, requested, unrequested, service_forecast }, buckets:[{ key ('overdue'|'w1'…|'later'), from, to, total, suppliers:[{ supplier_id, code, name, amount, earliest_due }] }], requests:[{ supplier_id, code, name, status, total, due_date, doc_no }], service:[{ due_date, title, supplier_name, amount, status }] }`.
Mã lỗi: `ERR_FORBIDDEN:ap.view` (42501), `ERR_INVALID_VALUE` (`p_weeks` ngoài 1–26).

## 4. Màn hình

Tab **"Lịch thanh toán"** trong khu Tài chính: `/<KS>/finance/schedule`. Thẻ tổng (Còn phải trả, Quá hạn, Đến hạn 7 ngày, 30 ngày, Đã có đề nghị, Chưa có đề nghị), bảng theo nhóm hạn (mở rộng xem từng NCC), danh sách đề nghị đang chờ, dự báo dịch vụ chưa có hóa đơn, nút "Tạo đề nghị thanh toán" sang trang đề nghị. Đủ 4 trạng thái màn hình.

## 5. Ngoài phạm vi

Tự tạo đề nghị/đợt chi theo lịch, nhắc việc, dự báo doanh thu (dòng tiền ròng), nhập ngày dự kiến chi riêng, lịch chi theo ngân hàng, xuất Excel riêng cho lịch này.
