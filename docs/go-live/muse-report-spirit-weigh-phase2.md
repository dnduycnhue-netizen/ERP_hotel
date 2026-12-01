# Báo cáo kiểm chức năng Cân rượu quầy bar — Pha 2: So sánh, lệch, cân lại, cảnh báo (Q310 / M-08)

- **Main:** d25ce99 (kiểm bằng git fetch trước ca; "Merge fix/q317-meter-multiplier: Q317 hien he so nhan")
- **Site:** https://erp-hotelhoian.vercel.app — chỉ TEST47 (b0000000-0000-4000-8000-000000000002)
- **Thời gian:** 01/12/2026, 14:58–15:12 (giờ Asia/Ho_Chi_Minh), cùng một ngày nghiệp vụ. 7 task trình duyệt tuần tự, cloud Environment 1.
- **Tài khoản:** uat.* (hạn 13/12/2026). Mật khẩu/PIN do Duy cung cấp, không ghi vào file/log/ảnh.
- **Mốc gốc (30/11/2026):** quầy A "Kho nhà hàng (Demo)" phiên 0f1cbbf0-0f97-48ea-818d-51d7db570517 — red 1.150 ml, white 1.500 ml; quầy B "Kho bếp (Demo)" phiên 700c4240-03ea-463d-94da-b69801c4a71a — red 1.150 ml, white 1.500 ml.
- **Lý thuyết hôm nay:** ALA-03 "Bánh mì nhồi thịt bò nướng" 5 ml red/phần × 20 phần = 100 ml red; white = 0 ml. Không comp nào dùng rượu vang trong cửa sổ so sánh.

## 1. Bảng E1–E2, F1–F2, G1–G4, H1–H6, I1–I3

