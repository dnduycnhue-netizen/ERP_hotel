# Báo cáo giao diện "Báo giá hằng ngày" — Q293 (Muse, làm song song với Claude Code)

- Nhánh gốc: `feat/daily-quotes` (`5463fd3` — migration + RPC + pgTAP 44 ca của Claude Code, chưa chạy).
- Nhánh của tau: `feat/muse-daily-quotes-ui`.
- Phạm vi: chỉ UI, gọi `getQuoteCompare`, `getQuoteFormOptions` (queries tạm, trả dữ liệu mẫu) và `saveQuoteAction`, `selectQuoteAction`, `withdrawQuoteAction` (actions tạm). Không sửa `supabase/**`, `src/features/daily-quote/**`, `database.types.ts`, `errors.vi.ts`. Không thêm thư viện.
- Không cần thêm khóa i18n nào — khối `vi.dailyQuote` đã đủ hết chuỗi cần dùng.

## Kết quả Q1–Q5

| Việc | Kết quả | Ghi chú | Commit |
|---|---|---|---|
| Q1. Trang `/<property>/procurement/quotes` | Đạt | Server Component gọi `getQuoteCompare(propertyId, date)`; `?date=yyyy-mm-dd`, sai định dạng → hôm nay. Ô chọn ngày + nhãn "Hôm nay" khi `isToday`; ngày cũ hiện `pastDayNote` + nút về hôm nay, ẩn mọi nút ghi. Mỗi mặt hàng một khối: tên/mã/đơn vị, thống kê thấp/cao/trung bình/chênh lệch % (chỉ hiển thị, lấy nguyên từ dữ liệu), nhãn số NCC (đủ 3 / mới có N/3), bảng báo giá: giá thấp nhất có chữ "Giá thấp nhất" + in đậm (không chỉ dựa vào màu), báo giá đã chọn có huy hiệu "Đã chọn" + `selectReason`, báo giá đã rút mờ đi. Ngày hiển thị `dd/mm/yyyy` bằng cắt chuỗi, không qua `new Date()`. Đủ 4 trạng thái: đang tải (`loading.tsx`), rỗng (`EmptyState` với `vi.dailyQuote.empty`), lỗi (`error.tsx` luôn hiện `vi.dailyQuote.error` + nút thử lại — bài học Q291), có dữ liệu. Bảng cuộn ngang trên điện thoại (`min-w-[560px]` + `overflow-x-auto`), khối xếp dọc. | T-Q1 |
| Q2. Form "Nhập báo giá" | Đạt | Form riêng `daily-quote-form.tsx` ("use client"). NCC + mặt hàng lấy từ `getQuoteFormOptions`; đơn giá (số), ghi chú; hiện đơn vị của mặt hàng đã chọn (`đồng/{uom}`). NCC + mặt hàng đã có báo giá hôm nay → hiện `form.updateHint`. Validate bằng `saveQuoteSchema.safeParse` trực tiếp — xem mục lệch dưới (RHF chưa cài). Lỗi hiển thị dưới từng ô, tra `vi.dailyQuote.validation[khóa]`. Thành công → hiện `result.message` + `router.refresh()`; thất bại → hiện `result.error`. Nút "Nhập báo giá" chỉ khi `useCan('quote.enter')` và `isToday`. | T-Q2 |
| Q3. Chọn và rút báo giá | Đạt | Nút **Chọn** chỉ khi `useCan('quote.select')`, `isToday`, báo giá `open`, mặt hàng chưa `hasSelected`. Báo giá do chính mình nhập → ẩn nút Chọn, hiện `cannotSelectOwn` (SoD). Đủ 3 NCC (`canSelectWithoutReason`) → chọn thẳng; chưa đủ → mở hộp thoại lý do trong trang (≥ 10 ký tự) rồi gọi `selectQuoteAction` kèm `reason`. Nút **Rút** (báo giá `open`, ngày hôm nay; người nhập có `quote.enter`, hoặc người có `quote.select`) mở hộp thoại lý do (≥ 5 ký tự) rồi gọi `withdrawQuoteAction`. Hộp thoại là khối trong trang, **không** dùng `window.confirm()` (bài học Q272). Sau thành công → thông báo + `router.refresh()`. | T-Q1 (cùng file `daily-quote-item.tsx` — xem ghi chú) |
| Q4. Tab điều hướng + quyền | Đạt | Tab "Báo giá" (`vi.dailyQuote.nav`) vào cuối `ProcurementNav`, hiện khi `useCan('quote.view') \|\| useCan('quote.enter')` — cả hai hook gọi vô điều kiện rồi mới OR (rules-of-hooks). Quyền chưa có trong DB tới khi Claude Code xong migration nên tab ẩn trên môi trường thật; kiểm hiển thị bằng vào thẳng URL, không bỏ `useCan`. | T-Q4 |
| Q5. Kiểm giao diện | Không kiểm được bằng trình duyệt | Xem mục "Mức kiểm thực tế" dưới. | T-Q5 (báo cáo này) |

