# Giao việc cho Muse — Q293: giao diện "Báo giá hằng ngày" (làm SONG SONG với Claude Code)

> Người giao: Claude Code (theo yêu cầu Duy: làm song song). Đọc trước: `AGENTS.md`, `docs/modules/M03c-daily-quotes.md` (đặc tả đã chốt), `src/features/daily-quote/types.ts` + `schema.ts` (hợp đồng), `docs/06-UI-UX.md`, và mẫu giao diện sẵn có trong `src/components/procurement/` (ví dụ `supplier-score-list.tsx`, `po-list.tsx`).

## Cách phối hợp (BẮT BUỘC)

- **Nhánh gốc:** `feat/daily-quotes` (đã có đặc tả, kiểu dữ liệu, Zod schema, hàm đọc và Server Action tạm, chuỗi `vi.dailyQuote`). Tạo nhánh của bạn từ đó: `feat/muse-daily-quotes-ui`. Không làm trên `main`.
- **File của Muse (được sửa):** `src/components/procurement/daily-quote-*.tsx`, `src/app/(app)/[property]/procurement/quotes/**` (trang + loading + error), thêm tab vào `src/components/procurement/procurement-nav.tsx`, và **chỉ thêm khóa mới trong khối `vi.dailyQuote`** của `src/i18n/vi.ts` (không đụng khối khác).
- **File của Claude Code (CẤM sửa):** `supabase/**`, `src/features/daily-quote/**` (types.ts, schema.ts, queries.ts, actions.ts), `src/lib/database.types.ts`, `src/i18n/errors.vi.ts`, `docs/modules/M03c-*`. Cần đổi hợp đồng → ghi vào "Chuyển Claude Code" trong báo cáo, không tự sửa.
- **Không** chạy supabase CLI/migration/vercel/SQL trực tiếp, **không** thêm thư viện. Giao diện chỉ gọi `getQuoteCompare`, `getQuoteFormOptions` (queries) và `saveQuoteAction`, `selectQuoteAction`, `withdrawQuoteAction` (actions). Hiện chúng trả **dữ liệu/kết quả mẫu**; Claude Code sẽ thay bằng RPC thật **không đổi chữ ký**.
- **Lưu ý bài học Q290:** trang Server Component truyền hàm (`cell`, `onClick`…) xuống Client Component sẽ lỗi trên production ("Minified React error #441"). Component có hàm/trạng thái phải là `"use client"`. Dùng `pnpm build` + chạy thử `pnpm start`/Preview để kiểm; mô tả rõ nếu không kiểm được bằng trình duyệt.
- Mỗi task một commit `T-Qxx: ...`; `pnpm lint && pnpm typecheck && pnpm test` xanh. Push nhánh của bạn, **không gộp vào main** (Claude Code gộp sau khi review).

## Việc cần làm

### Q1. Trang `/<property>/procurement/quotes`
- Server Component gọi `getQuoteCompare(propertyId, date)`; `date` từ `searchParams` (`?date=yyyy-mm-dd`, bỏ trống = hôm nay; giá trị sai định dạng về hôm nay). Ô chọn ngày; nhãn "Hôm nay" (`todayBadge`) khi `isToday`, ngày cũ hiện `pastDayNote` và **ẩn mọi nút ghi**.
- Mỗi mặt hàng một khối: tên/mã/đơn vị, thống kê thấp/cao/trung bình/chênh lệch % (`stats`), nhãn số NCC (`supplierCount.enough` / `notEnough`), danh sách báo giá (NCC, đơn giá, người nhập, trạng thái, ghi chú). **Giá thấp nhất** nổi bật (`isLowest`, kèm chữ `lowest`, không chỉ dựa vào màu); báo giá `selected` có huy hiệu "Đã chọn" và hiện `selectReason` nếu có; báo giá `withdrawn` mờ đi.
- **Đủ 4 trạng thái:** đang tải (`loading.tsx`), rỗng (`empty`), lỗi (`error.tsx` luôn hiện `vi.dailyQuote.error` + nút thử lại — nhớ production che `error.message`), có dữ liệu. Trên điện thoại không vỡ bố cục (khối xếp dọc, bảng cuộn ngang nếu cần).
- Số tiền/phần trăm chỉ **hiển thị** (định dạng `vi-VN`), không tính lại ở JS (quy tắc 7). Ngày `yyyy-mm-dd` đổi sang `dd/mm/yyyy` bằng cắt chuỗi (không qua `new Date()`).

