# Báo cáo kiểm chức năng cân rượu quầy bar (Q310 / M-08)

- **Main:** 1cedf8301 (kiểm bằng git fetch trước ca)
- **Site:** https://erp-hotelhoian.vercel.app — chỉ TEST47 (b0000000-0000-4000-8000-000000000002)
- **Thời gian:** 30/11/2026 18:11 → 18:26 (Pha 1 xong; Pha 2 làm ngày nghiệp vụ mới, 01/12/2026) (giờ Asia/Ho_Chi_Minh)
- **Tài khoản:** uat.* (hạn 13/12/2026). Mật khẩu/PIN do Duy cung cấp, không ghi vào file/log/ảnh.

## 1. Bảng A1–A4, B1–B2, C1–C6, D1–D4, E1–E2, F1–F3, G1–G6, H1–H2

| Bước | Kết quả | Bằng chứng |
|---|---|---|
| A1. Bartender mobile: thẻ "Cân rượu" + bar-weigh trước khi nhập vỏ/tỷ trọng | **Đạt** | Hub /m/.../restaurant CÓ thẻ "Cân rượu" — "Cân rượu — Cân từng chai rượu đã mở và đếm chai chưa mở. Bạn không thấy số sổ." (các thẻ khác: Bếp, Bán hàng, Buffet, Đặt tiệc). Trang bar-weigh: tiêu đề "Cân rượu cuối ngày", mô tả "Cân từng chai rượu đã mở và đếm chai chưa mở. Bạn không thấy số sổ.", bộ chọn "Quầy bar" hiện "Kho bếp (Demo)", thông báo nguyên văn: "Chưa có mặt hàng rượu nào cân được. Hãy nhập vỏ chai (gram) và tỷ trọng cho mặt hàng trong Danh mục → Vật tư." Không đổi được cỡ cửa sổ (kiểm trên cửa sổ hiện tại). |
| A2. gm, storekeeper, purchaser, hk_attendant: mobile bar-weigh | **Đạt** | Cả 4 đều bị chặn, cùng thông báo nguyên văn: "Không thể tải dữ liệu" + "Bạn chưa được cấp quyền spirit.weigh.perform để thực hiện thao tác này." (không phải 404). Hub mobile của GM mở được, 4 thẻ (Bếp, Bán hàng, Buffet, Đặt tiệc), KHÔNG có thẻ "Cân rượu". Hub mobile của storekeeper/purchaser/hk_attendant KHÔNG mở được — "Không tìm thấy trang — Đường dẫn không tồn tại hoặc khách sạn này không nằm trong phạm vi truy cập của bạn." (tải lại 1 lần vẫn vậy) nên không thấy thẻ. |
| A3. Bartender: /restaurant/spirit-weigh bị chặn | **Đạt** | Bị chặn quyền, nguyên văn: "Không thể tải dữ liệu — Bạn chưa được cấp quyền spirit.weigh.review để thực hiện thao tác này." (không phải 404). Thanh tab Nhà hàng của bartender: Bếp, Món ăn, Bán hàng, Buffet, Đặt tiệc, Sảnh tiệc — KHÔNG có tab "Cân rượu". |
| A4. gm, owner: /restaurant/spirit-weigh, danh sách rỗng | **Đạt** | Cả hai đều thấy trang "Kết quả cân rượu", mô tả "So ml còn thực tế với ml lý thuyết đã bán theo công thức; chỉ báo cáo, không tự điều chỉnh kho.", bộ lọc "Tất cả" + "Chỉ phiên có lệch", danh sách "Chưa có phiên cân rượu nào." Tab "Cân rượu" có trong thanh tab của GM (đang active). Thanh tab của owner chỉ hiện duy nhất tab "Cân rượu" (không thấy các tab khác như ở GM) — ghi nhận, chưa kết luận lỗi. |
| B1. NVL0031: Vỏ chai 520 g, Tỷ trọng 0,99 | **Đạt** | Tài khoản làm được: uat.storekeeper (có nút "Sửa vật tư", không cần đổi sang gm). Trước khi nhập cả hai trường đều trống. Nhập Vỏ chai = 520, Tỷ trọng = 0,99, bấm "Lưu" → hộp thoại tự đóng, về danh sách Vật tư. Thông báo sau khi lưu: "Không chắc" (đọc lại sau 2 giây không thấy dòng thông báo nào). Xác nhận bằng cách mở lại: "Khối lượng bì (g)" = 520, "Tỷ trọng (g/ml)" = "0,99". Lưu ý: nhãn trên màn hình là "Khối lượng bì (g)" (gợi ý "VD: 450 (vỏ chai rượu)"), không phải "Vỏ chai (gram)" như brief ghi; tỷ trọng nhập dạng 0.99, hiển thị lại "0,99". |
| B2. NVL0399: Vỏ chai 500 g, Tỷ trọng 0,99 | **Đạt** | Trước khi nhập cả hai trường đều trống. Nhập 500 / 0,99, "Lưu" → về danh sách. Thông báo sau khi lưu: "Không chắc" (như B1, không đọc được dòng thông báo). Mở lại xác nhận: "Khối lượng bì (g)" = 500, "Tỷ trọng (g/ml)" = "0,99". |
| C1. Bartender quầy A: bắt đầu cân hôm nay | **Đạt một phần** | Tiêu đề "Cân rượu cuối ngày", "Bạn không thấy số sổ.", ô chọn quầy "Quầy bar" (ban đầu "Kho bếp (Demo)", đã chọn lại "Kho nhà hàng (Demo)", URL thêm ?w=d885f7b0-e5c8-4fa9-a921-e42cf689c911). Trước khi bấm bắt đầu, trên màn CHƯA thấy danh sách mặt hàng, chỉ có nút "Bắt đầu cân hôm nay" (khác kỳ vọng). Sau khi bấm mới hiện 2 mặt hàng, mỗi mặt hàng ghi "750ml/chai" (không có khoảng trắng như kỳ vọng "750 ml/chai"): "dalat red wine", "dalat white wine 750ml"; mỗi mặt hàng có "Chai chưa mở", "Chai đã mở — cân từng chai (gram)", nút "Thêm chai đã mở", "Tạm tính còn: 0 ml", nút "Nộp kết quả". |
| C2. Kiểm tra mù (không số sổ/lệch) | **Đạt** | Các dòng trên màn cân: "Cân rượu cuối ngày", "Cân từng chai rượu đã mở và đếm chai chưa mở. Bạn không thấy số sổ.", "Quầy bar", tên mặt hàng, "750ml/chai", "Chai chưa mở", "Chai đã mở — cân từng chai (gram)", "Thêm chai đã mở", "Tạm tính còn: 0 ml", "Nộp kết quả". Ngoài câu "Bạn không thấy số sổ." (nhắc "số sổ" trong câu phủ định), KHÔNG có chữ nào về tồn, lý thuyết hay chênh lệch; chỉ có "Tạm tính còn: N ml". Không hiện chữ trạng thái phiên (ví dụ "Đang cân") — "Không chắc" về nhãn trạng thái ở màn này. |
| C3. Giới hạn gram (400 g, 1500 g bị chặn) | **Đạt một phần** | Cả hai đều bị chặn, phiên vẫn ở màn cân, chưa nộp — nhưng thông báo chung chung, không nêu ngưỡng: "dalat red wine: Dữ liệu không hợp lệ. Hãy kiểm tra lại các trường đã nhập." (không nhắc 520 g hay chai đầy 1262,5 g). Nhập 400 g → "Tạm tính còn: 0ml", nút "Nộp kết quả" bị vô hiệu hoá ở lần đọc ngay sau; nhập 1500 g → "Tạm tính còn: 990ml" (tạm tính vẫn tính), bấm nộp thì hiện đúng thông báo trên. |
| C4. Nhập đúng + thử nộp khi thiếu white wine | **Không đạt** (xem SW-01) | Nhập đúng red = 1 chưa mở + 1 mở 916 g, white = 2 chưa mở: "Tạm tính còn: 1150ml" (red) và "Tạm tính còn: 1500ml" (white), đúng kỳ vọng. Thử nộp khi white = 0: hệ thống COI 0 LÀ HỢP LỆ — KHÔNG hiện thông báo "Còn mặt hàng rượu chưa được cân" hay bất kỳ thông báo đòi nhập nào; lần đọc lại sau khi bấm nộp đã hiện "Đã nộp kết quả cân rượu." và trang chuyển sang trạng thái đã nộp. Bước "nhập lại white = 2" KHÔNG thực hiện được. |
| C5. Nộp phiên mốc gốc quầy A | **Đạt một phần** | Thông báo "Đã nộp kết quả cân rượu." Tải lại trang: chỉ còn "Hôm nay đã nộp kết quả cân rượu.", "Quầy bar", "Kho nhà hàng (Demo)", nút "← Quay lại quầy bar" — không cho cân lại, đúng kỳ vọng về trạng thái khóa, NHƯNG số liệu đã nộp là white = 0 ml chứ không phải 1500 ml (hệ quả SW-01). |
| C6. gm xem chi tiết phiên quầy A | **Đạt một phần** | Đúng 1 phiên: "30/11/2026", "Kho nhà hàng (Demo)", "Đã nộp · Mốc gốc", "2 dòng", "0 dòng lệch", "Người nộp UAT Bartender". Chi tiết (id 53ef32dd-b925-4d03-a239-4e87d7b76da3): chú thích nguyên văn "Đây là phiên mốc gốc: chưa tính chênh lệch. Phiên sau sẽ so với phiên này." Các cột: MẶT HÀNG, ĐẦU KỲ (ML), NHẬP (ML), CÒN (ML), THỰC DÙNG (ML), LÝ THUYẾT (ML), LỆCH (ML), LỆCH (%), CÂN LẦN ĐẦU (ML), TRẠNG THÁI. Red: Còn "1.150", các cột khác "—". White: Còn "0" (KHÔNG phải 1500 như kỳ vọng — hệ quả SW-01), các cột còn lại "—". Trang chi tiết có nút "Hủy phiên" (không bấm). |
| D1. Bartender quầy B: mốc gốc (cùng số liệu) | **Đạt** | Ô chọn quầy đã sẵn "Kho bếp (Demo)". Red 1 nguyên + 1 mở 916 g → "Tạm tính còn: 1150 ml"; white 2 nguyên → "Tạm tính còn: 1500 ml"; đúng kỳ vọng. Bấm "Nộp kết quả": sau ~5 giây trang chuyển sang "Hôm nay đã nộp kết quả cân rượu." Toast "Đã nộp kết quả cân rượu." KHÔNG quan sát được trong các lần đọc lại — "Không chắc" về câu toast này, chỉ chắc dòng trạng thái sau khi nộp. |
| D2. gm hủy phiên quầy B | **Đạt** | Danh sách lúc đó có 2 phiên 30/11. Chi tiết phiên quầy B (id 4ef391cd-5e08-4c9b-a7c2-fdc2f962c62e): "Kho bếp (Demo) · 30/11/2026", "Đã nộp · Mốc gốc", red "CÒN 1.150", white "CÒN 1.500". Bấm "Hủy phiên" mở khung hủy ngay trên trang (không phải cửa sổ bật lên): ô "Lý do hủy phiên (ít nhất 5 ký tự)", nút "Xác nhận hủy" đang tắt, nút "Hủy". Nhập "ab" → "Xác nhận hủy" vẫn tắt, không hiện thông báo lỗi nào khác. Nhập "[GIẢ LẬP-Muse] cân rượu hủy thử" → "Đã hủy · Mốc gốc", dòng nguyên văn "Lý do hủy: [GIẢ LẬP-Muse] cân rượu hủy thử", kèm chú thích "Đây là phiên mốc gốc: chưa tính chênh lệch. Phiên sau sẽ so với phiên này." |
| D3. Bartender cân lại quầy B; gm xem danh sách | **Đạt** | Sau khi hủy, quầy B lại hiện nút "Bắt đầu cân hôm nay" (được bắt đầu phiên mới). Cân lại đúng số liệu cũ (red 1150 ml, white 1500 ml) và nộp → "Hôm nay đã nộp kết quả cân rượu." Danh sách GM: 3 phiên ngày 30/11/2026. |
| D4. Tổng kết phiên hôm nay | **Đạt** | 3 phiên, đều "30/11/2026", "2 dòng", "0 lệch", người nộp "UAT Bartender": (1) Kho bếp (Demo) — "Đã nộp · Mốc gốc"; (2) Kho bếp (Demo) — "Đã hủy · Mốc gốc"; (3) Kho nhà hàng (Demo) — "Đã nộp · Mốc gốc". Quầy A và B mỗi quầy có đúng 1 phiên "Đã nộp · Mốc gốc", ngoài 1 phiên quầy B "Đã hủy". Phiên quầy A không bị đụng trong buổi này. |
| E1. Ghi bán ALA-03 ×20 | Pha 2 chưa làm được (cùng ngày 30/11) | — |
| E2. Lý thuyết kỳ vọng | Pha 2 chưa làm được | — |
| F1–F3. Quầy A hôm sau: khớp | Pha 2 chưa làm được | — |
| G1–G6. Quầy B hôm sau: lệch → cân lại → cảnh báo | Pha 2 chưa làm được | — |
| H1–H2. Quyền xem (cost_controller, internal_audit; bartender bị chặn) | Pha 2 chưa làm được | — |

