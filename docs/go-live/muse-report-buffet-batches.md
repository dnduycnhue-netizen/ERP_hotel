# Báo cáo kiểm thử Q325 — Buffet theo mẻ

- Main: `c0a8ea6` ("Merge feat/q325-buffet-batches: Q325 buffet theo me")
- Ngày kiểm: 02/12/2026, 14:35–15:11 (giờ VN). Khách sạn TEST47 duy nhất.
- Tài khoản: uat.chef (ghi), uat.gm, uat.owner, uat.outlet_head, uat.front_desk, uat.bartender, uat.storekeeper, uat.purchaser, uat.receiver, uat.cost_controller, uat.internal_audit, uat.accountant. Đăng nhập gõ tay; mật khẩu test dùng chung.
- Kết quả: A, B, C, F, G đạt. D đạt trừ D3. E đạt trừ owner. Nhánh giá vốn số KHÔNG kiểm được (BF-03). 4 lỗi mới: BF-01 (P2), BF-02 (P3), BF-03 (P2), BF-04 (P2).

## A. Chuẩn bị (chef, 14:35–14:39) — Đạt

| # | Kiểm | Kết quả |
|---|------|---------|
| A1 | Danh mục món, chọn món thử | Đạt. 82 món (76 buffet + 6 lẻ). Cột Foodcost/phần: TẤT CẢ "Chưa tính được (thiếu giá trần)" — kể cả 6 món ALA có giá bán 85.000–145.000đ. Chọn X = Bu_3 "ba chỉ xông khói(bacon)" (NVL0152 1.000 g/phần, 30 phần/mẻ, giá bán "—"); Y = Bu_4 "Bánh bèo sốt tôm" (9 dòng công thức, 30 phần/mẻ). Không tạo món mới. |
| A2 | Tạo phiên | Đạt. Danh sách ban đầu "Chưa có phiên buffet nào." Nút tạo là "Thêm phiên" (không phải "Tạo phiên" như đề bài). Phiên 02/12/2026 buổi Sáng, X dự kiến 30, Y dự kiến 10, khách 0, giá/khách trống. **Phiên 1 id `2cf475c2-0688-4451-b3a5-329c5f8ea012`** (không có mã ngắn). |
| A3 | Khối mẻ ban đầu | Đạt. Trạng thái "MỚI" (đề bài viết "Dự kiến"). Mô tả: "Ghi từng mẻ bếp nấu ra trong phiên; cuối phiên nhập số phần còn thừa. Hệ thống tính số phần ăn hết, phần bỏ phí và giá vốn thật của phiên. Giá vốn theo giá trần hiện hành, không tạo bút toán kho." X/Y: dự kiến 30/10, số mẻ 0, đã nấu 0, còn thừa "—", ăn hết "—", giá vốn/phần "—". Tổng: đã nấu 0, còn thừa 0, giá vốn đã nấu 0 đ, giá vốn bỏ phí 0 đ, tỷ lệ bỏ phí "—", giá vốn/khách "—", doanh thu 0 đ, giá vốn/doanh thu "—". "Các mẻ đã ghi: Chưa ghi mẻ nào." Form "Ghi mẻ" có (món mặc định X; "Số phần (để trống = số phần mỗi mẻ của món)"). Form thừa CHƯA có (chỉ xuất hiện sau khi có món nấu). Nút "Đóng phiên" DISABLED, "Hủy phiên" có. |

## B. Ghi mẻ (chef, phiên 1, 14:39–14:43) — Đạt