Ghi chú commit: Q3 nằm chung commit T-Q1 vì nút Chọn/Rút + hộp thoại lý do sống trong cùng file `daily-quote-item.tsx` với bảng báo giá — tách commit riêng sẽ làm commit T-Q1 không biên dịch được (list import item). Logic Q3 vẫn kiểm riêng ở bảng trên.

## File thay đổi (6 file mới + 1 sửa)

- `src/app/(app)/[property]/procurement/quotes/page.tsx` (mới, server): parse `?date`, gọi song song `getQuoteCompare` + `getQuoteFormOptions`; compare lỗi → throw → `error.tsx`. `getQuoteFormOptions` lỗi (VD người chỉ có `quote.view` chưa có `quote.enter`) thì trang vẫn hiển thị bảng so sánh, form nhận `optionsError` và hiện lỗi khi mở.
- `src/app/(app)/[property]/procurement/quotes/loading.tsx` (mới): `PageHeader` + `vi.dailyQuote.loading`.
- `src/app/(app)/[property]/procurement/quotes/error.tsx` (mới, "use client"): luôn hiện `vi.dailyQuote.error` + nút thử lại (bài học Q291 — production che `error.message`).
- `src/components/procurement/daily-quote-list.tsx` (mới, "use client"): ô chọn ngày, nhãn hôm nay/ngày cũ, nút "Nhập báo giá", khối rỗng/có dữ liệu, tính `existingPairs` cho `updateHint`.
- `src/components/procurement/daily-quote-item.tsx` (mới, "use client"): khối mặt hàng, thống kê, bảng báo giá, nút Chọn/Rút + 2 hộp thoại lý do.
- `src/components/procurement/daily-quote-form.tsx` (mới, "use client"): form nhập, validate Zod, gọi `saveQuoteAction`.
- `src/components/procurement/procurement-nav.tsx` (sửa): thêm tab "Báo giá" sau tab "Chấm điểm NCC".

## Mức kiểm thực tế (Q5)

- **Chưa kiểm bằng trình duyệt.** Lý do: nhánh chưa gộp nên production chưa có route này; VM không push được GitHub nên không có Preview; không có env local; trình duyệt cloud không với tới dev-server local; trang yêu cầu đăng nhập nên `curl` cũng chỉ nhận redirect về `/login`. Giống hệt tình trạng Q290 trước khi gộp — kiểm live phải chờ Duy gộp + deploy rồi chạy lại như S4.
- **Đã kiểm bằng build + đọc code:**
  - `pnpm lint` ✓, `pnpm typecheck` ✓, `pnpm test` 36 file / 316 test ✓ (tăng 1 file / 3 test so với trước — test mới là của Claude Code cho schema Q293).
  - `pnpm build` (env giả) exit 0; artifact route `.next/server/app/(app)/[property]/procurement/quotes/` có `page.js` + `page_client-reference-manifest.js` → route biên dịch được, không lỗi "use client" kiểu #441.
  - Đối chiếu từng nhánh logic với dữ liệu mẫu của hàm tạm: Gạo ST25 (3 NCC, `canSelectWithoutReason`, 1 báo giá `isMine`, 1 giá thấp nhất) và Muối hạt (2 NCC, `hasSelected` + `selectReason`, 1 báo giá `withdrawn`) → bao phủ nhãn đủ/chưa đủ NCC, huy hiệu giá thấp nhất, ghi chú "Do bạn nhập", huy hiệu "Đã chọn" + lý do, hàng đã rút mờ, ẩn nút Chọn khi đã có báo giá được chọn. Ngày cũ (`?date` khác hôm nay → `isToday=false`) → hiện `pastDayNote`, ẩn nút nhập/chọn/rút.
  - Trạng thái rỗng và trạng thái lỗi chỉ kiểm bằng code (hàm tạm luôn trả 2 mặt hàng, không tạo được rỗng/lỗi) — `EmptyState` và `error.tsx` đã có, chờ dữ liệu thật mới kiểm live được.