### Q2. Form "Nhập báo giá"
- Hộp thoại/biểu mẫu (React Hook Form + `saveQuoteSchema` từ `schema.ts`; thông báo lỗi là khóa → tra `vi.dailyQuote.validation[khóa]`). Ô chọn NCC và mặt hàng lấy từ `getQuoteFormOptions`; ô đơn giá (số), ghi chú. Hiện đơn vị của mặt hàng đã chọn. Nếu NCC + mặt hàng đã có báo giá hôm nay thì hiện `form.updateHint` (lưu = cập nhật giá).
- Gọi `saveQuoteAction`; thành công → toast/thông báo `result.message` và `router.refresh()`; thất bại → hiện `result.error`. Nút "Nhập báo giá" chỉ khi `useCan('quote.enter')` và `isToday`.

### Q3. Chọn và rút báo giá
- Nút **Chọn** (chỉ khi `useCan('quote.select')`, `isToday`, báo giá `open`, mặt hàng chưa `hasSelected`). **Ẩn/vô hiệu nút Chọn khi `isMine`** kèm lời giải thích `cannotSelectOwn` (tách biệt nhiệm vụ). Khi mặt hàng chưa `canSelectWithoutReason`, mở hộp thoại `selectException` bắt nhập lý do (≥ `QUOTE_SELECT_REASON_MIN` ký tự) rồi gọi `selectQuoteAction` kèm `reason`; đủ 3 NCC thì chọn thẳng (không cần lý do).
- Nút **Rút** (báo giá `open`; người nhập có `quote.enter`, hoặc `quote.select`) mở hộp thoại lý do (≥ `QUOTE_WITHDRAW_REASON_MIN`) rồi gọi `withdrawQuoteAction`. Dùng `InlineConfirmButton`/hộp thoại trong trang, **không** dùng `confirm()` của trình duyệt (bài học Q272).

### Q4. Tab điều hướng + quyền
- Thêm tab **"Báo giá"** (`vi.dailyQuote.nav`) vào `ProcurementNav`, hiện khi `useCan('quote.view') || useCan('quote.enter')` (gọi cả hai hook vô điều kiện rồi mới OR — ESLint rules-of-hooks). Quyền chưa có trong DB tới khi Claude Code xong migration nên tab ẩn trên môi trường thật; kiểm hiển thị bằng vào thẳng URL trang, **không** bỏ `useCan` để "cho thấy".

### Q5. Kiểm giao diện
Ghi/chụp đủ 4 trạng thái và các nhánh: đủ 3 NCC vs chưa đủ (hộp thoại lý do), báo giá của chính mình (không chọn được), ngày cũ (chỉ xem). Mô tả thật việc kiểm bằng trình duyệt hay chỉ bằng build.

## Luật chung

Không hard-code chuỗi (quy tắc 11, ESLint bắt); không `any`; không tắt ESLint; mọi con số hiển thị lấy nguyên từ dữ liệu. Dữ liệu mẫu có tên "(giả lập)/(mẫu)" — đừng hiểu là dữ liệu thật. Lỗi DB/RPC/quyền, hoặc cần đổi hợp đồng → "Chuyển Claude Code".

## Báo cáo cuối

Bảng Q1–Q5 Đạt/Không đạt/Không kiểm được + lý do + commit; lỗi mới (mức độ, lớp UI/DB-RPC/quyền); **Chuyển Claude Code**; **Cần Duy quyết**; lệnh đã chạy + kết quả thật; việc bỏ dở và vì sao. Báo cáo: `docs/go-live/muse-report-daily-quotes-ui.md` (commit trên nhánh của bạn).