| # | Kiểm | Kết quả |
|---|------|---------|
| B1 | Mẻ mặc định (để trống) | Đạt. X → "Đã ghi mẻ.", 30 phần (đúng số phần/mẻ). Lúc 14:40. |
| B2 | Mẻ tay | Đạt. X 20 ("[GIẢ LẬP-Muse] mẻ 2") → "Đã ghi mẻ.", X = 50. Y 5 ("[GIẢ LẬP-Muse] mẻ Y") → ghi được (Y = 5, 14:40) nhưng toast riêng lần ghi Y không quan sát được — "Không chắc". Lưu ý: danh sách mẻ cập nhật chậm — mẻ X 20 chỉ hiện sau khi chờ thêm, mẻ Y 5 chỉ hiện sau khi tải lại trang (O-2). |
| B3 | Nhập sai | Đạt. 0 → "Dữ liệu không hợp lệ. Hãy kiểm tra lại các trường đã nhập." (thông báo chung, không phải "Số phần phải là số dương…"), không thêm mẻ. -3 → không thêm mẻ, toast lỗi KHÔNG quan sát được — "Không chắc". "abc" → ô nhận "abc", không thêm mẻ, toast KHÔNG quan sát được — "Không chắc". "2,5" → CHẤP NHẬN, "Đã ghi mẻ.", lưu 2,5 (không phải 25); X = 52,5, tổng 57,5. Nút "Ghi mẻ" KHÔNG bị tắt trước khi bấm ở cả 4 trường hợp (chỉ tắt tạm trong lúc xử lý). |
| B4 | Trạng thái sau mẻ đầu | Đạt. "MỚI" → "ĐANG DIỄN RA" (đề bài viết "Đang chạy" — khác cách gọi). |
| B5 | Bảng sau B3 | Đạt. X: dự kiến 30, số mẻ 3, đã nấu 52,5. Y: dự kiến 10, số mẻ 1, đã nấu 5. Tổng đã nấu 57,5. Cộng tay: 30+20+2,5 = 52,5 đúng. Danh sách mẻ đủ giờ VN + ghi chú. |
| B6 | Hủy mẻ | Đạt. Hủy mẻ X 20: "ab" → "Lý do hủy mẻ cần ít nhất 3 ký tự." (nút xác nhận KHÔNG bị tắt); "[GIẢ LẬP-Muse] ghi nhầm" → "Đã hủy mẻ." Mẻ gạch ngang + "Đã hủy: [GIẢ LẬP-Muse] ghi nhầm"; đã nấu X 52,5 → 32,5 (giảm đúng 20); mẻ đã hủy không còn nút "Hủy mẻ". Ghi lại X 20 ("[GIẢ LẬP-Muse] ghi lại sau hủy") → "Đã ghi mẻ.", X về 52,5, tổng 57,5. |
| B7 | Nút "Hủy" trong ô lý do | Đạt. Bấm "Hủy" trong ô lý do → ô đóng, mẻ Y KHÔNG bị hủy (vẫn 5 phần, còn nút "Hủy mẻ"). |

## C. Số phần thừa và giá vốn (chef, phiên 1, 14:44–14:45) — Đạt

| # | Kiểm | Kết quả |
|---|------|---------|
| C1 | Giá vốn/phần ban đầu | Đạt. X "—", Y "—". Ghi chú: "Có món chưa tính được giá vốn (thiếu công thức hoặc giá trần); phần giá vốn bên dưới chỉ cộng các món đã biết giá." + "Chưa nhập số phần thừa cho mọi món đã nấu nên chưa có tỷ lệ bỏ phí." Phép tính giá vốn bằng số KHÔNG kiểm được ở phiên này. |
| C2 | Thừa X = 99 (> đã nấu 52,5) | Đạt. "Số phần còn thừa không được lớn hơn số phần đã nấu." Tải lại: còn thừa X "—", Y "—" — KHÔNG lưu gì, kể cả Y (1 dòng sai làm cả lần lưu thất bại). |
| C3 | Để trống hết | Đạt. "Nhập số phần thừa ít nhất một món." Không lưu gì. |
| C4 | Thừa X = 3, Y = 1 | Đạt. "Đã lưu số phần thừa." Còn thừa X 3, Y 1; ăn hết X 49,5, Y 4; tổng thừa 4; ghi chú "Chưa nhập…" biến mất. Giá vốn bỏ phí "—" từng món, tổng 0 đ. |
| C5 | Sửa thừa X = 2 | Đạt. "Đã lưu số phần thừa." Còn thừa X 3 → 2, ăn hết X 50,5; Y không đổi; KHÔNG nhân đôi dòng; tổng thừa 3. |
| C6 | Nhánh món chưa biết giá | Đạt. Ghi chú nguyên văn như C1; giá vốn/phần "—"; "Giá vốn / doanh thu" "—"; "Tỷ lệ bỏ phí" "—"; "Giá vốn / khách" "—". Nhánh "cả 2 món đều biết giá" KHÔNG kiểm được ở phiên này. |
| C7 | Tải lại (F5) | Đạt. Mọi số giữ nguyên (đã nấu X 52,5/Y 5; còn thừa X 2/Y 1; ăn hết X 50,5/Y 4). |
| C8 | Đối chiếu tên Bu_4 | Đạt. Danh sách món: Bu_4 = "Bánh bèo sốt tôm" (lần 2 hiện đúng; xem O-1). |