| Bước | Kết quả | Bằng chứng |
|---|---|---|
| E1 Danh sách phiên trước ca | Đạt | Đúng 4 phiên, tất cả 30/11/2026, chưa có phiên 01/12. Mỗi quầy 1 "Đã nộp · Mốc gốc" + 1 "Đã hủy · Mốc gốc" (quầy A: #1 nộp, #2 hủy; quầy B: #4 nộp, #3 hủy). Mốc đã nộp: red 1.150, white 1.500 cả 2 quầy. Người nộp cả 4 phiên: "UAT Bartender" |
| E2 Bán ALA-03 trước khi ghi + comp 01/12 | Đạt | Bán hàng 01/12–01/12: "Tổng số lượng 0", "Tổng doanh thu 0 đ", "Chưa có dòng bán nào trong kỳ."; ALA-03 = 0 phần. Comps: không comp nào ngày 01/12 (6 comp đều 30/11; thẻ Chờ duyệt 0 / Đã duyệt 3 / Từ chối 1 / 340.000 đ) |
| F1 Ghi bán ALA-03 ×20 | Đạt | Bartender ghi bán desktop, đơn giá mặc định 120.000 đ, ngày 01/12/2026. Toast: "Đã ghi bán. Cảnh báo: 13 nguyên liệu của món này chưa đủ tồn trong kho. Dòng bán vẫn được ghi; hãy kiểm tra phiếu lĩnh nhập tự sinh." Sau ghi: Tổng số lượng 20, Tổng doanh thu 2.400.000 đ, dòng bán Ngày 2026-12-01, Nguồn "Ghi tay", SL 20, Đơn giá 120.000 đ, Thành tiền 2.400.000 đ |
| F2 Lý thuyết kỳ vọng | Đạt | Red = 100 ml (5 ml × 20), white = 0 ml |
| G1 Quầy A: bắt đầu cân, ô "Chai chưa mở" trống | Đạt | Có nút "Bắt đầu cân hôm nay"; ô "Chai chưa mở" cả 2 mặt hàng TRỐNG (placeholder "Số chai (gõ 0 nếu không còn)"); lúc chưa nhập "Tạm tính còn: 0 ml". Xem O-2 |
| G2 Quầy A: nhập số | Đạt | Red 1 chai chưa mở + 817 g → "Tạm tính còn: 1050 ml"; white 2 chai → 1500 ml |
| G3 Quầy A: nộp thẳng, không "Cần cân lại" | Đạt | "Đã nộp kết quả cân rượu.", không có "Cần cân lại". Tải lại: "Hôm nay đã nộp kết quả cân rượu.", không cho cân lại (chỉ còn nút "Quay lại") |
| G4 GM xem phiên quầy A hôm nay | Đạt | Phiên c84f16f6-7b68-4214-8f7a-3064dd58736c, "Đã nộp" (không "Mốc gốc"), 0 dòng lệch. Red: Đầu kỳ 1.150, Nhập 0, Còn 1.050, Thực dùng 100, Lý thuyết 100, Lệch 0 ml, Lệch 0%, Cân lần đầu "—", "Trong ngưỡng" — tất cả ĐÚNG. White: tất cả ĐÚNG, trừ cột Lệch (%) hiện "—" (xem O-5) |
| H1 Quầy B: cân lần 1 lệch | Đạt | Red 1 chai chưa mở + 777,4 g → "Tạm tính còn" 1010 ml; white 2 chai → 1500 ml. Xem O-3 |
| H2 "Cần cân lại" — chỉ red, màn mù | Đạt | Banner nguyên văn: "Có mặt hàng cần cân lại (chỉ được cân lại một lần). Hãy cân lại các mặt hàng được đánh dấu rồi nộp lại." CHỈ red bị đánh "Cần cân lại"; white không. Màn KHÔNG hiện số lệch/chiều lệch (chỉ nhãn + "Tạm tính còn" là số bartender tự nhập). Ô "Chai chưa mở" của white BỊ KHÓA (disabled, giá trị 2) |
| H3 Thử sửa white 2→3 | Đạt | Gõ 3 vào ô white bị trình duyệt từ chối (disabled), giá trị giữ 2; không nộp thử, không cố ép |
| H4 Cân lại red 787,3 g → nộp xong | Đạt (một phần) | Red 787,3 g → "Tạm tính còn" 1020 ml; nộp lần 2 xong, tải lại: "Hôm nay đã nộp kết quả cân rượu.", không cho cân lần ba (form khóa, chỉ nút "Đã nộp" mờ). "Không chắc": toast "Đã nộp kết quả cân rượu." lần 2 không quan sát được (có thể hiện rồi biến mất trong ~5 giây chờ) |
| H5 GM xem phiên quầy B hôm nay + bộ lọc | Đạt | Phiên 7901ee6c-5779-4bee-9383-1fa86a88e389, "Đã nộp", "Lệch ngoài ngưỡng: 1 dòng", "Cần cân lại: 1 dòng", "Số lần cân lại: 1". Red: Đầu kỳ 1.150, Còn 1.020, Thực dùng 130, Lý thuyết 100, Lệch 30 ml, Lệch 30%, Cân lần đầu 1.010, "Vượt ngưỡng", Nhập 0 — giá trị ĐÚNG (xem O-5 về dấu +). White: tất cả ĐÚNG, Lệch (%) "—". Danh sách: "Đã nộp", "1 dòng lệch". Bộ lọc "Chỉ phiên có lệch" (?only=over) chỉ hiện phiên quầy B hôm nay; quầy A hôm nay và các phiên mốc 30/11 không hiện |
| H6 Cảnh báo SPIRIT_VARIANCE | Đạt | ĐÚNG 1 cảnh báo mới, đầu danh sách: 15:06 01-12, mã SPIRIT_VARIANCE, mức Vàng, tiêu đề "Rượu quầy bar lệch ngoài ngưỡng", "Chưa gửi", nút "Đánh dấu đã xử lý" KHÔNG bấm. Chuông 10 → 11. Không có cảnh báo cho quầy A (danh sách chỉ có 1 SPIRIT_VARIANCE; còn lại là MINIBAR_CHECK_REQUESTED Xanh và PERMISSION_CRITICAL_CHANGED Đỏ) |
| I1 cost_controller + internal_audit xem được + nút "Hủy phiên" | Đạt | Cả hai xem được danh sách (6 dòng) + chi tiết phiên quầy B; nút "Hủy phiên" CÓ HIỆN (KHÔNG bấm). Xem O-8 về lần đọc sai tên món ở task I (đã kiểm chứng lại) |
| I2 Bartender bị chặn xem kết quả | Đạt | Danh sách + URL chi tiết đều bị chặn, nguyên văn: "Không thể tải dữ liệu" / "Bạn chưa được cấp quyền spirit.weigh.review để thực hiện thao tác này." |
| I3 GM bị chặn màn bar-weigh | Đạt | Nguyên văn: "Không thể tải dữ liệu" / "Bạn chưa được cấp quyền spirit.weigh.perform để thực hiện thao tác này." |

## 2. Bảng số liệu — đối chiếu kỳ vọng

### Phiên quầy A hôm nay 01/12/2026 (id c84f16f6-7b68-4214-8f7a-3064dd58736c, "Đã nộp", 0 dòng lệch)

| Mặt hàng | Đầu kỳ | Nhập | Còn | Thực dùng | Lý thuyết | Lệch ml | Lệch % | Cân lần đầu | Trạng thái |
|---|---|---|---|---|---|---|---|---|---|
| dalat red wine (NVL0031) — kỳ vọng 1.150 / 0 / 1.050 / 100 / 100 / 0 / 0% / — / Trong ngưỡng | 1.150 | 0 | 1.050 | 100 | 100 | 0 ml | 0% | — | Trong ngưỡng — tất cả ĐÚNG |
| dalat white wine 750ml (NVL0399) — kỳ vọng 1.500 / 0 / 1.500 / 0 / 0 / 0 / — / Trong ngưỡng | 1.500 | 0 | 1.500 | 0 | 0 | 0 ml | — (xem O-5) | — | Trong ngưỡng — còn lại ĐÚNG |

### Phiên quầy B hôm nay 01/12/2026 (id 7901ee6c-5779-4bee-9383-1fa86a88e389, "Đã nộp", 1 dòng lệch)

| Mặt hàng | Đầu kỳ | Nhập | Còn | Thực dùng | Lý thuyết | Lệch ml | Lệch % | Cân lần đầu | Trạng thái |
|---|---|---|---|---|---|---|---|---|---|
| dalat red wine (NVL0031) — kỳ vọng 1.150 / 0 / 1.020 / 130 / 100 / +30 / +30% / 1.010 / Vượt ngưỡng | 1.150 | 0 | 1.020 | 130 | 100 | 30 (không dấu +) | 30% (không dấu +) | 1.010 | Vượt ngưỡng — giá trị ĐÚNG, chỉ khác dấu + (xem O-5) |
| dalat white wine 750ml (NVL0399) — kỳ vọng 1.500 / 0 / 1.500 / 0 / 0 / 0 / — / Trong ngưỡng | 1.500 | 0 | 1.500 | 0 | 0 | 0 | — (xem O-5) | — | Trong ngưỡng — còn lại ĐÚNG |

## 3. Nguyên văn mọi thông báo

- "Đã ghi bán. Cảnh báo: 13 nguyên liệu của món này chưa đủ tồn trong kho. Dòng bán vẫn được ghi; hãy kiểm tra phiếu lĩnh nhập tự sinh." (F1)
- "Đã nộp kết quả cân rượu." (G3 quầy A; H4 quầy B lần 2 — "Không chắc", xem H4)
- "Hôm nay đã nộp kết quả cân rượu." (sau tải lại, G3 + H4)
- "Có mặt hàng cần cân lại (chỉ được cân lại một lần). Hãy cân lại các mặt hàng được đánh dấu rồi nộp lại." (H2)
- "Rượu quầy bar lệch ngoài ngưỡng" (tiêu đề cảnh báo SPIRIT_VARIANCE, H6; mức Vàng, 15:06 01-12)
- "Bạn chưa được cấp quyền spirit.weigh.review để thực hiện thao tác này." (I2)
- "Bạn chưa được cấp quyền spirit.weigh.perform để thực hiện thao tác này." (I3)
- "Chưa có dòng bán nào trong kỳ." (E2)
- **Xác nhận màn bartender KHÔNG lộ số lệch/chiều lệch ở H2: CÓ — màn chỉ hiện nhãn "Cần cân lại" ở thẻ red và "Tạm tính còn" (số bartender tự nhập: red 1010 ml, white 1500 ml); không có số lệch, %, hay chiều tăng/giảm nào. Ô white bị khóa.**

## 4. Lỗi mới

### Chuyển Claude Code

Chưa có — không phát hiện lỗi chức năng nào. Mọi kỳ vọng của brief đều đúng (trừ các điểm ghi nhận dưới đây, không đủ kết luận là lỗi).

### Cần Duy quyết / Ghi nhận

- **O-1 (quan sát):** phiên mốc sai đã hủy của quầy A (30/11) hiện "Có 2 dòng lệch" (red "Lệch −50 ml", white "Lệch −100 ml") trong khi 2 phiên mốc đã nộp hiện "Không có dòng lệch". Phiên đã hủy, ngoài phạm vi Pha 2 — ghi nhận, không kết luận.
- **O-2 (quan sát):** G1 — bấm "Bắt đầu cân hôm nay" 2 lần mà danh sách mặt hàng không hiện (nút chuyển trạng thái chờ rồi trở lại); sau 5 giây không đổi → phải tải lại trang 1 lần mới hiện. Chỉ gặp 1 lần trong ca.
- **O-3 (quan sát):** H1 — màn bar-weigh mở thẳng vào form cân, quầy "Kho bếp (Demo)" đã chọn sẵn, KHÔNG thấy nút "Bắt đầu cân hôm nay" (khác G1). Luồng cân vẫn chạy bình thường.
- **O-4:** H4 — toast "Đã nộp kết quả cân rượu." lần 2 không quan sát được ("Không chắc"); trạng thái đã nộp đã xác nhận bằng tải lại trang.
- **O-5 (quan sát):** cột Lệch hiện "30"/"30%" KHÔNG có dấu + (prompt kỳ vọng "+30 ml"/"+30%"; giá trị đúng). Cột Lệch (%) của white hiện "—" ở cả 2 phiên (lý thuyết = 0 nên % không chia được — hợp lý, ghi nhận chứ không kết luận lỗi).
- **O-6 (quan sát):** trang cảnh báo chỉ hiện tiêu đề, không có cột/nội dung chi tiết; bấm vào tiêu đề không mở thêm gì. "Lịch sử gửi" ghi "Chưa có tin nào được gửi."
- **O-7 (quan sát):** bộ lọc "Chỉ phiên có lệch" cần đọc lại màn 1 lần mới áp dụng (lần đọc ngay sau khi bấm danh sách chưa đổi; lần sau URL thành ?only=over và chỉ còn 1 dòng).
- **O-8 (ghi nhận về phương pháp, KHÔNG phải lỗi sản phẩm):** task Phần I đọc sai tên 2 món trong chi tiết phiên quầy B ("Chivas Regal 12 750ml", "Johnnie Walker Black Label 1L"). Kiểm chứng lại (đọc 2 lần, đối chiếu từng ký tự): tên thật là "dalat red wine" (NVL0031) và "dalat white wine 750ml" (NVL0399), số liệu khớp hết H5. Lần đọc sai đã loại khỏi kết quả.
- **O-9:** F1 — cảnh báo "13 nguyên liệu chưa đủ tồn" khi ghi bán là hành vi đã biết (dòng bán vẫn ghi, kèm phiếu lĩnh nhập tự sinh); không ảnh hưởng lý thuyết.

## 5. Dữ liệu giả lập đã tạo

- 1 dòng bán: ALA-03 "Bánh mì nhồi thịt bò nướng" ×20, đơn giá 120.000 đ, thành tiền 2.400.000 đ, ngày 01/12/2026, nguồn "Ghi tay", người ghi UAT Bartender (15:01).
- 2 phiên cân ngày 01/12/2026: quầy A id c84f16f6-7b68-4214-8f7a-3064dd58736c ("Đã nộp", 0 dòng lệch); quầy B id 7901ee6c-5779-4bee-9383-1fa86a88e389 ("Đã nộp", 1 dòng lệch, "Số lần cân lại: 1").
- 1 cảnh báo SPIRIT_VARIANCE mới: 15:06 01-12, mức Vàng, tiêu đề "Rượu quầy bar lệch ngoài ngưỡng", "Chưa gửi", chưa xử lý (không bấm "Đánh dấu đã xử lý").
- Không hủy phiên nào. Không tạo/sửa/xóa dữ liệu nào khác. Không mở khách sạn nào ngoài TEST47.
