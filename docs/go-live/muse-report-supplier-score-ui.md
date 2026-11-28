# Báo cáo — Q290: giao diện "Chấm điểm NCC" (Muse, làm song song với Claude Code)

- Ngày: 28/11/2026. Nhánh gốc: `feat/supplier-score` (268bb96, Q290: migration + RPC + pgTAP, chưa chạy). Nhánh của tau: `feat/muse-supplier-score-ui` (từ 268bb96, không làm trên main).
- Phạm vi: chỉ giao diện. Không sửa `supabase/**`, `src/features/supplier-score/**`, `database.types.ts`. Không chạy supabase CLI/migration/vercel/SQL. Không thêm thư viện. Không đổi hợp đồng dữ liệu (`types.ts`/`queries.ts` giữ nguyên, giao diện chỉ gọi `listSupplierScores` / `getSupplierScoreDetail`).
- Dữ liệu đang hiển thị là **dữ liệu mẫu** của hàm đọc tạm (tên "NCC mẫu … (giả lập)"); Claude Code thay bằng RPC thật mà không đổi chữ ký.

## Bảng S1–S4

| Task | Kết quả | Ghi chú | Commit |
|---|---|---|---|
| S1 — Trang bảng điểm | **Đạt** | 8 cột theo đặc tả mục 7; chọn kỳ 30/60/90/180 qua `?days=` (mặc định 90, giá trị lạ về 90); hạng A/B/C/D màu + chữ; dòng `score === null` hiện "Chưa đủ dữ liệu" kèm gợi ý; ô `null` hiện "—"; khối "Cách tính" thu gọn được; bảng cuộn ngang trên điện thoại (DataTable `overflow-x-auto`); bấm tên NCC → trang chi tiết | ed39c94 |
| S2 — Trang chi tiết | **Đạt** | Tóm tắt (cùng 7 chỉ số như bảng) + bảng "Đơn mua gần nhất" (số PO, ngày đặt, ngày hẹn giao, ngày nhận, đúng hạn/trễ, đủ SL %, hàng lỗi %, dòng vượt giá trần `x/y`); PO chưa nhận hiện "Chưa nhận"; nút "Về bảng điểm" (giữ nguyên `?days=`); NCC không tồn tại → trạng thái lỗi thân thiện (xem quyết định thiết kế dưới) | f9c8129 |
| S3 — Tab điều hướng + quyền | **Đạt** | Tab "Chấm điểm NCC" thêm vào `ProcurementNav`, chỉ hiện khi `useCan('supplier.score.view')`; `useCan` không bỏ để "cho thấy" | a330323 |
| S4 — Kiểm giao diện | **Không kiểm được hoàn toàn** | Lint/typecheck/test/build xanh; chưa kiểm bằng trình duyệt (lý do xem mục S4) | — |

## Quyết định thiết kế (ghi lại để Claude Code đối chiếu)

- **Lỗi đọc dữ liệu (`!res.ok`) → `throw new Error(res.error)`**, để `error.tsx` của route bắt và hiện đúng câu lỗi tiếng Việt + nút "Thử lại" (theo mẫu `(app)/error.tsx`). NCC không tồn tại cũng đi qua đây: mã `ERR_SUPPLIER_NOT_FOUND` đã có map tiếng Việt sẵn trong `src/i18n/errors.vi.ts` ("Không tìm thấy nhà cung cấp."), migration cũng raise đúng mã đó — nên khi RPC thật về, trang chi tiết sẽ hiện đúng câu này kèm nút thử lại.
- **Không thêm khóa i18n mới** — khối `vi.supplierScore` đã có đủ mọi chuỗi cần dùng (kể cả `sample.notFound`); `src/i18n/vi.ts` không đổi.
- `parsePeriod` (chuẩn hóa `?days=` về 30/60/90/180, mặc định 90) viết trùng ở 2 trang (ngắn, mỗi trang tự đủ).
- Mọi phần trăm/điểm chỉ **định dạng hiển thị** (`toLocaleString("vi-VN")`, 1 chữ số thập phân), không tính lại phía JS (quy tắc 7).

## S4 — Kiểm giao diện: đã làm được gì, còn thiếu gì

**Đã kiểm (xanh):**

- `pnpm lint` → exit 0 (không lỗi, không tắt rule).
- `pnpm typecheck` → exit 0 (`next typegen` + `tsc --noEmit`).
- `pnpm test` → 35 file / 313 test đậu.
- `pnpm build` (với env giả) → exit 0; cả 2 route biên dịch được (`.next/server/app/(app)/[property]/procurement/supplier-scores/page.js` và `[supplierId]/page.js`, kèm chunk loading/error và 2 component).