## 2. Bảng số liệu các phiên

| Phiên | Còn (ml) | Đầu kỳ | Thực dùng | Lý thuyết | Lệch ml | Lệch % | Trạng thái | So với kỳ vọng |
|---|---|---|---|---|---|---|---|---|
| Quầy A mốc (30/11) | red 1150, white **0** | — | — | — | — | — | Đã nộp · Mốc gốc | **LỆCH: white kỳ vọng 1500, thực tế 0 (SW-01)**; red đúng; lệch "—" đúng |
| Quầy B mốc (30/11) | red 1150, white 1500 | — | — | — | — | — | Đã nộp · Mốc gốc (sau 1 phiên Đã hủy) | Đúng kỳ vọng (phiên đầu id 4ef391cd-5e08-4c9b-a7c2-fdc2f962c62e đã hủy với lý do marker; phiên cân lại đúng số liệu) |
| Quầy A hôm sau | Pha 2 | — | — | — | — | — | — | red Còn 1050, Thực dùng 100, Lý thuyết 100, Lệch 0, Trong ngưỡng |
| Quầy B hôm sau | Pha 2 | — | — | — | — | — | — | red Còn 1020, Thực dùng 130, Lý thuyết 100, Lệch +30, +30%, Vượt ngưỡng; Cân lần đầu 1010 |

