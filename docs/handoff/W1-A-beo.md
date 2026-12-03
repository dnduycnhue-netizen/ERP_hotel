# W1-A — In BEO tiệc (Banquet Event Order)

Nhánh: `feat/muse-beo` (từ `main`). Không cần migration, không cần RPC mới.

## Mục tiêu
Nhân viên đặt tiệc/bếp in được **phiếu BEO** một trang A4 cho từng tiệc: thông tin sự kiện, thực đơn, ghi chú, chỗ ký. Dùng dữ liệu tiệc đã có.

## Dữ liệu có sẵn (đọc, không đổi)
- `getBanquet(propertyId, banquetId)` trong `src/features/restaurant/queries.ts` → `BanquetDetail` (số tiệc `doc_no`, khách `customer_name`/`customer_phone`, `event_date`, `start_time`, `end_time`, `hall`, `tables_count`, `guests_count`, `deposit_amount`, `deposit_status`, `status`, `notes`, `dishes[{recipe_code, recipe_name, qty, unit_price, note}]`).
- `getRestaurantPerms(propertyId)` cho quyền xem. Tên khách sạn: lấy bằng truy vấn `properties` qua Supabase server client (xem cách các trang khác lấy tên khách sạn; nếu chưa có hàm dùng chung, viết hàm nhỏ trong file trang, không sửa `src/lib/supabase/*`).

## Được sửa / tạo
- TẠO `src/app/(app)/[property]/restaurant/banquets/[id]/beo/page.tsx` (+ `loading.tsx`, `error.tsx`).
- TẠO `src/components/restaurant/beo-sheet.tsx` (phần hiển thị phiếu) và `src/components/restaurant/print-button.tsx` (client, gọi `window.print()`).
- SỬA `src/app/(app)/[property]/restaurant/banquets/[id]/page.tsx`: chỉ thêm nút/liên kết "In BEO" (mở trang BEO). Không sửa phần còn lại.
- SỬA `src/i18n/vi.ts`: thêm MỘT khối mới `beo: { ... }` đặt NGAY TRƯỚC dòng `  buffetBatches: {`. Không sửa khối khác.
- TẠO test Vitest cho hàm thuần nếu có (ví dụ định dạng giờ, tính tổng) trong `src/components/restaurant/beo-sheet.test.ts` hoặc cạnh file tương ứng theo mẫu test hiện có.

## Yêu cầu giao diện
1. Trang BEO chỉ hiện cho người có quyền xem nhà hàng (`getRestaurantPerms(...).canView` hoặc `canManageBanquet`); người khác `notFound()`. Tiệc không tồn tại → `notFound()`.
2. Bố cục in A4 dọc bằng Tailwind (`print:` variants), nền trắng, chữ đen, chữ ≥ 11pt khi in. Thanh nút ("In BEO", "Quay lại chi tiết tiệc") ẩn khi in (`print:hidden`). Trên màn hình hiển thị như tờ giấy ở giữa trang, đọc được trên điện thoại.
3. Nội dung theo thứ tự: tiêu đề "PHIẾU BEO — <doc_no>" + tên khách sạn; trạng thái tiệc; khối thông tin (khách, điện thoại, ngày, giờ bắt đầu–kết thúc, sảnh, số bàn, số khách, tiền cọc + đã/chưa cọc); bảng thực đơn (STT, mã món, tên món, số lượng, ghi chú; KHÔNG in đơn giá); ghi chú tiệc; khối "Ghi chú bếp" 4–5 dòng kẻ trống để viết tay; khối chữ ký 3 cột (Người đặt tiệc, Bếp trưởng, Quản lý) kèm dòng kẻ và "Ngày: ____".
4. Ngày hiển thị dạng `dd/MM/yyyy`; giờ `HH:mm` (bỏ giây nếu có). Dùng `formatNumber`/`formatMoney` có sẵn.
5. Tiệc đã hủy: hiện dòng "ĐÃ HỦY" nổi bật và lý do hủy (`cancel_reason`).
6. Tiệc không có món: hiện "Chưa có món trong thực đơn." thay cho bảng.
7. Nút "In BEO" ở trang chi tiết tiệc chỉ hiện khi có quyền xem; bấm mở trang BEO (cùng tab hoặc tab mới, tuỳ bạn, nhưng ghi rõ trong báo cáo).

## Tiêu chí nghiệm thu (Claude Code sẽ kiểm)
- Mở `/<KS>/restaurant/banquets/<id>/beo` cho tiệc có món, không món, đã hủy: đủ khối, không lỗi console.
- Xem trước khi in (Ctrl+P): nút ẩn, vừa 1 trang A4 với tiệc ~15 món, không cắt giữa dòng chữ ký.
- Không đổi dữ liệu nào (chỉ đọc). Không thêm thư viện.
- `pnpm lint && pnpm typecheck && pnpm test` xanh.