## D. Đóng phiên và sau khi đóng (chef, 14:45–14:48) — Đạt trừ D3

| # | Kiểm | Kết quả |
|---|------|---------|
| D1 | Đóng phiên 1 (khách 10 × 200.000đ) | Đạt, có lệch BF-02. Form "Đóng phiên" ("Số khách", "Giá / khách"; mô tả "Đóng phiên ghi doanh thu = số khách × giá / khách vào sổ bán hàng."). Sau đóng: trạng thái "ĐÃ HOÀN TẤT", "Số khách:10· Giá / khách: 200.000 đ". Doanh thu 2.000.000 đ đúng. **"Giá vốn/khách" hiện 0 đ thay vì "—"** (BF-02); "Giá vốn/doanh thu" "—" đúng. Không quan sát được toast sau khi đóng — "Không chắc". |
| D2 | Sau khi đóng | Đạt. Form "Ghi mẻ" KHÔNG còn; danh sách mẻ KHÔNG còn nút "Hủy mẻ"; form "Đóng phiên" + nút "Hủy phiên" cũng KHÔNG còn; form "Số phần còn thừa cuối phiên" VẪN còn. Sửa thừa X 2 → 4 → "Đã lưu số phần thừa." (lần đọc đầu vẫn số cũ, đọc lại mới cập nhật); còn thừa X 4, ăn hết X 48,5, tổng thừa 5. Form ghi mẻ đã mất nên không thử ghi mẻ sau đóng được. |
| D3 | Phiên đã hủy | **Không kiểm được — BF-01.** Phiên 2 tạo xong (02/12 Trưa, id `4618857f-3ddd-4756-a66d-b6635cb55806`, X dự kiến 10, Y dự kiến 5, khách 0, "MỚI"). **Nút "Hủy phiên" bấm 3 lần đều KHÔNG phản hồi**: không hộp thoại, không ô lý do, không thông báo, trạng thái vẫn "MỚI" (kiểm cả trong danh sách). Lý do "[GIẢ LẬP-Muse] hủy thử" chưa được nhập; phiên 2 chưa hủy. Sau khi bấm "Lưu" tạo phiên 2, trang ở lại /new không có toast nhưng phiên đã có trong danh sách (O-6). |

## C-bổ sung. Món có giá vốn — KHÔNG kiểm được nhánh giá vốn số (BF-03)

- Lần 1 (14:49–14:52): form tạo món `/restaurant/dishes/new` có đủ trường (mã, tên, loại, số phần/mẻ, định lượng NVL + "Thêm dòng"). Đã nhập mã "Bu_5", tên "[GIẢ LẬP-Muse] Món có giá vốn", loại buffet, số phần/mẻ 10. **Danh sách NVL trong form KHÔNG có NVL0388** (gõ "NVL0388" chỉ nhảy tới "NVL0003 — Bánh Mì Burger (o)"; tìm trên trang không có; End → mục cuối "NVL0236 — lá chuối (xap)"). Đối chiếu `/master/items`: NVL0388 CÓ tồn tại (nhóm "Thịt & Cá", ĐVT kg, "Đang dùng") nhưng cột "ĐVT CÔNG THỨC" = "—" (trống), trong khi NVL0236 có "1 xap = 1 xap" — cơ chế lọc "Không chắc". Món CHƯA lưu, không có món nào được tạo.
- Lần 2 (14:53–14:55): **NVL0561 cũng KHÔNG có trong danh sách chọn** (gõ "NVL0561" → "NVL0003 — Bánh Mì Burger (o)"; gõ "Bánh bèo" → "BEP-NG002 — MÀNG BỌC THỰC PHẨM 600 (cuon)"; End → "NVL0236 — lá chuối (xap)"). Đối chiếu chỉ-đọc chi tiết Bu_4: công thức đã lưu CÓ dòng "Bánh bèo NVL0561 — 10 — cai — 0%" + 8 dòng khác (NVL0043, NVL0095, NVL0096, NVL0195, NVL0200, NVL0538, NVL0140, NVL0640); ngay cả NVL0538/NVL0640 trong công thức đó cũng KHÔNG có trong danh sách chọn. Mã "Bu_6" đã tồn tại sẵn ("Bu_6 — Bánh da lợn") nên mã dự kiến cũng đã trùng từ trước. Món Bu_6 KHÔNG tạo, phiên 3 KHÔNG tạo.
- Hệ quả: cả 2 nguyên liệu có giá trần (NVL0388 100.000đ/kg, NVL0561 5.000đ/cái — đã xác minh ở các ca trước) đều không chọn được khi tạo món mới, nên KHÔNG món nào trên TEST47 tạo được giá vốn. Toàn bộ phép tính giá vốn bằng số (giá vốn/phần, giá vốn đã nấu, giá vốn bỏ phí, tỷ lệ bỏ phí, giá vốn/khách, giá vốn/doanh thu) KHÔNG thể kiểm live — chỉ kiểm được nhánh "—" (C1/C6).

