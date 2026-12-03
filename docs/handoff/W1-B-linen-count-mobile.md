# W1-B — Đếm tồn đồ vải trên điện thoại

Nhánh: `feat/muse-linen-count-mobile` (từ `main`). Không cần migration, không RPC mới.

## Mục tiêu
Nhân viên buồng đếm tồn đồ vải ngay trên điện thoại (route `/m/<KS>/...`) thay vì phải dùng trang văn phòng. Dùng lại đúng form đếm mù đã có.

## Đã có (không viết lại)
- Form: `src/components/linen/linen-count-form.tsx` (`LinenCountFormView`), Server Action `submitLinenCountAction` trong `src/features/linen-stock/actions.ts`, đọc `getLinenCountForm(propertyId)` trong `src/features/linen-stock/queries.ts`.
- Mẫu trang di động: `src/app/m/[p]/rooms/page.tsx`, `src/app/m/[p]/restaurant/key-count/page.tsx` và thanh điều hướng/layout trong `src/app/m/[p]/layout.tsx`.
- Luật (một lần mỗi ngày, mặt hàng hợp lệ, mù) do RPC kiểm; UI không tự suy ra.

## Được sửa / tạo
- TẠO `src/app/m/[p]/linen-count/page.tsx` (+ `loading.tsx`, `error.tsx`, và `layout.tsx` gọi `notFound()` khi không có quyền `linen.count`, mẫu `src/app/(app)/[property]/housekeeping/linen/count/page.tsx`).
- SỬA `src/app/m/[p]/rooms/page.tsx`: chỉ thêm một thẻ liên kết "Đếm tồn đồ vải" tới `/m/<KS>/linen-count`, hiện khi người dùng có `linen.count` (dùng `my_permissions` như đang làm cho `hk_my_rooms`, không thêm lời gọi thừa nếu có thể dùng chung).
- SỬA `src/components/linen/linen-count-form.tsx` CHỈ nếu cần chỉnh nhỏ cho điện thoại (ô nhập ≥ 44px, `inputMode`, nút to) — giữ nguyên hành vi và chuỗi; không đổi chữ ký props.
- SỬA `src/i18n/vi.ts`: nếu cần chuỗi mới, thêm khóa MỚI vào khối `linenStock` (ngay trước dòng `    linkStock:`) và KHÔNG đổi khóa đang có. Chuỗi tiêu đề mobile: "Đếm tồn đồ vải".
- KHÔNG sửa thanh điều hướng dưới chung (`src/components/common/mobile-nav.tsx`) — chỉ dùng liên kết từ trang Phòng.

## Yêu cầu
1. `/m/<KS>/linen-count` hiển thị form đếm mù (tên mặt hàng, đơn vị, ô số TRỐNG, ghi chú) — không par, không số đếm trước.
2. Người không có `linen.count` → 404 (không lộ tên quyền). Đã đếm hôm nay → hiện câu "Hôm nay đã có kết quả đếm tồn đồ vải…" (đã có sẵn trong form).
3. Sau khi nộp thành công, thông báo "Đã nộp kết quả đếm tồn đồ vải." vẫn nhìn thấy (đừng làm form bị dựng lại làm mất thông báo; form đã xử lý trường hợp `done_today`, giữ nguyên).
4. Điện thoại: bố cục một cột, nút ≥ 44px, không cuộn ngang, hiện tốt ở 390px.
5. Có nút quay lại trang Phòng/hub.

## Tiêu chí nghiệm thu
- Với tài khoản có `linen.count` (hk_attendant): thấy thẻ ở `/m/<KS>/rooms` → bấm vào đếm được → nộp → báo thành công → mở lại báo đã đếm.
- Với tài khoản không có quyền: `/m/<KS>/linen-count` → 404; thẻ không hiện ở trang Phòng.
- `pnpm lint && pnpm typecheck && pnpm test` xanh.
