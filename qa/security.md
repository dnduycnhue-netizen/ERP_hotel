# Kiểm toán bảo mật white-box (P4) — 2026-12-13

Phương pháp: đọc code, truy vấn catalog production chỉ đọc (`supabase db query --remote --read-only`), `pnpm audit`. Chưa khai thác thử bằng phiên người dùng thật (xem "Chưa kiểm").

## Đạt (có bằng chứng)
- 100% bảng `public` bật RLS; không có view `anon` truy cập; `anon` không có grant bảng nào.
- `authenticated` không có INSERT/UPDATE/DELETE trên bất kỳ bảng nào → mọi ghi đi qua RPC.
- Sổ cái `stock_moves` (3 trigger), `ap_ledger` (2), `audit_log` (1), `interco_ledger` (1) có trigger chặn sửa/xóa.
- Mọi hàm SECURITY DEFINER đều cố định `search_path`.
- Bucket `evidence`, `attachments` riêng tư; policy đọc theo `attachment.view` + phạm vi khách sạn.
- Service role chỉ nằm trong Edge Function; không có `SERVICE_ROLE` trong `src/`. Không có `dangerouslySetInnerHTML`/`eval`. `.env` không bị commit; git history không có JWT.
- `v_count_sheet`, `v_count_result` không phải security_invoker nhưng không cấp quyền cho `anon`/`authenticated` (dùng nội bộ trong RPC) → không lộ.

## Phát hiện

### SEC-01 — High — [ĐÃ SỬA bởi migration 646, chờ áp production] — `report_build_daily(p_property_id, p_date)` không kiểm quyền, trả báo cáo ngày của KHÁCH SẠN BẤT KỲ
- Bằng chứng: ACL có `authenticated=X`; thân hàm không có `has_perm/require_perm/my_property_ids`; kết thúc `return v_payload` (chi mua hôm qua, công nợ đến hạn 7 ngày, danh sách đỏ, hợp đồng sắp hết hạn…). Cấp quyền ở `20261109370000_reports.sql:1006-1007`.
- Hậu quả: bất kỳ người đã đăng nhập (kể cả vai trò đếm/nhận hàng "mù") đọc được số tiền của mọi khách sạn/pháp nhân bằng cách gọi `/rest/v1/rpc/report_build_daily`. Vi phạm quy tắc vàng 5, 9, 10. Hàm còn GHI `report_snapshots` (dùng cờ bypass).
- Sửa: thêm `require_perm(p_property_id, 'report.view...')` đầu hàm, hoặc thu hồi `authenticated` và chỉ cho cron/`service_role`. pgTAP: vai trò không quyền gọi phải nhận `ERR_FORBIDDEN`.
- Trạng thái: ĐÃ XÁC NHẬN QUA MÃ + ACL; chưa chạy PoC.

### SEC-02 — High — [ĐÃ SỬA bởi migration 646, chờ áp production] — `_restaurant_foodcost_list(p_property_id)` lộ giá vốn món ăn, không kiểm quyền
- Bằng chứng: SECURITY DEFINER, `authenticated=X`, thân hàm chỉ join theo `org_id` của khách sạn truyền vào, không có kiểm quyền.
- Hậu quả: người không có `stock.view_value` xem được giá vốn công thức/nguyên liệu (phá nguyên tắc "mù" ở tầng dữ liệu). Cùng nhóm: `_restaurant_expand_recipe` (công thức, cần xác minh có lộ số lượng), `_minibar_price_at` (bảng giá minibar, Low).
- Sửa: thu hồi `execute` của `authenticated` trên các hàm có tiền tố `_` (hàm trợ giúp nội bộ), chỉ RPC công khai mới cấp. Làm hàng loạt bằng một migration + pgTAP kiểm `has_function_privilege('authenticated', ...)` = false cho mọi hàm `_*`.

### SEC-03 — Medium — [ĐÃ SỬA bởi migration 646, chờ áp production] — Hàm bảo trì/cron gọi được bởi mọi người đã đăng nhập
- Bằng chứng: `notification_send_digest`, `notification_send_digest_all`, `notification_worker`, `notification_dispatch_pending`, `minibar_reconcile_all`, `advance_overdue_maintenance`, `service_maintenance`, `temp_code_maintenance` đều có `authenticated=X`, thân hàm không kiểm quyền.
- Hậu quả: người dùng thường kích hoạt gửi email/push/Zalo hàng loạt cho mọi khách sạn (spam, tốn hạn mức Resend), đổi trạng thái tạm ứng sang quá hạn sớm/trễ không theo lịch, và `notification_send_digest` trả `body` nội dung bản tin của khách sạn khác.
- Sửa: `revoke execute ... from authenticated` cho nhóm này; `pg_cron` chạy bằng quyền `postgres` nên không ảnh hưởng.