## Lỗi mới

Không phát hiện lỗi ứng dụng. Hai lỗi do tau tự viết sai khi soạn code, đã sửa trong lúc làm (không phải lỗi app):

- `PageHeader` nằm ở `@/components/shell/page-header`, không phải `@/components/common/page-header` (typecheck bắt được).
- `ErrorState` nhận prop `description`, không phải `message`/`retryLabel` (typecheck bắt được; đã sửa theo đúng mẫu `supplier-scores/error.tsx`).

## Chuyển Claude Code

1. **React Hook Form chưa cài trong repo.** `AGENTS.md` §2 ghi "Form & validate: React Hook Form + Zod" nhưng `package.json` không có `react-hook-form`/`@hookform/resolvers`, không file nào dùng `useForm`. Luật cấm thêm thư viện nên form Q293 validate bằng `saveQuoteSchema.safeParse` trực tiếp (vẫn dùng chung schema với server, lỗi vẫn là khóa tra `vi.dailyQuote.validation`). Hỏi: thêm `react-hook-form` làm dependency (cần ADR theo `AGENTS.md` §2) hay chấp nhận mẫu Zod-trực-tiếp cho các form mới?
2. **Thêm `"quote.view"` và `"quote.enter"` vào `canAccess` của `src/app/(app)/[property]/procurement/layout.tsx`** (cùng họ với mục Claude Code đã làm cho `supplier.score.view` ở Q290/Q291). Không có 2 mã này thì người chỉ giữ quyền báo giá sẽ 404 ở layout; thực tế các vai được gán quyền báo giá đều giữ quyền thu mua khác nên không chặn ngay.
3. Khi thay hàm tạm bằng RPC thật, giữ nguyên chữ ký (đã chốt trong bàn giao) — giao diện không cần đổi gì. Lưu ý: `getQuoteCompare` thật phải trả `date` là ngày đã chuẩn hoá (hàm tạm trả lại đúng `date` truyền vào) để ô chọn ngày hiển thị đúng.

## Cần Duy quyết

- **Kiểm live (như S4 của Q290) sau khi gộp + deploy:** vào thẳng URL `/<property>/procurement/quotes` bằng `uat.gm` (xem + chọn) và `uat.storekeeper` (nhập báo giá), kiểm đủ 4 trạng thái + 3 nhánh (đủ 3 NCC, chưa đủ NCC + hộp lý do, báo giá của chính mình). Tau không tự kiểm live được cho tới khi nhánh này lên production.
- Không có quyết định nào khác đang chặn.

## Lệnh đã chạy + kết quả thật

- `pnpm lint` — xanh (sau khi sửa 2 lỗi import/prop ở trên; lần chạy đầu typecheck rớt 2 lỗi, đã sửa xong).
- `pnpm typecheck` — xanh.
- `pnpm test` — 36 file / 316 test, tất cả đậu.
- `pnpm build` (với `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` giả) — exit 0, route `/procurement/quotes` biên dịch được.
- Không chạy `supabase`/Vercel/SQL. Không thêm thư viện.

## Việc bỏ dở và vì sao

- Q5 kiểm bằng trình duyệt: bỏ dở vì chưa có môi trường nào chạy được nhánh này (xem mục "Mức kiểm thực tế"). Chờ gộp + deploy rồi kiểm live như S4.