## E. Phân quyền (11 tài khoản, 14:56–15:05) — Đạt trừ owner

| Tài khoản | Kết quả |
|---|---|
| gm | Đạt. Khối mẻ + form "Ghi mẻ" (Món/Số phần/Ghi chú) có; "Đóng phiên" [disabled] + "Hủy phiên" có. Form thừa riêng không thấy — giải thích được: phiên 2 chưa nấu mẻ nào nên form thừa chưa xuất hiện (như A3). |
| **owner** | **Không đạt — BF-04.** Chi tiết phiên 2 → 404 "Không tìm thấy trang" (tải lại vẫn 404); danh sách `/restaurant/buffet` mở được nhưng "Chưa có phiên buffet nào." (01/12–02/12); `/restaurant` của owner KHÔNG có tab "Phiên buffet" (chỉ "Tặng món", "Cân rượu", "Kiểm kê Key Items"). Đề bài nói owner có quyền ghi buffet (buffet.manage) — thực tế không vào được khu vực buffet. |
| outlet_head | Đạt. Giống gm. |
| front_desk, bartender | Đạt. Khối mẻ + số CÓ; KHÔNG form "Ghi mẻ", KHÔNG nút "Hủy mẻ", KHÔNG form thừa, KHÔNG nút Đóng/Hủy phiên; không có form sửa phiên. Chỉ xem đúng thiết kế. |
| storekeeper, purchaser, receiver | Đạt. URL chi tiết → 404 nguyên văn. URL mobile `/m/.../restaurant/buffet` MỞ ĐƯỢC nhưng hiện "Hôm nay chưa có phiên buffet nào." dù phiên 2 Trưa nay tồn tại (O-7). Sidebar cả 3 KHÔNG có "Nhà hàng". |
| cost_controller, internal_audit | Đạt (theo dự đoán đề bài: không có quyền). Menu CÓ "Nhà hàng" nhưng bấm vào → lỗi quyền "Bạn chưa được cấp quyền restaurant.view để thực hiện thao tác này."; thanh phụ chỉ "Cân rượu", "Kiểm kê Key Items" (không tab "Buffet"); URL chi tiết → 404. |
| accountant | Đạt. Menu KHÔNG có "Nhà hàng"; `/restaurant` trực tiếp → 404; chi tiết → 404. |

## F. Điện thoại (chef, phiên 2, 15:05–15:08) — Đạt