## 3. Nguyên văn mọi thông báo lỗi/chặn

- "Chưa có mặt hàng rượu nào cân được. Hãy nhập vỏ chai (gram) và tỷ trọng cho mặt hàng trong Danh mục → Vật tư." (A1, bar-weigh trước khi nhập liệu)
- "Bạn chưa được cấp quyền spirit.weigh.perform để thực hiện thao tác này." (A2, 4 tài khoản không có quyền cân)
- "Bạn chưa được cấp quyền spirit.weigh.review để thực hiện thao tác này." (A3, bartender mở trang kết quả)
- "Không tìm thấy trang — Đường dẫn không tồn tại hoặc khách sạn này không nằm trong phạm vi truy cập của bạn." (A2, hub Nhà hàng mobile của storekeeper/purchaser/hk_attendant)
- "dalat red wine: Dữ liệu không hợp lệ. Hãy kiểm tra lại các trường đã nhập." (C3, gram 400 g và 1500 g đều bị chặn bằng thông báo này)
- "Đã nộp kết quả cân rượu." (C4/C5, nộp phiên)
- "Hôm nay đã nộp kết quả cân rượu." (C5, tải lại trang sau khi nộp)
- "Đây là phiên mốc gốc: chưa tính chênh lệch. Phiên sau sẽ so với phiên này." (C6, chú thích chi tiết phiên mốc gốc)
- "Lý do hủy: [GIẢ LẬP-Muse] cân rượu hủy thử" (D2, sau khi hủy phiên quầy B)

