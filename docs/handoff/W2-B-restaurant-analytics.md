# W2-B — Giao diện "Menu Engineering" và "Flash cost F&B" (Q336, Q337)

Nhánh làm việc: `feat/muse-restaurant-analytics-ui`, rẽ từ nhánh hợp đồng **`feat/q335-w2-contracts`** (KHÔNG từ `main`).
Lệnh: `git fetch origin && git checkout -b feat/muse-restaurant-analytics-ui origin/feat/q335-w2-contracts`

Một agent làm cả hai vì cùng sửa tab Nhà hàng và layout Nhà hàng (tránh xung đột).

## Hợp đồng đã có sẵn (Claude Code đã làm, không sửa)
- RPC `menu_engineering(p_property, p_from, p_to)` (rehearsal 17/17) và `fnb_flash(p_property, p_date)` (rehearsal 22/22); sẽ áp lên production trước khi bạn kiểm giao diện.
- `src/features/menu-engineering/{types,queries}.ts` (`getMenuEngineering`) và `src/features/fnb-flash/{types,queries}.ts` (`getFnbFlash`).
- Khối chuỗi `vi.menuEng` và `vi.fnbFlash` trong `src/i18n/vi.ts` (đủ chuỗi; chỉ thêm khóa MỚI vào cuối khối nếu thật cần).
- Quyền xem cả hai: `report.view.rpt_fnb_revenue` (owner, gm, internal_audit).
- Mẫu tham khảo: trang AvT `src/app/(app)/[property]/restaurant/avt/` (layout 404, page, loading, error) và `restaurant-nav.tsx`.

## Được sửa / tạo
- TẠO `src/app/(app)/[property]/restaurant/menu-engineering/{layout,page,loading,error}.tsx`.
- TẠO `src/app/(app)/[property]/restaurant/flash-cost/{layout,page,loading,error}.tsx`.
- TẠO `src/components/restaurant/menu-engineering-table.tsx`, `src/components/restaurant/flash-cost-panel.tsx` (+ test Vitest cho hàm thuần nếu có).
- SỬA `src/components/restaurant/restaurant-nav.tsx`: thêm HAI tab ("Menu Engineering", "Flash cost") hiện khi `useCan("report.view.rpt_fnb_revenue")`, đặt sau tab "AvT hằng ngày".
- SỬA `src/app/(app)/[property]/restaurant/layout.tsx`: thêm `perms.has("report.view.rpt_fnb_revenue")` vào `canAccess`.
- SỬA `src/components/shell/nav-items.ts` CHỈ để thêm `"report.view.rpt_fnb_revenue"` vào danh sách `visible` của mục "restaurant".
- KHÔNG sửa `supabase/**`, `database.types.ts`, `src/features/**`, `errors.vi.ts`, CHANGELOG, package.json.

## Menu Engineering — yêu cầu
1. Bộ lọc Từ/Đến ngày (mặc định 30 ngày gần nhất, Asia/Ho_Chi_Minh), "Xem", lối tắt "30 ngày gần nhất"; tham số URL; ngày sai → mặc định.
2. Thẻ tóm tắt: số món có bán (`dishes`), tổng số phần (`qty_total`), ngưỡng bán chạy (`pop_threshold_pct`), ngưỡng lãi cao (`cm_threshold`, `formatMoney`) — thay `{n}` trong `popThreshold`/`cmThreshold`; null → "—".
3. Bảng món (cột `vi.menuEng.col*`) sắp theo số phần bán giảm dần (RPC đã sắp). Cột Phân loại hiện nhãn màu: Ngôi sao (xanh), Bò cày (vàng), Câu đố (xanh dương/tím), Chó (đỏ nhạt), Chưa tính được (xám) — chữ rõ, không chỉ dựa vào màu.
4. Dưới bảng hoặc khối chú giải: bốn dòng gợi ý hành động `hintStar/hintPlowhorse/hintPuzzle/hintDog` + `hintUnknown`.
5. (Tùy chọn, nếu gọn) lọc nhanh theo phân loại bằng nút/URL `?class=`.
6. Bốn trạng thái; ghi chú `note` dưới bảng.

## Flash cost — yêu cầu
1. Chọn ngày (ô ngày + nút "Hôm qua", mặc định hôm qua), tham số `?date=`; ngày sai → hôm qua.
2. Hai khối: "Trong ngày {date}" (`day`) và "Lũy kế tháng (từ {from})" (`mtd`, `month_from`). Mỗi khối: các thẻ Doanh thu, Giá vốn lý thuyết, Giá vốn %, Chênh lệch AvT (ròng, `formatMoneySigned`), Giá vốn ước tính thực tế, Giá vốn thực tế %, Dòng chưa biết giá vốn; rồi bảng "Theo nguồn" (Bán theo món/Buffet/Tiệc từ `by_source`, bỏ nguồn không có) và bảng "Theo nhóm món" (`by_group`; `group_name` rỗng → "Chưa phân nhóm"; lưu ý RPC không đưa buffet vào nhóm).
3. Tỷ lệ `null` → "—". Không tự tính lại số tiền ở JS ngoài việc hiển thị (không cộng giá vốn/doanh thu); chỉ định dạng.
4. Bốn trạng thái; khi doanh thu = 0 hiện `empty`; ghi chú `note`.

## Tiêu chí nghiệm thu (Claude Code kiểm)
- gm/owner mở được cả hai trang; `uat.chef`, `uat.front_desk` → 404 và không thấy tab; `internal_audit` vào được khu Nhà hàng (qua quyền mới) và thấy hai tab.
- Số liệu hiển thị đúng bằng số RPC trả (đối chiếu với `AvT hằng ngày` cho "Chênh lệch AvT").
- `pnpm lint && pnpm typecheck && pnpm test` xanh.