| # | Kiểm | Kết quả |
|---|------|---------|
| F1 | Danh sách mobile | Đạt. `/m/.../restaurant/buffet` hiện phiên 2 "Trưa 2026-12-02", huy hiệu "Đã lên lịch" (desktop: "MỚI"), "Số khách: 0"; phiên Sáng "Đã đóng" (desktop: "ĐÃ HOÀN TẤT"). Mỗi phiên có khối mẻ ngay trong thẻ (bảng 9 cột, form Ghi mẻ, "Các mẻ đã ghi"). Bảng đủ 9 cột trong khung hẹp, KHÔNG thanh cuộn ngang; tiêu đề cột xuống 2–3 dòng nhưng đọc được; bố cục không vỡ. Khối thừa chỉ xuất hiện sau mẻ đầu. **URL chi tiết mobile trực tiếp `/m/.../buffet/<id>` → 404** — mobile không có trang chi tiết riêng; mọi thao tác làm trong thẻ phiên ở danh sách (O-7). |
| F2 | Ghi/hủy/thừa trên mobile | Đạt. (a) Mẻ X 5 ("[GIẢ LẬP-Muse] mẻ mobile") → "Đã ghi mẻ." (chữ nhỏ cuối thẻ phiên), X đã nấu 5, trạng thái "Đã lên lịch" → "Đang mở", khối thừa xuất hiện. (b) Mẻ Y 3 → "Đã ghi mẻ.", Y đã nấu 3, tổng nấu 8. (c) Hủy mẻ Y: "ab" → "Lý do hủy mẻ cần ít nhất 3 ký tự."; "[GIẢ LẬP-Muse] hủy thử mobile" → "Đã hủy mẻ.", Y gạch ngang + lý do, Y về 0, tổng nấu 5, ô thừa Y biến mất. (d) Thừa X = 1 → "Đã lưu số phần thừa.", X thừa 1, ăn hết 4, tổng thừa 1. Không bấm nhầm lần nào. "Không chắc" nút có đủ lớn cho ngón tay thật hay bàn phím số có hiện không (cloud không có bàn phím ảo, không đổi được cỡ màn hình). Thông báo là dòng chữ nhỏ cuối thẻ phiên, phải cuộn xuống mới thấy. |
| F3 | Đối chiếu văn phòng | Đạt. Văn phòng khớp mobile cả 3 số: đã nấu X 5, còn thừa X 1, ăn hết X 4. Phiên 2 vẫn mở. |

## G. Không có tác dụng phụ (chef + gm, 15:09–15:11) — Đạt

| # | Kiểm | Kết quả |
|---|------|---------|
| G0/G3 | Đọc lại mô tả khối mẻ | Đạt. Chef đọc phiên 1 + phiên 2, gm đọc phiên 2 — cả 3 lần đều Y HỆT phần A: "Ghi từng mẻ bếp nấu ra trong phiên; cuối phiên nhập số phần còn thừa. Hệ thống tính số phần ăn hết, phần bỏ phí và giá vốn thật của phiên. Giá vốn theo giá trần hiện hành, không tạo bút toán kho." Lần đọc ở phần E ("…được trừ vào kho… Giá vốn tự tính theo giá nhập kho… Ghi chú là bắt buộc…") là ĐỌC SAI — xem ghi chú phương pháp O-8. |
| G1 | Tồn kho + cảnh báo | Đạt. `/inventory/stock`: KHO-T047 NVL0388 41 kg, NVL0152 10 kg, NVL0561 199 cái, NVL0021 18 kg, NVL0240 8 kg; Kho bếp NVL0561 6 cái, NVL0388 3 kg — **cả 7 số KHÔNG ĐỔI** so với trước ca kiểm. Mẻ KHÔNG trừ kho ("không tạo bút toán kho" xác minh bằng số thật: X tổng 57,5 phần × 1 kg NVL0152 = 57,5 kg trong khi kho chỉ có 10 kg — nếu trừ thì đã âm). `/alerts` ("Cảnh báo chưa xử lý (14)"): KHÔNG có cảnh báo mới nào liên quan buffet; mới nhất vẫn là linen 09:43/09:41 02-12. KHÔNG bấm "Đánh dấu đã xử lý". |
| G2 | Doanh thu F&B | Đạt. `/restaurant/sales` kỳ 01–02/12: dòng buffet 02/12 "Buffet", 10 khách × 200.000 = 2.000.000 đ, giá vốn "—", lãi gộp "—" (đúng thiết kế). Không có dòng doanh thu/chi phí nào khác từ mẻ/thừa. Dòng còn lại duy nhất: 01/12 ALA-03 20 × 120.000 = 2.400.000 đ. Tổng kỳ 4.400.000 đ, tổng giá vốn 0 đ, ghi chú "Có món chưa tính được foodcost (thiếu giá trần) nên lãi gộp chưa đủ." |
| G4 | GM bấm "Hủy phiên" (phiên 2) | **Không đạt — BF-01 toàn cục.** GM bấm 1 lần, chờ 3 giây: KHÔNG phản hồi (không hộp thoại, không ô lý do, không thông báo). Tải lại: phiên 2 vẫn "ĐANG DIỄN RA", nút vẫn còn, mẻ không đổi. Tổng cộng chef 4 lần + gm 1 lần = **5 lần bấm, 0 phản hồi**. |