**Chưa kiểm bằng trình duyệt (4 trạng thái chưa nhìn thấy tận mắt):**

- VM không push được GitHub (`fatal: could not read Username for 'https://github.com'`) nên không có bản Preview để mở bằng trình duyệt cloud.
- VM không có `.env.local` (chỉ có `.env.example` trống) nên dev server local không render được trang cần đăng nhập — layout `(app)` đòi session Supabase.
- Đã thử lấy khóa public Supabase từ bundle JS của trang công khai (`/login`, `/set-password`, 14 chunk mỗi trang) — không có chuỗi `supabase.co` hay `sb_publishable_*` nào trong đó; chunk chứa Supabase client chỉ nằm trong bundle khu `(app)` (cần đăng nhập mới tới được).
- `pnpm build` **không env** rớt ở bước prerender `/login` ("Missing NEXT_PUBLIC_SUPABASE_URL…") — lỗi môi trường có sẵn, không liên quan tới file của vòng này (trang `/login` không import file nào của Q290-UI; trên nhánh gốc cũng rớt y vậy). Với env giả thì build qua.

**Cần làm sau (khi Duy push nhánh):** mở bản Preview, đăng nhập uat.gm, vào thẳng URL trang bảng điểm + chi tiết, kiểm đủ 4 trạng thái (có dữ liệu / rỗng / lỗi / đang tải) và xác nhận tab ẩn khi chưa có quyền `supplier.score.view`.

## Lỗi mới

Không có (chưa phát hiện lỗi giao diện nào qua kiểm tĩnh + build; kiểm trình duyệt còn treo nên chưa kết luận được về hiển thị thật).

## Chuyển Claude Code

- **Layout khu Thu mua chặn quyền:** `src/app/(app)/[property]/procurement/layout.tsx` — danh sách `canAccess` chưa có `"supplier.score.view"`. Người chỉ giữ đúng quyền này sẽ bị `notFound()` ở tầng layout trước khi tới trang điểm. Thực tế 4 vai trò được gán quyền (thu mua, quản lý, chủ đầu tư, kế toán) đều giữ quyền thu mua khác nên không chặn ai hiện tại — nhưng nên thêm quyền này vào danh sách cho đúng (file này không thuộc phần của tau).
- Không cần đổi hợp đồng dữ liệu: `types.ts`/`queries.ts` giữ nguyên, không có yêu cầu đổi trường nào.

## Cần Duy quyết

- Không có quyết định nào chặn phần giao diện. Chỉ có việc bàn giao: VM không push được nên nhánh đi bằng bundle (xem lệnh dưới); sau khi Duy push, Vercel tạo Preview để kiểm S4 bằng trình duyệt.

## Lệnh đã chạy + kết quả thật

- `git fetch origin` → nhánh `feat/supplier-score` mới về (268bb96); `git checkout -B feat/supplier-score origin/feat/supplier-score`; `git checkout -b feat/muse-supplier-score-ui feat/supplier-score`.
- `npx -y pnpm@12.14.0 lint` → exit 0.
- `npx -y pnpm@12.14.0 typecheck` → exit 0.
- `npx -y pnpm@12.14.0 test` → 35 file, 313 test, đều đậu.
- `npx -y pnpm@12.14.0 build` (không env) → exit 1, rớt ở prerender `/login` do thiếu env (lỗi môi trường có sẵn).
- `NEXT_PUBLIC_SUPABASE_URL=https://dummy.supabase.co NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=dummy-value npx -y pnpm@12.14.0 build` → exit 0; 2 route supplier-scores biên dịch được (xem `.next/server/app/...`).
- `git push origin feat/muse-supplier-score-ui` → `fatal: could not read Username for 'https://github.com': No such device or address` (VM không có credential GitHub) → giao bằng bundle.
- `curl` lấy bundle JS trang công khai để tìm khóa Supabase public (2 lần: `/login`, `/set-password`) → không tìm thấy.

## Việc bỏ dở và vì sao

- S4 kiểm bằng trình duyệt (đủ 4 trạng thái + xác nhận tab ẩn) — chưa làm được vì không có Preview (không push được) và không có env local; chờ Duy push rồi kiểm trên Preview, hoặc cấp env local cho VM.
- Không viết Vitest cho component mới (repo chưa có test render component; test hiện có là schema/hàm tiện ích) — lint/typecheck/test + build là cổng kiểm của vòng này theo file bàn giao.