## 4. Màn bartender có lộ số sổ/lệch không?

**Không.** Trên màn cân chỉ có "Tạm tính còn: N ml" tính từ số vừa nhập; không có chữ nào về tồn, lý thuyết hay chênh lệch. Ngoại lệ duy nhất là câu "Bạn không thấy số sổ." nhắc "số sổ" trong câu phủ định (mô tả tính năng, không phải số liệu). Xem C2.

## 5. Lỗi mới

### Chuyển Claude Code

- **SW-01 (P2, UI/DB-RPC): nộp phiên khi một mặt hàng chưa được cân (0 chai) vẫn được chấp nhận — không có cảnh báo "Còn mặt hàng rượu chưa được cân".**
  - Tài khoản: uat.bartender@erp.internal. URL: /m/b0000000-0000-4000-8000-000000000002/restaurant/bar-weigh, quầy "Kho nhà hàng (Demo)" (id quầy d885f7b0-e5c8-4fa9-a921-e42cf689c911). Main 1cedf83. Ngày 30/11/2026.
  - Tái hiện: bắt đầu cân; red wine nhập đúng (1 chưa mở + 1 mở 916 g, tạm tính 1150 ml); white wine để 0 chai (xóa số chai, để trống/0); bấm "Nộp kết quả".
  - Thực tế: không hiện thông báo đòi nhập nào; phiên nộp xong ("Đã nộp kết quả cân rượu."), tải lại hiện "Hôm nay đã nộp kết quả cân rượu."; chi tiết phiên (id 53ef32dd-b925-4d03-a239-4e87d7b76da3) lưu white Còn = 0 ml.
  - Mong đợi: hệ thống chặn nộp và báo "Còn mặt hàng rượu chưa được cân" (theo brief) hoặc tương đương; phiên mốc gốc phải lưu white = 1500 ml.
  - Hệ quả: mốc gốc quầy A bị sai white (0 thay vì 1500) — Pha 2 sẽ so sánh sai ở white wine trừ khi phiên này được hủy và cân lại. Chưa hủy (không thuộc bước được giao); chờ Duy quyết.