## Lỗi mới — Chuyển Claude Code

- **BF-01 (P2, UI): nút "Hủy phiên" chết.** Bấm 5 lần (chef 4 lần ở D + C-bổ sung, gm 1 lần ở G4) đều không phản hồi: không hộp thoại, không ô nhập lý do, không thông báo, trạng thái không đổi. Tính năng hủy phiên không dùng được qua UI với cả 2 vai trò có quyền. Phiên 2 (02/12 Trưa) không hủy được, vẫn đang mở.
- **BF-02 (P3, UI): "Giá vốn/khách" hiện 0 đ thay vì "—" khi không món nào biết giá.** Sau khi đóng phiên 1: "Giá vốn/khách" = 0 đ, trong khi "Giá vốn/doanh thu" = "—" và các ô giá vốn từng món = "—", tổng "Giá vốn đã nấu" = 0 đ. Đề bài ghi "Giá vốn/khách = Giá vốn đã nấu ÷ 10 (nếu có giá vốn)" — khi không có giá vốn thì kỳ vọng "—" như các ô còn lại. Không nhất quán nội bộ.
- **BF-03 (P2, UI/master-data): ô chọn NVL của form món không liệt kê hết vật tư.** Danh sách chọn chỉ tới NVL0236; NVL0388, NVL0561 (cả 2 đều có giá trần) và NVL0538, NVL0640 (đang nằm trong công thức đã lưu của Bu_4) đều không chọn được. Hệ quả: không món nào trên TEST47 tạo được giá vốn — toàn bộ 82 món đều "Chưa tính được (thiếu giá trần)" — và nhánh giá vốn số của buffet không thể kiểm live. Cần kiểm code ô chọn (giới hạn số dòng? lọc theo "ĐVT CÔNG THỨC"?).
- **BF-04 (P2, permission): owner không vào được buffet.** Chi tiết phiên → 404, danh sách trống, không có tab "Phiên buffet" — trong khi thiết kế ghi owner có buffet.manage (ghi). gm/outlet_head làm được như thiết kế. Nếu thiết kế thực tế không cho owner quyền này thì cần Duy chốt lại đề bài.

## Cần Duy quyết

- Không có mục mới. (BF-04 đã ghi ở trên: nếu Duy chốt owner KHÔNG cần quyền buffet thì BF-04 đóng lại thành "theo thiết kế".)

## Quan sát

