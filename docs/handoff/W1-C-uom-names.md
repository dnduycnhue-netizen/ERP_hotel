# W1-C — Hiển thị tên đơn vị tính thay cho mã ("Cái" thay vì "cai")

Nhánh: `feat/muse-uom-names` (từ `main`). Không cần migration.

## Vấn đề
Nhiều màn hình hiện **mã** đơn vị không dấu (`cai`, `chai`, `kg`) thay vì tên trong danh mục `uoms` (`name_vi`: "Cái", "Chai", "Kg"). Muse đã báo (Q324 O-5): "Còn lại(cai)", "Bánh bèo (cai)".

## Mục tiêu
Thêm cách hiển thị tên đơn vị tiếng Việt nhất quán và áp dụng cho các màn hình nêu dưới đây. Hiển thị = tên (`name_vi`); nếu không tìm thấy mã thì hiện đúng mã đó (không để trống).

## Gợi ý thiết kế (bạn được chọn cách gọn nhất, nhưng không đổi schema)
- Bảng `uoms` có cột `code`, `name_vi` (đọc được qua Supabase client; kiểm RLS bằng cách thử đọc với tài khoản thường — nếu không đọc được thì dừng và báo "Cần Claude Code").
- Viết một hàm đọc `getUomNames()` (server, có cache theo request, ví dụ `React.cache`) và/hoặc component `<UomText code="cai" />`. Đặt ở `src/lib/uom/` (thư mục mới). Hàm thuần tách riêng để test bằng Vitest (map mã → tên, mã lạ giữ nguyên).
- Với component client, truyền bản đồ tên từ server xuống qua props (không gọi Supabase từ client mới).

## Được sửa / tạo (CHỈ các file sau)
- TẠO `src/lib/uom/*` (+ test).
- SỬA hiển thị đơn vị ở: `src/components/restaurant/mobile-keyitem-count.tsx` và `src/app/m/[p]/restaurant/key-count/page.tsx` (truyền bản đồ tên xuống); `src/app/(app)/[property]/restaurant/key-count/page.tsx` và `.../key-count/[sessionId]/page.tsx`; `src/app/(app)/[property]/restaurant/avt/page.tsx`; `src/app/(app)/[property]/housekeeping/linen/stock/page.tsx`; `src/components/linen/linen-par-editor.tsx`. KHÔNG sửa `src/components/linen/linen-count-form.tsx` (agent khác đang sửa file này).
- Không thêm khóa `vi.*` nếu không cần; nếu cần thì thêm khóa mới trong khối `vi.avt` hoặc `vi.keyCount` (đuôi khối), không đổi khóa cũ.
- KHÔNG sửa `src/features/**` (RPC trả mã đơn vị, UI tự đổi sang tên).

## Yêu cầu
1. Các màn hình trên hiện tên đơn vị ("Cái", "Kg", "Chai"…), kể cả nhãn ô nhập "Còn lại (Cái)".
2. Không đổi hành vi nhập liệu hay giá trị gửi lên server (vẫn dùng mã).
3. Không thêm lời gọi mạng thừa trên mỗi dòng (đọc bản đồ một lần cho mỗi trang).
4. Ghi trong báo cáo danh sách các nơi KHÁC còn hiện mã đơn vị (để Claude Code xếp đợt sau), không tự sửa.

## Tiêu chí nghiệm thu
- Key Items (điện thoại + văn phòng), AvT, Tồn và par đồ vải: không còn chữ "cai" không dấu.
- Test Vitest cho hàm map pass; `pnpm lint && pnpm typecheck && pnpm test` xanh.