### SEC-04 — Medium — [ĐÃ SỬA bởi migration 646, chờ áp production] — `user_has_perm(p_user_id, ...)` cho phép dò quyền của người khác
- `authenticated=X`; tham số `p_user_id` tùy ý. Lộ cấu trúc phân quyền (ai là quản trị). Edge Function dùng bản này bằng service role nên có thể thu hồi quyền của `authenticated`.

### SEC-05 — Medium — [ĐÃ SỬA bởi migration 646, chờ áp production] — pgTAP cài trong schema `public` trên production
- `pgtap` ở `public` → hàng trăm hàm `_*`, `throws_ok`, `runtests`… hiện qua PostgREST `/rpc` cho cả `anon`. Không có khai thác trực tiếp (anon không có quyền bảng) nhưng mở rộng bề mặt tấn công không cần thiết.
- Sửa: `drop extension pgtap` trên production (test chạy bằng rehearsal rollback cài tạm trong transaction) hoặc chuyển sang schema `extensions` và thu hồi `anon`.

### SEC-06 — Medium — Thư viện `xlsx` (SheetJS) có 2 lỗ hổng high, không có bản vá trên npm
- `pnpm audit --prod`: GHSA-4r6h-8v6p-xvw6 (prototype pollution, <0.19.3) và GHSA-5pgg-2g8v-p4x9 (ReDoS, <0.20.2). Bản npm dừng ở 0.18.5.
- Dùng để ĐỌC file người dùng tải lên ở `src/lib/master/bulk-import.ts:179`, `src/lib/import/xlsx.ts:23`, `src/components/inventory/pos-import-form.tsx:113` (chạy trên trình duyệt người nhập, không phải máy chủ) → rủi ro chủ yếu là treo tab/ô nhiễm prototype cục bộ khi mở file độc hại.
- Sửa: dùng bản từ CDN chính chủ SheetJS (≥0.20.3) — cần ADR theo AGENTS.md mục 2 — hoặc giới hạn dung lượng file trước khi `read`.

### SEC-07 — Low — Không có header bảo mật
- `next.config.ts` không đặt `Content-Security-Policy`, `X-Frame-Options/frame-ancestors`, `Referrer-Policy`, `X-Content-Type-Options`. App chứa dữ liệu tài chính nên nên thêm (clickjacking).

### SEC-08 — Low — Bucket Storage không giới hạn dung lượng/loại file
- `file_size_limit` và `allowed_mime_types` đều `null` ở `evidence`, `attachments`. Policy INSERT chỉ kiểm thư mục theo pháp nhân + thuộc khách sạn, không kiểm quyền. Người dùng có thể tải file lớn/bất kỳ định dạng.
- Sửa: đặt giới hạn (vd 10 MB; jpeg/png/webp/pdf).

### SEC-09 — Low — So sánh secret không hằng thời gian
- `supabase/functions/send-notification/index.ts` so `x-notification-secret !== sharedSecret`. `bootstrap-initial-org` đã dùng `tokenMatches` hằng thời gian → nên dùng chung.

### SEC-10 — Info — 5 bảng bật RLS nhưng không có policy
- `approval_rules`, `alert_rules`, `doc_sequences`, `item_code_sequences`, `settings`: mặc định từ chối mọi truy cập trực tiếp, truy cập qua RPC definer. Đúng thiết kế; ghi lại để khỏi nhầm là thiếu sót.

## Chưa kiểm (nói thẳng giới hạn)
- Chưa chạy PoC bằng phiên người dùng thật (cần môi trường test hoặc transaction rollback có xin phép). SEC-01..04 dựa trên ACL + mã nguồn; nên xác nhận bằng một pgTAP.
- Chưa duyệt từng RPC trong 371 hàm về IDOR (heuristic chỉ bắt hàm KHÔNG có dấu hiệu kiểm quyền; hàm có `has_perm` nhưng sai property/pháp nhân chưa được kiểm).
- Chưa kiểm: rate limit đăng nhập (do Supabase Auth), fuzz input, race condition, webhook, quét secret bằng gitleaks, semgrep, CORS của PostgREST.
- Chưa kiểm logic nghiệp vụ (P3) và chưa chạy P5 (tấn công mô phỏng).

## Trạng thái sửa (cập nhật 2026-12-13)
| Mã | Trạng thái |
|---|---|
| SEC-01..05 | Sửa trong migration 646 + pgTAP `security_function_exposure_test` (đỏ khi không có migration: 2/9 đạt; xanh khi có: 9/9). Chưa áp production. |
| SEC-06..09 | Open |

Ghi chú khi sửa: `report_refresh_stock_card_mv` ban đầu bị đưa nhầm vào danh sách thu hồi; test cũ cho thấy đây là RPC người dùng có kiểm quyền `report.view.rpt_stock_card` nên đã bỏ ra.
