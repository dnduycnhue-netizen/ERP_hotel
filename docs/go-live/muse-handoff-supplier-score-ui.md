# Giao việc cho Muse — Q290: giao diện "Chấm điểm NCC" (làm SONG SONG với Claude Code)

> Người giao: Claude Code (theo yêu cầu Duy: làm song song). Đọc trước: `AGENTS.md`, `docs/modules/M03b-supplier-scorecard.md` (đặc tả đã chốt), `src/features/supplier-score/types.ts` (hợp đồng dữ liệu), `docs/06-UI-UX.md`, và mẫu giao diện sẵn có trong `src/components/procurement/` (ví dụ `po-list.tsx`).

## Cách phối hợp (BẮT BUỘC — để không đạp lên nhau như lần 12/11)

- **Nhánh gốc:** `feat/supplier-score` (đã có đặc tả, kiểu dữ liệu, hàm đọc tạm, chuỗi `vi.supplierScore`). Tạo nhánh của bạn **từ đó**: `feat/muse-supplier-score-ui`. Không làm trên `main`.
- **File của Muse (được sửa):** `src/components/procurement/supplier-score-*.tsx`, `src/app/(app)/[property]/procurement/supplier-scores/**` (trang + loading + error), thêm tab vào `src/components/procurement/procurement-nav.tsx`, và **chỉ thêm khóa mới trong khối `vi.supplierScore`** của `src/i18n/vi.ts` (không đụng khối khác).
- **File của Claude Code (CẤM sửa):** `supabase/**` (migration, seed, pgTAP), `src/features/supplier-score/**` (types.ts, queries.ts), `src/lib/database.types.ts`, `docs/modules/M03b-*`. Cần đổi hợp đồng dữ liệu → **ghi vào "Chuyển Claude Code"** trong báo cáo, không tự sửa `types.ts`.
- **Không** chạy supabase CLI/migration/vercel/SQL trực tiếp. **Không** thêm thư viện mới.
- Giao diện chỉ gọi `listSupplierScores(...)` và `getSupplierScoreDetail(...)` từ `@/features/supplier-score/queries`. Hiện chúng trả **dữ liệu mẫu**; Claude Code sẽ thay bằng RPC thật mà **không đổi chữ ký**, nên giao diện của bạn không phải sửa lại.
- Mỗi task một commit `T-Sxx: ...`; `pnpm lint && pnpm typecheck && pnpm test` xanh trước khi báo xong. Push nhánh của bạn, **không gộp vào main** (Claude Code gộp sau khi review).

## Việc cần làm

### S1. Trang bảng điểm `/<property>/procurement/supplier-scores`
- Server Component gọi `listSupplierScores(propertyId, days)`; `days` lấy từ `searchParams` (`?days=30|60|90|180`, mặc định 90).
- Bảng theo mục 7 đặc tả: NCC · số lần giao · Đúng hạn % · Đủ SL % · Chất lượng % · Giá % · Điểm · Hạng. Dòng `score === null` hiện **"Chưa đủ dữ liệu"** kèm gợi ý (`notEnoughDataHint`), ô `null` hiện `—`.
- Hạng A/B/C/D có màu nhận biết (xanh/vàng/cam/đỏ), **kèm chữ** (không chỉ dựa vào màu). Chọn kỳ bằng ô chọn (`periodOption`).
- Khối "Cách tính" (`methodTitle`/`methodBody`) thu gọn được.
- **Đủ 4 trạng thái:** đang tải (`loading.tsx`), rỗng (`empty`), lỗi (`error` + nút `retry`), có dữ liệu. Trên điện thoại bảng cuộn ngang được, không vỡ bố cục.
- Bấm tên NCC → trang chi tiết.

### S2. Trang chi tiết `/<property>/procurement/supplier-scores/<supplierId>`
- Gọi `getSupplierScoreDetail(...)`: tóm tắt (cùng các chỉ số như bảng) + bảng "Đơn mua gần nhất" (cột: số PO, ngày đặt, ngày hẹn giao, ngày nhận, đúng hạn/trễ, đủ SL %, hàng lỗi %, dòng vượt giá trần `x/y`). PO chưa nhận hiện "Chưa nhận". Nút "Về bảng điểm".
- Không tìm thấy NCC → trạng thái lỗi/404 thân thiện.

### S3. Tab điều hướng + quyền
- Thêm tab **"Chấm điểm NCC"** vào `ProcurementNav`, **chỉ hiện khi `useCan('supplier.score.view')`** (quy tắc 10: kiểm tra quyền, không kiểm tra tên vai trò). Quyền này chưa có trong DB cho tới khi Claude Code xong migration, nên trên môi trường thật tab sẽ **ẩn** — kiểm tra hiển thị bằng cách tạm thời kiểm tra giao diện qua trang trực tiếp (xem S4), **không** bỏ `useCan` để "cho thấy".
- Trang (server) phải tự kiểm tra quyền khi RPC thật có; hiện tại hàm tạm không kiểm, nên chỉ cần để chỗ gọi hàm trong `try/catch` hiển thị trạng thái lỗi.

### S4. Kiểm giao diện
- Chạy `pnpm dev` hoặc mở bản Preview của nhánh bạn; vào thẳng URL trang (tab có thể ẩn do chưa có quyền). Chụp/ghi lại đủ 4 trạng thái (có thể giả lập lỗi bằng cách tạm sửa cục bộ rồi **hoàn tác**, không commit).
- Kiểm tra chuỗi: mọi chữ hiển thị lấy từ `vi.supplierScore.*`; không hard-code tiếng Việt (ESLint sẽ bắt).

## Luật chung

Không hard-code chuỗi (quy tắc 11); mọi số tiền/phần trăm hiển thị lấy nguyên từ dữ liệu, **không tính lại phía JS** (quy tắc 7); không `any`; không tắt ESLint. Dữ liệu mẫu có tên "NCC mẫu … (giả lập)" — đừng hiểu là dữ liệu thật. Lỗi DB/RPC/quyền, hoặc cần đổi kiểu dữ liệu → ghi vào "Chuyển Claude Code".

## Báo cáo cuối

Bảng S1–S4 Đạt/Không đạt/Không kiểm được + lý do + commit; lỗi mới (mức độ, lớp UI/DB-RPC/quyền); **Chuyển Claude Code**; **Cần Duy quyết**; lệnh đã chạy + kết quả thật; việc bỏ dở và vì sao. Báo cáo: `docs/go-live/muse-report-supplier-score-ui.md` (commit trên nhánh của bạn).