### Quan sát

- O-1: sau mỗi lần đăng nhập (task A, 6 tài khoản), trang chủ lúc đầu chỉ hiện "Đang tải dữ liệu…" rồi trắng — phải tải lại trang mới hiện nội dung. Ghi nhận, chưa kết luận lỗi.
- O-2: nhãn trường vỏ chai trên màn hình là "Khối lượng bì (g)" (gợi ý "VD: 450 (vỏ chai rượu)"), không phải "Vỏ chai (gram)" như brief ghi.
- O-3: thanh tab Nhà hàng của uat.owner chỉ hiện duy nhất tab "Cân rượu" (không thấy các tab khác như ở GM) — ghi nhận, chưa kết luận lỗi.
- O-4: danh sách mặt hàng chỉ hiện SAU khi bấm "Bắt đầu cân hôm nay" (trước đó chỉ có nút); nhãn "750ml/chai" (không khoảng trắng) thay vì "750 ml/chai" như brief ghi.
- O-5: thông báo chặn gram chung chung ("Dữ liệu không hợp lệ. Hãy kiểm tra lại các trường đã nhập."), không nêu ngưỡng 520 g / chai đầy 1262,5 g. Gram 400 g → tạm tính 0 ml + nút Nộp bị vô hiệu; gram 1500 g → tạm tính vẫn tính 990 ml rồi mới chặn khi nộp.

### Cần Duy quyết

Chưa có.

## 6. Dữ liệu giả lập đã tạo/đổi

- Vật tư NVL0031 (dalat red wine): nhập "Khối lượng bì (g)" = 520, "Tỷ trọng (g/ml)" = 0,99 — uat.storekeeper, 30/11/2026 ~18:17. (Ngoại lệ được Duy cho phép; không sửa trường khác.)
- Vật tư NVL0399 (dalat white wine 750ml): nhập "Khối lượng bì (g)" = 500, "Tỷ trọng (g/ml)" = 0,99 — uat.storekeeper, 30/11/2026 ~18:18.
- Phiên cân rượu mốc gốc quầy A "Kho nhà hàng (Demo)", ngày 30/11/2026 (id 53ef32dd-b925-4d03-a239-4e87d7b76da3): red Còn 1150 ml, white Còn **0 ml** (SW-01 — kỳ vọng 1500 ml); trạng thái "Đã nộp · Mốc gốc" — uat.bartender, 30/11/2026 ~18:20.
- Phiên cân rượu mốc gốc quầy B "Kho bếp (Demo)", ngày 30/11/2026 (id 4ef391cd-5e08-4c9b-a7c2-fdc2f962c62e): red Còn 1150 ml, white Còn 1500 ml; trạng thái "Đã hủy · Mốc gốc", lý do hủy "[GIẢ LẬP-Muse] cân rượu hủy thử" — uat.bartender nộp ~18:22, uat.gm hủy ~18:24.
- Phiên cân rượu mốc gốc quầy B "Kho bếp (Demo)", ngày 30/11/2026 (cân lại sau khi hủy; id không được ghi trong báo cáo buổi kiểm): red Còn 1150 ml, white Còn 1500 ml; trạng thái "Đã nộp · Mốc gốc" — uat.bartender, 30/11/2026 ~18:25.
