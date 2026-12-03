# Bàn giao song song Claude Code ↔ Muse

Áp dụng khi Duy yêu cầu chạy song song nhiều agent. Mục tiêu: nhiều việc chạy cùng lúc **không đạp lên nhau**, Claude Code duyệt và sửa nhanh.

## Phân quyền sở hữu file (bắt buộc)

| Ai | Sở hữu |
|---|---|
| **Claude Code** | `supabase/**` (migration, test pgTAP), `src/lib/database.types.ts`, `src/features/<tính năng>/**` khi tính năng có backend, `docs/modules/*`, `CHANGELOG.md`, `docs/OPEN-QUESTIONS.md`, `docs/09-API-RPC.md`, gộp vào `main`, áp migration, deploy |
| **Muse (mỗi agent một nhiệm vụ)** | Chỉ các file ghi trong mục "Được sửa" của file nhiệm vụ của mình: thường `src/components/**`, `src/app/**` (trang), thêm khóa chuỗi vào MỘT khối `vi.<tên>` ở vị trí neo đã chỉ định |

Mỗi agent KHÔNG được: tạo/sửa migration, chạy `supabase ...`, sửa `AGENTS.md`/`CLAUDE.md`, sửa `CHANGELOG.md`, gộp vào `main`, push lên `main`, deploy, đổi `package.json`/thêm thư viện, sửa file ngoài danh sách "Được sửa". Gặp việc cần ngoài phạm vi → dừng, ghi vào báo cáo mục "Cần Claude Code".

## Quy tắc code (đọc `AGENTS.md` trước)

- TypeScript `strict`, không `any`, không tắt ESLint.
- **Mọi chuỗi hiển thị** nằm trong `src/i18n/vi.ts` (tiếng Việt có dấu đầy đủ); lỗi RPC map ở `src/i18n/errors.vi.ts` (không sửa file này — cần mã lỗi mới thì báo).
- Tiền/số lượng không cộng trừ bằng `number` để lưu; chỉ hiển thị (dùng `formatMoney`, `formatNumber`, `formatMoneySigned`, `formatNumberSigned` ở `src/components/common/money-text.tsx`).
- Quyền: UI dùng `useCan('ma.quyen')` hoặc kiểm `my_permissions` ở layout/trang; **không** so sánh tên vai trò.
- Mỗi màn hình có 4 trạng thái: đang tải, rỗng, lỗi, có dữ liệu (xem mẫu `loading.tsx` / `error.tsx` trong `src/app/(app)/[property]/restaurant/avt/`).
- Trang mới có `layout.tsx` gọi `notFound()` khi không có quyền (mẫu `restaurant/avt/layout.tsx`) để không lộ tên quyền.
- Nút cần lý do dùng `ReasonActionButton` (không dùng `window.prompt`/`window.confirm` — trình duyệt tự động chặn).
- Sau thao tác thành công, thông báo phải còn nhìn thấy sau `router.refresh()` (đừng đặt `key` theo dữ liệu làm component dựng lại).

## Cách làm một nhiệm vụ

1. `git fetch` rồi rẽ nhánh từ `main` mới nhất theo tên trong file nhiệm vụ.
2. Làm đúng phạm vi. Nhỏ, rõ, có thể chạy thử.
3. Trước khi báo xong phải xanh: `pnpm lint && pnpm typecheck && pnpm test`.
4. Commit từng bước hợp lý (thông điệp tiếng Việt không dấu hoặc tiếng Anh ngắn), `git push -u origin <nhánh>`. **Không** mở PR gộp, **không** merge.
5. Báo cáo cuối (dán vào câu trả lời, không tạo file trong repo): danh sách file đã đổi, cách tự kiểm bằng giao diện, điều đã giả định, điều chưa làm, điều cần Claude Code.

## Các đợt

- **Đợt 1 (chỉ giao diện, không cần backend mới):** `W1-A-beo.md`, `W1-B-linen-count-mobile.md`, `W1-C-uom-names.md` — chạy ngay, song song.
- **Đợt 2 (cần hợp đồng backend do Claude Code làm trước):** biến động giá, menu engineering, flash cost F&B. Claude Code push nhánh `feat/<tính năng>` (migration + test + types + hàm đọc) và file nhiệm vụ `W2-*.md`; Muse rẽ `feat/muse-<tính năng>-ui`.
