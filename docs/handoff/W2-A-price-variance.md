# W2-A — Giao diện "Biến động giá nhập" (Q335)

Nhánh làm việc: `feat/muse-price-variance-ui`, rẽ từ nhánh hợp đồng **`feat/q335-w2-contracts`** (KHÔNG từ `main`: hợp đồng backend chưa gộp vào main).
Lệnh: `git fetch origin && git checkout -b feat/muse-price-variance-ui origin/feat/q335-w2-contracts`

## Hợp đồng đã có sẵn (Claude Code đã làm, không sửa)
- RPC `price_variance(p_property, p_from, p_to)` (đã rehearsal 20/20; sẽ áp lên production trước khi bạn kiểm giao diện).
- `src/features/price-variance/types.ts` (kiểu `PriceVarianceReport`, `PriceVarianceRow`) và `queries.ts` (`getPriceVariance(propertyId, from, to)`).
- Khối chuỗi `vi.priceVariance` trong `src/i18n/vi.ts` (đủ chuỗi cho trang; bạn chỉ thêm khóa MỚI vào cuối khối nếu thật cần, không đổi khóa cũ).
- Quyền xem: `stock.view_value` (người đọc số lượng nhưng không có quyền xem giá thì không thấy trang).

## Được sửa / tạo
- TẠO `src/app/(app)/[property]/procurement/price-variance/{layout,page,loading,error}.tsx`: `layout.tsx` gọi `notFound()` khi không có `stock.view_value` (mẫu `src/app/(app)/[property]/restaurant/avt/layout.tsx`).
- TẠO `src/components/procurement/price-variance-table.tsx` (bảng; client chỉ khi cần tương tác).
- SỬA `src/components/procurement/procurement-nav.tsx`: thêm MỘT tab "Biến động giá" (`vi.priceVariance.nav`) hiện khi `useCan("stock.view_value")`.
- SỬA `src/app/(app)/[property]/procurement/layout.tsx`: thêm `perms.has("stock.view_value")` vào điều kiện `canAccess` (để người chỉ có quyền xem giá vẫn vào được khu Thu mua).
- Có thể SỬA `src/components/shell/nav-items.ts` CHỈ nếu mục "Thu mua" ở sidebar không hiện cho người chỉ có `stock.view_value` (thêm quyền đó vào `visible`); ghi rõ trong báo cáo.
- KHÔNG sửa `supabase/**`, `database.types.ts`, `src/features/**`, `errors.vi.ts`, CHANGELOG, package.json.

## Yêu cầu giao diện
1. Bộ lọc: Từ ngày, Đến ngày (mặc định 30 ngày gần nhất, giờ Asia/Ho_Chi_Minh), nút "Xem", hai lối tắt "30 ngày gần nhất", "90 ngày gần nhất". Ngày sai/quá 365 ngày → dùng mặc định (không trang lỗi). Tham số trên URL (`?from=&to=`).
2. Dòng thông tin kỳ trước: `vi.priceVariance.prevPeriod` thay `{from}`/`{to}`.
3. Bảng cột theo `vi.priceVariance.col*`: Mặt hàng (mã + tên + đơn vị), Số lần nhập, Giá đầu kỳ, Giá cuối kỳ, Giá bình quân, Thấp nhất, Cao nhất, Tăng/giảm trong kỳ (%), Bình quân kỳ trước, So với kỳ trước (%), Giá trần, Tình trạng.
4. % tăng hiển thị có dấu: dùng `formatNumberSigned` + ký hiệu %. null → "—". Tăng (dương) tô màu cảnh báo (đỏ nhạt), giảm (âm) xanh, null/0 trung tính — chữ vẫn đọc rõ.
5. Tình trạng: "Vượt giá trần" (đỏ) khi `over_ceiling`; "Trong giá trần" (xanh) khi có giá trần mà không vượt; "Chưa có giá trần" (xám) khi `ceiling_price` null.
6. Tiền dùng `formatMoney`; không tự cộng/trừ tiền ở JS (chỉ hiển thị giá trị RPC trả).
7. Bốn trạng thái: đang tải (`loading.tsx`), rỗng (`vi.priceVariance.empty`), lỗi (`ErrorState`), có dữ liệu. Dòng chú thích `vi.priceVariance.note` dưới bảng.
8. Bảng cuộn ngang được trên điện thoại.

## Tiêu chí nghiệm thu (Claude Code kiểm)
- Người có `stock.view_value` (gm, owner, cost_controller…) mở `/<KS>/procurement/price-variance` thấy bảng; người không có (thủ kho, nhận hàng) → 404, không có tab.
- Đổi khoảng ngày cập nhật bảng; ngày sai về mặc định.
- `pnpm lint && pnpm typecheck && pnpm test` xanh; có test Vitest cho hàm thuần nếu bạn viết (ví dụ chọn khoảng ngày mặc định).
