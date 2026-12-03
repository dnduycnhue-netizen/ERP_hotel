# Giao việc cho Muse — kiểm tra "Sản xuất lô" (Q341)

> Người giao: Claude Code (theo yêu cầu Duy). Làm **một mình, tuần tự**. Chỉ **kiểm tra bằng trình duyệt**, không sửa code, không tạo nhánh, không commit.
> Đọc trước: `AGENTS.md`, `docs/modules/M06h-production-batches.md`.
> Mật khẩu chung **Duy dán riêng vào cuộc trò chuyện**. Không ghi mật khẩu vào file/ảnh/log.

## Luật
1. Chỉ dùng giao diện web, tài khoản `uat.*`, khách sạn **TEST47**. Không `supabase`, không SQL/RPC trực tiếp, không `vercel`, không service role key.
2. KHÔNG đổi cấu hình (cờ `rule.*`, vai trò, quyền, module, tài khoản, khóa kỳ).
3. Chỉ tạo dữ liệu có tiền tố ghi chú **"MUSE-PRD"** để Claude Code dọn sau. Không sửa/xóa dữ liệu có sẵn.
4. Không bịa kết quả. Mỗi bước ghi **Đạt / Không đạt / Không kiểm được** kèm thông báo nguyên văn.
5. Kẹt > 20 phút một bước → ghi lý do, bỏ qua.
6. Báo cáo ghi vào `docs/go-live/muse-report-production.md` (chỉ tạo file này, không commit).

## Chuẩn bị dữ liệu (làm đầu tiên)
- Vào `/{property}/restaurant/production/standards` bằng tài khoản có quyền định mức (`uat.cost_controller` hoặc `uat.gm`). Nếu chưa có định mức, tạo **một** định mức: thành phẩm = một bán thành phẩm bất kỳ trong danh sách; 2 nguyên liệu, ví dụ 0,5 và 0,2 đơn vị cho 1 đơn vị thành phẩm; dung sai 5%.
- Vào `/inventory/stock` (kho bếp hoặc kho chính TEST47): xác nhận **mỗi nguyên liệu trên có tồn ≥ 10**. Thiếu tồn → ghi "Không kiểm được các bước duyệt", nhập tồn qua luồng nhận hàng nếu bạn có quyền; không có đường nào thì dừng phần đó và báo.

## Kịch bản

### P1. Lập phiếu (chef — `uat.chef`)
1. Mở `/restaurant/production`. Kiểm tra đủ 4 trạng thái hiển thị đúng (đang tải, rỗng, lỗi, có dữ liệu) khi quan sát được.
2. Lập phiếu: chọn kho, thành phẩm, số lượng thu được (vd 10), thêm 2 nguyên liệu đúng định mức (vd 5 và 2), ghi chú "MUSE-PRD-1". Gửi duyệt → thông báo "Đã gửi phiếu chờ duyệt.", phiếu trạng thái **Chờ duyệt**.
3. **Mù**: chef **không** thấy định mức, giá trị nguyên liệu, giá vốn, cột kỳ vọng/lệch ở danh sách và ở trang chi tiết; chỉ thấy phiếu của chính mình; không vào được `/production/standards` (phải hiện thông báo không đủ quyền tiếng Việt, không lộ mã quyền thô). Kiểm tra cả khi tải lại trang.
4. Validate form: số lượng 0/âm/5 chữ số lẻ, trùng một nguyên liệu 2 lần, thiếu thành phẩm, 0 nguyên liệu → mỗi trường hợp phải báo lỗi tiếng Việt, không mã `ERR_*` thô, không lỗi 500.

### P2. Duyệt + ghi sổ (người duyệt khác người lập — `uat.outlet_head` hoặc `uat.gm`)
1. Mở phiếu P1. Thấy: định mức/đơn vị, kỳ vọng, lệch, giá trị theo định mức, dung sai.
2. **SoD**: thử duyệt bằng chính `uat.chef` (nếu chef có nút duyệt) hoặc người lập khác → phải bị chặn bằng thông báo tiếng Việt. Ghi nguyên văn.
3. Ghi nhận **tồn trước** của 2 nguyên liệu và thành phẩm. Duyệt bằng người khác → "Đã duyệt và ghi sổ kho." Trạng thái **Đã ghi sổ**.
4. Kiểm tra tồn sau: nguyên liệu giảm đúng (5 và 2), thành phẩm tăng 10; thẻ kho có bút toán xuất sản xuất + nhập sản xuất; giá vốn/đơn vị = tổng giá trị nguyên liệu ÷ 10 (so với màn hiển thị, không cần tự tính tiền chính xác từng đồng — chỉ kiểm tra hợp lý và nhất quán giữa danh sách, chi tiết, báo cáo).
5. Bấm duyệt lần 2 trên phiếu đã ghi sổ (mở 2 tab, duyệt ở tab cũ) → phải báo lỗi tiếng Việt, tồn không đổi thêm.