- O-1: Bu_4 hiện tên khác nhau 1 lần ở phần A ("bắp cải xào với bơ"), 2 lần đọc sau đều "Bánh bèo sốt tôm" (A chi tiết + C8) — lần đọc lệch là đọc sai, đã giải quyết, không kết luận lỗi.
- O-2: danh sách mẻ cập nhật chậm sau khi ghi (B2: mẻ X 20 chỉ hiện sau khi chờ thêm, mẻ Y 5 chỉ hiện sau khi tải lại) — cùng họ lỗi danh sách không tự làm mới như COMP-01 (comps) / linen lô H.
- O-3: toast lỗi cho nhập -3/"abc" ở B3 không quan sát được ("Không chắc" — có thể chỉ thoáng qua); nhập 0 cho thông báo chung "Dữ liệu không hợp lệ…" thay vì câu riêng "Số phần phải là số dương…".
- O-4: nhãn trạng thái 3 cách gọi khác nhau: văn phòng "MỚI"/"ĐANG DIỄN RA"/"ĐÃ HOÀN TẤT"; mobile "Đã lên lịch"/"Đang mở"/"Đã đóng"; đề bài viết "Dự kiến"/"Đang chạy".
- O-5: nút "Lưu số phần thừa" có lúc hiện disabled trong cây truy cập nhưng bấm vẫn chạy; lần lưu C4 chậm hơn 1 giây mới hiện kết quả. Nút "Ghi mẻ" không bị tắt trước khi bấm với nhập sai (B3); nút xác nhận hủy mẻ không bị tắt với lý do "ab" (B6) — kiểm tra nằm ở lúc bấm, không phải ở trạng thái nút.
- O-6: không quan sát được toast sau khi đóng phiên 1 (D1) và sau khi bấm "Lưu" tạo phiên 2 (D3) — "Không chắc" có toast hay không (trạng thái đổi đúng, phiên tạo đúng).
- O-7: danh sách buffet mobile lọc theo quyền — tài khoản không quyền thấy "Hôm nay chưa có phiên buffet nào." (E3) trong khi chef thấy đủ phiên (F1); URL chi tiết mobile trực tiếp báo 404 (không có trang chi tiết mobile — thao tác làm trong thẻ phiên ở danh sách).
- O-8 (ghi chú phương pháp, KHÔNG phải lỗi sản phẩm): lần đọc mô tả khối mẻ ở phần E ("…được trừ vào kho… Giá vốn tự tính theo giá nhập kho… Ghi chú là bắt buộc khi nấu vượt dự kiến…") là ĐỌC SAI của agent — 3 lần đọc sau (A3, G0 ×2, G3) đều khớp nhau ở bản "không tạo bút toán kho / giá trần hiện hành", và tồn kho thực tế (G1) + mẻ X 2,5 không ghi chú vẫn được chấp nhận (B3) đều ủng hộ bản sau.
- O-9: tên hiển thị của owner đọc khác nhau 2 lần ("UAT Chủ sở hữu" lúc mới đăng nhập, "UAT Chủ đầu tư" trong menu hồ sơ) — "Không chắc", nhỏ.
- O-10: trang `/master/prices` hiện "Chưa có dữ liệu" ở cả 2 bảng trong 1 lần đọc (C-bổ sung 1) — "Không chắc" (có thể do bộ lọc mặc định; giá trần NVL0388/NVL0561 đã xác minh ở các ca trước).
- O-11: thông báo trên mobile chỉ là dòng chữ nhỏ cuối thẻ phiên, phải cuộn xuống mới thấy; nút bị disabled ~1–2 giây mỗi lần lưu rồi số + thông báo mới cập nhật cùng lúc.

## Dữ liệu giả lập đã tạo (cần dọn trước go-live thật)

- **Phiên 1** — 02/12/2026 buổi Sáng, id `2cf475c2-0688-4451-b3a5-329c5f8ea012`, **ĐÃ HOÀN TẤT**. X "ba chỉ xông khói(bacon)" đã nấu 52,5 (mẻ 30 + 20 + 2,5 + 20 ghi lại; 1 mẻ 20 đã hủy), còn thừa 4, ăn hết 48,5. Y "Bánh bèo sốt tôm" đã nấu 5, còn thừa 1, ăn hết 4. Tổng nấu 57,5, tổng thừa 5. Doanh thu 2.000.000 đ (10 khách × 200.000). Dòng doanh thu buffet 02/12 trong báo cáo F&B.
- **Phiên 2** — 02/12/2026 buổi Trưa, id `4618857f-3ddd-4756-a66d-b6635cb55806`, **vẫn đang mở ("MỚI"/"ĐANG DIỄN RA")** — không hủy được do BF-01. X đã nấu 5 (1 mẻ mobile), còn thừa 1, ăn hết 4. Y đã nấu 0 (1 mẻ 3 phần đã hủy). Mọi ghi chú mẻ/thừa đều mang "[GIẢ LẬP-Muse]".
- Không tạo món mới nào (Bu_5/Bu_6 chỉ gõ dở, không lưu). Không đổi tồn kho. Không tạo cảnh báo mới. Không bấm "Đánh dấu đã xử lý" ở cảnh báo nào.

## Chưa kiểm được

- Toàn bộ phép tính giá vốn bằng số (giá vốn/phần, giá vốn đã nấu, giá vốn bỏ phí, tỷ lệ bỏ phí, giá vốn/khách, giá vốn/doanh thu với số thật) — bị chặn bởi BF-03 (không món nào có giá vốn tính được trên TEST47).
- Luồng hủy phiên (D3) — bị chặn bởi BF-01 (nút chết).
- Luồng ghi của owner — bị chặn bởi BF-04 (owner không vào được buffet).
- Cỡ nút/bàn phím số trên điện thoại thật — trình duyệt cloud không đổi được cỡ màn hình, không có bàn phím ảo.