### P3. Vượt định mức → cảnh báo
1. `uat.chef` lập phiếu mới "MUSE-PRD-2": thu được 10, nguyên liệu dùng **gấp đôi** định mức (vd 10 và 4).
2. Người duyệt mở phiếu: thấy dấu "Vượt định mức quá dung sai". Duyệt → thông báo "Đã duyệt. Nguyên liệu vượt định mức nên đã tạo cảnh báo."
3. Vào trang cảnh báo/thông báo của khách sạn: có cảnh báo `PRODUCTION_OVERUSE` (hoặc tên tiếng Việt tương ứng) hay không? Ghi cách hiển thị, có mã thô không.
4. Biên: lập phiếu dùng **vừa trong dung sai** (vd định mức × 1,03) → duyệt **không** tạo cảnh báo.

### P4. Tồn không đủ
Lập phiếu "MUSE-PRD-3" với 1 nguyên liệu số lượng **lớn hơn tồn** → duyệt → phải báo lỗi tồn không đủ bằng tiếng Việt, phiếu **vẫn Chờ duyệt**, tồn không đổi (kiểm tra cả nguyên liệu thứ hai không bị trừ).

### P5. Từ chối + đảo
1. Lập "MUSE-PRD-4", người duyệt **Từ chối** với lý do < 3 ký tự → bị chặn; với lý do hợp lệ → **Từ chối**, tồn không đổi.
2. Phiếu đã ghi sổ ở P2: **Đảo** (lý do hợp lệ) → trạng thái **Đã đảo**, tồn quay về trước khi ghi sổ (nguyên liệu tăng lại, thành phẩm giảm lại). Đảo lần 2 → báo lỗi.
3. Kịch bản khó: nếu thành phẩm của P2 đã bị lĩnh/xuất bớt khiến không đủ để đảo, đảo phải bị chặn bằng thông báo rõ ràng (chỉ làm nếu dễ dựng, không thì ghi "Không kiểm được").

### P6. Định mức (người có quyền định mức)
Thêm/sửa/xóa một dòng định mức; dung sai ngoài khoảng hợp lý (âm, > 100) và số lượng 0/âm → báo lỗi tiếng Việt. Lưu rồi tải lại: dữ liệu còn. Người chỉ có quyền duyệt (không có `standard.manage`) mở trang định mức → chỉ xem hoặc bị chặn, ghi rõ cái nào, và nút Lưu phải ẩn.

### P7. Báo cáo giá thành + danh sách
Trên `/restaurant/production` (tài khoản có quyền xem): đổi bộ lọc Từ ngày/Đến ngày (đảo ngày from > to → báo lỗi), báo cáo giá thành khớp với phiếu đã ghi sổ (không tính phiếu Từ chối/Đã đảo). Đọc số: có dấu phân cách, đơn vị VND, số lượng tối đa 4 số lẻ hiển thị gọn.

### P8. Quyền & điều hướng
Với từng tài khoản (`uat.chef`, `uat.outlet_head`, `uat.cost_controller`, `uat.gm`, `uat.storekeeper`, `uat.receiver`, `uat.front_desk`): tab "Sản xuất lô" / "Định mức lô" có hiện không, vào URL trực tiếp thì sao. Mong đợi: người không có quyền không thấy tab, vào thẳng URL ra thông báo tiếng Việt. Báo bảng tài khoản × (thấy tab, lập, duyệt, xem định mức, xem giá).

### P9. Giao diện chung
- Khung 390 px: form lập phiếu, danh sách, trang chi tiết có tràn ngang không.
- Console trình duyệt: lỗi/cảnh báo đỏ khi thao tác.
- Network: người lập (chef) mở trang chi tiết/danh sách — phản hồi có chứa giá trị/định mức không? (mù phải được thực thi ở dữ liệu).
- Chuỗi tiếng Việt có dấu đầy đủ, không còn chữ Anh/mã thô (`ERR_`, `production_`, `PRODUCTION_OVERUSE`, mã quyền).
- Tên đơn vị (Kg, lít...) hiện tên, không phải mã `UOM`.

## Báo cáo (`docs/go-live/muse-report-production.md`)
1. Bảng P1–P9: Đạt / Không đạt / Không kiểm được + thông báo nguyên văn.
2. Lỗi tìm được: mức độ (chặn / sai số liệu / giao diện), các bước tái hiện, ảnh chụp nếu có.
3. Dữ liệu test đã tạo (số phiếu `PRD-…`, nhãn MUSE-PRD) để dọn.
4. Việc bỏ dở và lý do.
