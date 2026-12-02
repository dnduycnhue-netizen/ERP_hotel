# Báo cáo kiểm chức năng Đồ vải giặt (Q322)

- **Main:** 8d8aeb0 (kiểm bằng git fetch trước ca; "Merge feat/q322-linen-laundry: Q322 do vai giat la" ← 4959efe Q322: sinh lai database.types sau khi ap migration 610 ← a32f1f5 Q322: do vai / giat la - gui giat, nhan lai dem mu, SoD, canh bao thieu)
- **Site:** https://erp-hotelhoian.vercel.app — chỉ TEST47 (b0000000-0000-4000-8000-000000000002)
- **Thời gian:** 02/12/2026, 09:19–09:57 (giờ Asia/Ho_Chi_Minh). 9 task trình duyệt tuần tự, cloud Environment 1.
- **Tài khoản:** uat.* (hạn 13/12/2026). Mật khẩu/PIN do Duy cung cấp, không ghi vào file/log/ảnh.
- **Không đổi trạng thái phòng, không đóng kỳ/khóa ngày, không đụng dữ liệu SONHOIAN.**
- **Lưu ý đã biết từ đầu ca và áp dụng xuyên suốt:** nút "Hủy phiếu" chỉ có ở cột Thao tác trên trang DANH SÁCH, trang chi tiết không có nút Hủy (đã thấy ở Phần C); hk_supervisor và hk_attendant đều có cả quyền gửi lẫn nhận nên cả hai đều thấy cột "Tổng đã gửi" ở danh sách — ghi nhận nguyên trạng, không coi là lỗi.

## 1. Bảng A1–A4, B1–B4, C1–C4, D1–D5, E1–E3, F1–F4, G1–G5, H

| Bước | Kết quả | Bằng chứng |
|---|---|---|
| A1 hk_supervisor, hk_attendant, gm, owner, cost_controller, internal_audit: sidebar + trang + form | Đạt | Tiêu đề "Đồ vải giặt", mô tả: "Gửi đồ vải đi giặt, nhận lại bằng cách đếm mù (không thấy số đã gửi), hệ thống tự so sánh thiếu và hỏng." (xem O-4 về 1 lần đọc khác). Sidebar nhóm "BUỒNG PHÒNG & LỄ TÂN" CÓ "Đồ vải giặt" ở cả 6 tài khoản; mở được trang. Form "Gửi đồ vải đi giặt" CHỈ có ở hk_supervisor + hk_attendant (trường "Nơi giặt", "Ghi chú (không bắt buộc)", nút "Gửi giặt" [disabled], dòng "Chưa có mặt hàng thuộc nhóm đồ vải. Hãy tạo mặt hàng đồ vải ở danh mục trước."). gm/owner/cost_controller/internal_audit KHÔNG có form; gm thấy bộ lọc "Tất cả" / "Đã gửi, chờ nhận" / "Đã nhận lại" / "Đã hủy". Danh sách rỗng: "Chưa có phiếu gửi giặt nào." Mục "Hao hụt 30 ngày gần nhất (phiếu đã nhận)": "Chưa có phiếu đã nhận trong 30 ngày." |
| A2 storekeeper, purchaser, receiver, bartender: không mục, gõ URL → 404 | Đạt | Cả 4 đều KHÔNG có mục "Đồ vải giặt" trong sidebar; gõ thẳng URL → nguyên văn: "Không tìm thấy trang" / "Đường dẫn không tồn tại hoặc khách sạn này không nằm trong phạm vi truy cập của bạn." / "Về trang chủ" |
| A2 front_desk, engineer: gõ URL → lỗi quyền thay vì 404 | Không đạt | Cả 2 đều KHÔNG có mục "Đồ vải giặt" trong sidebar (nhưng nhóm "BUỒNG PHÒNG & LỄ TÂN" có hiện: front_desk thấy "Minibar — Lễ tân", "Số liệu PMS ngày", "Trạng thái phòng"; engineer thấy "Trạng thái phòng"). Gõ thẳng URL KHÔNG ra 404 mà ra trang lỗi quyền, nguyên văn: "Không thể tải dữ liệu" / "Bạn chưa được cấp quyền linen.receive để thực hiện thao tác này." (đọc lại 2 lần, nội dung ổn định). Xem LND-01 |
| B1 Tạo mặt hàng 1 (gm → chief_accountant) | Đạt | GM KHÔNG tạo được: trang Danh mục vật tư (https://erp-hotelhoian.vercel.app/b0000000-0000-4000-8000-000000000002/master/items, "Tất cả (672)") không có nút "+ Thêm vật tư", không có nút "Sửa"/"Xóa", không có thông báo lỗi — nút tạo đơn giản không xuất hiện (đã cuộn xuống cuối kiểm lại). chief_accountant TẠO ĐƯỢC (thấy ngay nút "+ Thêm vật tư" + nút "Sửa"/"Xóa" mỗi dòng). Form "Thêm vật tư": trường bắt buộc "Mã vật tư*", "Nhóm hàng*", "Tên vật tư*", "ĐVT lưu kho*"; KHÔNG hỏi giá/kho. Đã điền: Mã "VAI-KHANTAM" (tự đặt vì form bắt buộc mã, brief không cho mã), Nhóm "VAI - Đồ vải khách sạn", Tên "[GIẢ LẬP-Muse] Khăn tắm", ĐVT "cai (Cái)". Không quan sát được toast (nút hiện "Đang tải dữ liệu…" rồi form tự đóng); bằng chứng lưu: tổng 672→673, tìm "VAI-KHANTAM" ra đúng 1 dòng: "VAI-KHANTAM \| [GIẢ LẬP-Muse] Khăn tắm \| Đồ vải khách sạn \| cai \| — \| HĐ, Chợ \| Đang dùng" |
| B2 Tạo mặt hàng 2 | Đạt | Cùng chief_accountant: Mã "VAI-GAGIUONG", Nhóm "VAI - Đồ vải khách sạn", Tên "[GIẢ LẬP-Muse] Ga giường", ĐVT "cai (Cái)". Tìm "VAI-GAGIUONG" ra đúng 1 dòng tương tự. Không cần thử purchaser |
| B3 Nhánh "Cần Duy tạo mặt hàng" | Không áp dụng | Đã tạo được cả 2 mặt hàng, không dừng |
| B4 Ô "Đồ vải" chỉ liệt kê 2 mặt hàng thử | Đạt | hk_supervisor mở form gửi giặt, bấm ô "Đồ vải": danh sách NGUYÊN VĂN đúng 3 mục theo thứ tự: "Chọn đồ vải", "[GIẢ LẬP-Muse] Ga giường (cai)", "[GIẢ LẬP-Muse] Khăn tắm (cai)". Chỉ 2 mặt hàng thử, KHÔNG có gạo/rau/đồ ăn |
| C1 Form rỗng và đầu vào không hợp lệ | Đạt | (a) Form trống → nút "Gửi giặt" TẮT. (b) Nơi giặt 1 ký tự "A" → TẮT (cả khi đã có 2 dòng hợp lệ Khăn 10, Ga 5); đổi thành "AB" (2 ký tự) → BẬT ngay. Nơi giặt yêu cầu tối thiểu 2 ký tự. (c) Số lượng: "0" → TẮT; "-5" → TẮT; "abc" → ô chấp nhận gõ chữ, nút TẮT. Không có thông báo lỗi nào hiển thị trong các trường hợp này. (d) Mặt hàng đã chọn ở dòng 1 bị VÔ HIỆU (xám) trong dropdown dòng 2 — không chọn trùng được. Sau C1 đã xóa tay nội dung các ô, form về trống, nút TẮT. Lưu ý: nút "Xóa dòng" của dòng duy nhất còn lại bị tắt — không xóa được dòng cuối bằng nút này |
| C2 Gửi LÔ A | Đạt | Nơi giặt "[GIẢ LẬP-Muse] Giặt Hội An", Ghi chú "Lô A", Khăn tắm 100, Ga giường 50. Toast: "Đã tạo phiếu gửi giặt." Dòng mới: mã "LND-TEST47-LE-2612-0001", "Lúc gửi 09:31:47 2/12/2026", trạng thái "Đã gửi, chờ nhận", "Tổng đã gửi 150", "Thiếu —", "Hỏng —", thao tác "Nhận lại" + "Hủy phiếu". Form tự reset về trống. Ghi chú "Lô A" không hiển thị trong bảng danh sách (không có cột ghi chú), chỉ thấy trong trang chi tiết |
| C3 Thử số "12,5" dấu phẩy | Đạt | Phiếu thử riêng: Nơi giặt "[GIẢ LẬP-Muse] Giặt Hội An", Ghi chú "Thử 12,5", Khăn tắm "12,5". Ô chấp nhận nhập "12,5", nút BẬT, gửi được, toast "Đã tạo phiếu gửi giặt." Mã "LND-TEST47-LE-2612-0002", "Lúc gửi 09:32:08 2/12/2026", "Tổng đã gửi 12,5" — lưu đúng 12,5, KHÔNG thành 125. Phiếu này đã hủy ở F1b |
| C4 Chi tiết lô A (hk_supervisor) | Đạt | Tiêu đề "LND-TEST47-LE-2612-0001", trạng thái "Đã gửi, chờ nhận", khung ghi chú "Lô A"; "Nơi giặt [GIẢ LẬP-Muse] Giặt Hội An", "Người gửi UAT Giám sát buồng", "Lúc gửi 09:31:47 2/12/2026", "Người nhận lại —", "Lúc nhận lại —". CÓ form "Nhận lại đồ vải (đếm mù)" với dòng: "Đếm số đạt và số hỏng của từng loại. Số đã gửi được ẩn; hệ thống tự tính phần thiếu." KHÔNG có bảng "Đã gửi" với 100/50. Form liệt kê 2 dòng (Ga giường trước, Khăn tắm sau), mỗi dòng ô "Đạt" (trống) + "Hỏng" (mặc định "0"). Chỉ có nút "Xác nhận nhận lại" (TẮT vì Đạt trống) + link "← Về danh sách". KHÔNG có nút "Hủy phiếu" trên trang chi tiết. Đã KHÔNG bấm xác nhận trong phần này |
| D1 SoD: người gửi tự nhận lô A | Đạt | hk_supervisor điền Ga 50/0, Khăn 100/0, bấm "Xác nhận nhận lại" → BỊ CHẶN, lỗi nguyên văn trong khung đỏ: "Bạn là người đã gửi phiếu giặt này nên không được tự nhận lại (tách biệt nhiệm vụ)." Phiếu vẫn "Đã gửi, chờ nhận"; form vẫn mở, giữ nguyên số đã nhập |
| D2 Đếm mù (hk_attendant) | Đạt | Danh sách hk_attendant CÓ cột "Tổng đã gửi" (lô A hiển thị 150) — đúng như brief dặn ghi nhận, không phải lỗi. Chi tiết lô A: form "Nhận lại đồ vải (đếm mù)", mỗi đồ vải chỉ có ô "Đạt" (trống) + "Hỏng" (mặc định 0); KHÔNG có bảng "Đã gửi"; trên toàn trang không xuất hiện con số đã gửi nào (không thấy 100 hay 50) |
| D3 Đạt trống / đếm vượt số gửi | Đạt | (a) Cả hai ô Đạt trống → nút "Xác nhận nhận lại" TẮT; chỉ nhập Khăn 999 thì nút vẫn tắt, phải nhập thêm Ga đạt 10 mới bật. (b) Khăn 999/hỏng 0 → lỗi nguyên văn: "Số đếm (đạt + hỏng) của một mặt hàng lớn hơn số đã gửi. Vui lòng đếm lại." Lỗi KHÔNG tiết lộ số gửi cụ thể. Phiếu KHÔNG đổi trạng thái, vẫn "Đã gửi, chờ nhận"; form vẫn mở, giữ nguyên số |
| D4 Nhận đúng lô A | Đạt | Khăn đạt 95, hỏng 2; Ga đạt 50, hỏng 0 → "Đã nhận lại · Tỷ lệ thiếu: 2%", "Người nhận lại: UAT Nhân viên buồng", "Lúc nhận lại: 09:35:43 2/12/2026". Bảng chi tiết: Ga Đã gửi 50 / Đạt 50 / Hỏng 0 / Thiếu 0; Khăn Đã gửi 100 / Đạt 95 / Hỏng 2 / Thiếu 3. KHÔNG có cảnh báo LINEN_LOSS mới (kiểm cả hk_attendant lẫn gm: gm /alerts 12 dòng, mới nhất 17:29 1/12, không có dòng nào ngày 2/12). Toast khi nhận: KHÔNG quan sát thấy (trang chuyển thẳng sang trạng thái mới) — "Không chắc" có toast hay không |
| D5 Sau khi nhận: bảng + nhận lại lần nữa | Đạt | Chi tiết lô A hiển thị đúng: Ga 50/50/0/0; Khăn 100/95/2/3; trạng thái "Đã nhận lại · Tỷ lệ thiếu: 2%". Nhận lại lần nữa KHÔNG được — form + nút đã biến mất khỏi chi tiết; ô Thao tác lô A trống ở danh sách (trong khi phiếu 12,5 vẫn còn nút "Nhận lại"). Mục "Hao hụt 30 ngày gần nhất" hiện thêm: Khăn 100/95/2/3, tỷ lệ 3% (theo từng mặt hàng); Ga 50/50/0/0, 0% — tỷ lệ theo mặt hàng khác tỷ lệ 2% theo phiếu (xem O-11) |
| E1 Lô B: thiếu 15% → cảnh báo ĐỎ | Đạt | Lô B = "LND-TEST47-LE-2612-0003", gửi 09:39:52, Khăn 100, Ghi chú "Lô B". Nhận 09:41:14: đạt 80, hỏng 5 → "Đã nhận lại · Tỷ lệ thiếu: 15%", bảng Đã gửi 100 / Đạt 80 / Hỏng 5 / Thiếu 15. Cảnh báo LINEN_LOSS mới: thời gian "09:41 02-12", mã "LINEN_LOSS", mức "Đỏ", tiêu đề "Đồ vải giặt về thiếu 15.00%: LND-TEST47-LE-2612-0003", Đã gửi "Chưa gửi". Chuông gm: 12 (D4, 09:36) → 13 sau E1. Dashboard gm hiện "Cảnh báo đỏ chưa xử lý 9" + "Cảnh báo đỏ trong 24 giờ: Đồ vải giặt về thiếu 15.00%: LND-TEST47-LE-2612-0003 09:41 2/12/26" |
| E2 Lô C: thiếu 5% → cảnh báo VÀNG | Đạt | Lô C = "LND-TEST47-LE-2612-0004", gửi 09:42:58, Ga 100, Ghi chú "Lô C". Nhận 09:43:43: đạt 95, hỏng 0 → "Đã nhận lại · Tỷ lệ thiếu: 5%", bảng 100 / 95 / 0 / 5. Cảnh báo LINEN_LOSS mới: "09:43 02-12", mã "LINEN_LOSS", mức "Vàng", tiêu đề "Đồ vải giặt về thiếu 5.00%: LND-TEST47-LE-2612-0004", "Chưa gửi". Chuông gm 13 → 14 |
| E3 Lô D: chỉ hỏng, thiếu 0 → KHÔNG cảnh báo | Đạt | Lô D = "LND-TEST47-LE-2612-0005", gửi 09:45:02, Ga 100, Ghi chú "Lô D". Nhận 09:45:57: đạt 90, hỏng 10 → "Đã nhận lại · Tỷ lệ thiếu: 0%", bảng 100 / 90 / 10 / 0. /alerts: KHÔNG có cảnh báo mới cho lô D (dòng đầu vẫn lô C, tiếp theo lô B; không dòng nào nhắc "0005" hay "thiếu 0%"). Tổng LINEN_LOSS = 2. Chuông gm giữ 14 |
| F1 Người báo hủy lô E | Đạt | Lô E = "LND-TEST47-LE-2612-0006", gửi 09:48:14, Khăn 10, Ghi chú "Lô E". Form hủy mở trong cột Thao tác: ô "Lý do hủy (ít nhất 5 ký tự)", nút "Xác nhận hủy" + "Bỏ qua". "ab" → "Xác nhận hủy" TẮT; "[GIẢ LẬP-Muse] Gửi nhầm" → "Đã hủy", toast "Đã hủy phiếu gửi giặt.", cột Thao tác trống. Chi tiết hiện "Lý do hủy: [GIẢ LẬP-Muse] Gửi nhầm" |
| F1b Hủy phiếu thử 12,5 | Đạt | hk_supervisor hủy LND-TEST47-LE-2612-0002, lý do "[GIẢ LẬP-Muse] Hủy phiếu thử 12,5 sau khi kiểm" → "Đã hủy", toast "Đã hủy phiếu gửi giặt." |
| F2 GM hủy lô F (có Hủy, không Nhận lại) | Đạt | Lô F = "LND-TEST47-LE-2612-0007", gửi 09:49:26, Ga 10, Ghi chú "Lô F". Góc nhìn GM trên dòng lô F (đang "Đã gửi, chờ nhận"): CÓ nút "Hủy phiếu", KHÔNG có nút "Nhận lại". GM hủy, lý do "[GIẢ LẬP-Muse] GM hủy thử" → "Đã hủy", toast "Đã hủy phiếu gửi giặt." |
| F3 hk_attendant không hủy được phiếu của người khác | Đạt | hk_attendant xem lô F (của hk_supervisor, đang chờ nhận) trước khi GM hủy: KHÔNG có nút "Hủy phiếu", chỉ có nút "Nhận lại". Phiếu đã nhận (0001, 0003, 0004, 0005) và đã hủy (0002, 0006): cột Thao tác trống, không nút |
| F4 Bộ lọc | Đạt | (GM, 09:50) "Tất cả": 7 dòng (0007, 0006, 0005, 0004, 0003, 0002, 0001); "Đã gửi, chờ nhận": 0 dòng ("Chưa có phiếu gửi giặt nào."); "Đã nhận lại": 4 dòng (0005, 0004, 0003, 0001); "Đã hủy": 3 dòng (0007, 0006, 0002) |
| G1 Báo cáo hao hụt (owner) | Đạt | Mục "Hao hụt 30 ngày gần nhất (phiếu đã nhận)", cột: ĐỒ VẢI / ĐÃ GỬI / ĐẠT / HỎNG / THIẾU / TỶ LỆ THIẾU. Khăn tắm: 200 / 175 / 7 / 18 / 9% — ĐÚNG cả 5 ô. Ga giường: 250 / 235 / 10 / 5 / 2% — ĐÚNG cả 5 ô. Tỷ lệ hiển thị dạng số nguyên kèm "%" ("9%", "2%"), không có phần thập phân |
| G2 Owner: không form, không nút | Đạt | KHÔNG có form "Gửi đồ vải đi giặt"; cột "THAO TÁC" trống ở cả 7 phiếu lúc đó |
| G3 hk_attendant thấy cùng báo cáo | Đạt | Cùng số liệu như owner: Khăn 200/175/7/18/9%, Ga 250/235/10/5/2%. Tài khoản này CÓ form gửi (khác owner) |
| G4 cost_controller, internal_audit thấy báo cáo | Đạt | Cả hai đều thấy cùng báo cáo hao hụt, cùng số liệu; KHÔNG có form gửi, KHÔNG có nút nào trong cột Thao tác |
| G5 Chi tiết phiếu "Đã gửi" ở góc nhìn chỉ xem (lô H) | Đạt | Lô H = "LND-TEST47-LE-2612-0008", gửi 09:53:45, Ga 10, Ghi chú "Lô H". Chi tiết ở góc nhìn owner: CÓ hiện số đã gửi — bảng "ĐỒ VẢI / ĐÃ GỬI / ĐẠT / HỎNG / THIẾU", dòng Ga giường ĐÃ GỬI 10, ĐẠT —, HỎNG —, THIẾU —. Tiêu đề "LND-TEST47-LE-2612-0008", trạng thái "Đã gửi, chờ nhận", "Lô H"; "Nơi giặt: [GIẢ LẬP-Muse] Giặt Hội An", "Người gửi: UAT Giám sát buồng", "Lúc gửi: 09:53:45 2/12/2026", "Người nhận lại: —", "Lúc nhận lại: —". KHÔNG có nút thao tác nào trên chi tiết (chỉ link "← Về danh sách"). Đã hủy lô H ("[GIẢ LẬP-Muse] Hủy lô H sau khi kiểm") → "Đã hủy" (phải tải lại trang mới thấy trạng thái đổi — xem O-5). Báo cáo hao hụt không đổi sau khi hủy (phiếu hủy không tính) |

## 2. Nguyên văn mọi thông báo

- "Đã tạo phiếu gửi giặt." (C2, C3, E1–E3, F1, F2, G5 — mỗi lần gửi phiếu)
- "Đã hủy phiếu gửi giặt." (F1, F1b, F2, G5 — mỗi lần hủy phiếu; khác với toast chung "Đã cập nhật phiếu." của các thao tác khác)
- "Bạn là người đã gửi phiếu giặt này nên không được tự nhận lại (tách biệt nhiệm vụ)." (D1 — SoD chặn người gửi tự nhận, khung đỏ)
- "Số đếm (đạt + hỏng) của một mặt hàng lớn hơn số đã gửi. Vui lòng đếm lại." (D3 — đếm vượt, không tiết lộ số gửi)
- "Chưa có phiếu gửi giặt nào." (A1 danh sách rỗng; bộ lọc "Đã gửi, chờ nhận" 0 dòng ở F4)
- "Chưa có phiếu đã nhận trong 30 ngày." (A1 mục hao hụt khi chưa có phiếu đã nhận)
- "Chưa có mặt hàng thuộc nhóm đồ vải. Hãy tạo mặt hàng đồ vải ở danh mục trước." (A1 form gửi khi chưa có mặt hàng VAI)
- "Đếm số đạt và số hỏng của từng loại. Số đã gửi được ẩn; hệ thống tự tính phần thiếu." (C4/D2 — dòng mô tả form nhận đếm mù)
- "Không tìm thấy trang" / "Đường dẫn không tồn tại hoặc khách sạn này không nằm trong phạm vi truy cập của bạn." (A2 — 4 tài khoản không có quyền)
- "Không thể tải dữ liệu" / "Bạn chưa được cấp quyền linen.receive để thực hiện thao tác này." (A2 — front_desk, engineer; xem LND-01)
- "Đồ vải giặt về thiếu 15.00%: LND-TEST47-LE-2612-0003" (E1 — cảnh báo LINEN_LOSS Đỏ)
- "Đồ vải giặt về thiếu 5.00%: LND-TEST47-LE-2612-0004" (E2 — cảnh báo LINEN_LOSS Vàng)
- Nhãn form: "Lý do hủy (ít nhất 5 ký tự)" (Hủy phiếu); "Ghi chú (không bắt buộc)" (Gửi giặt); "Đang xử lý…" (khi gửi/nhận)

## 3. Bảng phiếu đã tạo

| Mã LND | Ghi chú | Gửi | Nhận lại | Trạng thái cuối | Người gửi | Người nhận lại | Giờ |
|---|---|---|---|---|---|---|---|
| LND-TEST47-LE-2612-0001 (lô A) | Lô A | Khăn 100, Ga 50 | Khăn 95/2/3, Ga 50/0/0 | Đã nhận lại · Tỷ lệ thiếu: 2% | hk_supervisor | hk_attendant | Gửi 09:31:47; nhận 09:35:43 |
| LND-TEST47-LE-2612-0002 (thử 12,5) | Thử 12,5 | Khăn 12,5 | — | Đã hủy | hk_supervisor | — | Gửi 09:32:08; hủy 09:48–09:49 |
| LND-TEST47-LE-2612-0003 (lô B) | Lô B | Khăn 100 | Khăn 80/5/15 | Đã nhận lại · Tỷ lệ thiếu: 15% | hk_supervisor | hk_attendant | Gửi 09:39:52; nhận 09:41:14 |
| LND-TEST47-LE-2612-0004 (lô C) | Lô C | Ga 100 | Ga 95/0/5 | Đã nhận lại · Tỷ lệ thiếu: 5% | hk_supervisor | hk_attendant | Gửi 09:42:58; nhận 09:43:43 |
| LND-TEST47-LE-2612-0005 (lô D) | Lô D | Ga 100 | Ga 90/10/0 | Đã nhận lại · Tỷ lệ thiếu: 0% | hk_supervisor | hk_attendant | Gửi 09:45:02; nhận 09:45:57 |
| LND-TEST47-LE-2612-0006 (lô E) | Lô E | Khăn 10 | — | Đã hủy | hk_supervisor | — | Gửi 09:48:14; hủy 09:48 |
| LND-TEST47-LE-2612-0007 (lô F) | Lô F | Ga 10 | — | Đã hủy | hk_supervisor | — | Gửi 09:49:26; hủy 09:50 (gm) |
| LND-TEST47-LE-2612-0008 (lô H) | Lô H | Ga 10 | — | Đã hủy | hk_supervisor | — | Gửi 09:53:45; hủy 09:54 |

## 4. Bảng nút theo vai trò × trạng thái phiếu

Nút ghi ở đây là nút thấy trên trang DANH SÁCH (cột "Thao tác") và form nhận trên trang CHI TIẾT. Trang chi tiết KHÔNG có nút "Hủy phiếu" (chỉ có form nhận + link "← Về danh sách").

| Vai trò | Đã gửi, chờ nhận | Đã nhận lại | Đã hủy |
|---|---|---|---|
| hk_supervisor — phiếu của mình | "Nhận lại" (mở chi tiết → form nhận; bấm xác nhận bị SoD chặn) + "Hủy phiếu" (C2, D1, F1) | Không nút (D5, F3) | Không nút (F1, F4) |
| hk_supervisor — phiếu người khác | Không kiểm (không có phiếu của người khác trong ca) | Không kiểm | Không kiểm |
| hk_attendant — phiếu của mình | Không kiểm (hk_attendant không gửi phiếu nào trong ca) | Không kiểm | Không kiểm |
| hk_attendant — phiếu người khác | "Nhận lại" (D2–D5, E1–E3); KHÔNG có "Hủy phiếu" (F3) | Không nút (F3) | Không nút (F3) |
| gm — phiếu người khác | "Hủy phiếu"; KHÔNG có "Nhận lại" (F2) | Không nút (G2) | Không nút (G2) |
| owner / cost_controller / internal_audit (chỉ xem) | Không nút (G2, G4); chi tiết phiếu đang chờ nhận HIỆN số đã gửi (G5) | Không nút (G2, G4) | Không nút (G2, G4) |

## 5. Cảnh báo thiếu

| Phiếu | Thiếu | Mức | Tiêu đề nguyên văn | Giờ | Đã gửi | Chuông gm |
|---|---|---|---|---|---|---|
| LND-TEST47-LE-2612-0003 (lô B) | 15% | Đỏ | "Đồ vải giặt về thiếu 15.00%: LND-TEST47-LE-2612-0003" | 09:41 02-12 | Chưa gửi | 12 → 13 |
| LND-TEST47-LE-2612-0004 (lô C) | 5% | Vàng | "Đồ vải giặt về thiếu 5.00%: LND-TEST47-LE-2612-0004" | 09:43 02-12 | Chưa gửi | 13 → 14 |
| LND-TEST47-LE-2612-0001 (lô A) | 2% | — (không sinh) | — | — | — | — |
| LND-TEST47-LE-2612-0005 (lô D) | 0% (chỉ hỏng) | — (không sinh) | — | — | — | 14 (không tăng) |

Tổng cảnh báo LINEN_LOSS hiện có: 2. Trang /alerts: "Lịch sử gửi" vẫn hiện "Chưa có tin nào được gửi."

## 6. Báo cáo hao hụt 30 ngày (đối chiếu số tính tay)

| Mặt hàng | Đã gửi | Đạt | Hỏng | Thiếu | Tỷ lệ thiếu | Kết quả |
|---|---|---|---|---|---|---|
| [GIẢ LẬP-Muse] Khăn tắm | 200 (kỳ vọng 200) | 175 (175) | 7 (7) | 18 (18) | 9% (9%) | ĐÚNG 5/5 |
| [GIẢ LẬP-Muse] Ga giường | 250 (250) | 235 (235) | 10 (10) | 5 (5) | 2% (2%) | ĐÚNG 5/5 |

Tính tay: Khăn = lô A (100/95/2/3) + lô B (100/80/5/15) → 200/175/7/18, 18/200 = 9%. Ga = lô A (50/50/0/0) + lô C (100/95/0/5) + lô D (100/90/10/0) → 250/235/10/5, 5/250 = 2%. Phiếu đã hủy (0002, 0006, 0007, 0008) không tính vào báo cáo (đã kiểm sau khi hủy lô H: số liệu không đổi).

## 7. Lỗi mới

### Chuyển Claude Code

- **LND-01 (P3, quyền/UI): gõ thẳng URL trang Đồ vải giặt với front_desk/engineer ra trang lỗi quyền thay vì 404.** Tái hiện: đăng nhập uat.front_desk@erp.internal hoặc uat.engineer@erp.internal, gõ thẳng https://erp-hotelhoian.vercel.app/b0000000-0000-4000-8000-000000000002/housekeeping/linen → trang "Không thể tải dữ liệu" / "Bạn chưa được cấp quyền linen.receive để thực hiện thao tác này." Trong khi storekeeper/purchaser/receiver/bartender gõ cùng URL ra 404 "Không tìm thấy trang" / "Đường dẫn không tồn tại hoặc khách sạn này không nằm trong phạm vi truy cập của bạn." Thực tế: trang vẫn bị chặn (không lộ dữ liệu), nhưng thông báo không nhất quán và tiết lộ tên quyền linen.receive. Mong đợi: mọi tài khoản không có quyền đều ra cùng một trang 404. Cả hai tài khoản lệch đều có nhóm "BUỒNG PHÒNG & LỄ TÂN" hiện trong sidebar — ghi nhận mẫu trùng khớp, nguyên nhân "Không chắc".

### Cần Duy quyết

Chưa có.

### Ghi nhận (quan sát, chưa đủ kết luận là lỗi)

- **O-1:** GM không có quyền tạo mặt hàng trong Danh mục vật tư (không có nút "+ Thêm vật tư"/"Sửa"/"Xóa", không có thông báo lỗi). chief_accountant tạo được. Đây là hành vi đúng theo brief (thử gm trước, rồi chief_accountant), không phải lỗi.
- **O-2:** Không quan sát được toast khi lưu mặt hàng mới trong Danh mục (nút hiện "Đang tải dữ liệu…" rồi form tự đóng) và khi nhận lại đồ vải (chỉ hiện "Đang xử lý…" rồi form biến mất) — "Không chắc" có toast hay không; bằng chứng lưu/nhận được xác nhận bằng trạng thái mới sau đó.
- **O-3:** Mô tả trang đọc khác nhau giữa hai lần đọc: A1 "hệ thống tự so sánh thiếu và hỏng." vs B4 "hệ thống tự so sánh thiếu và hụt." — một trong hai là đọc lệch; ghi nhận, không kết luận.
- **O-4:** Sau khi hủy lô H, danh sách vẫn hiển thị "Đã gửi, chờ nhận" sau 5 giây — phải tải lại trang mới thấy "Đã hủy" (danh sách stale sau hủy). Tương tự kiểu stale đã thấy ở comps (COMP-01).
- **O-5:** Điều hướng chậm sau đăng nhập: trang trắng hoặc "Đang tải dữ liệu…" vài giây; hk_supervisor phải tải lại 1 lần sau đăng nhập (Phần A); đăng xuất cần thêm 1–2 giây mới chuyển trang; danh sách sau khi gửi lô D cập nhật chậm ~3 giây rồi tự hiện.
- **O-6:** Nút "Xóa dòng" của dòng duy nhất còn lại trong form gửi bị tắt — muốn xóa dòng cuối phải xóa tay nội dung các ô.
- **O-7:** Form nhận liệt kê mặt hàng theo thứ tự khác form gửi (Ga giường trước, Khăn tắm sau — C4/D2; lúc gửi là Khăn rồi Ga). Chỉ khác thứ tự hiển thị, không ảnh hưởng số liệu.
- **O-8:** Toast hủy phiếu là câu riêng "Đã hủy phiếu gửi giặt.", trong khi các thao tác khác (nhận việc/hoàn thành/đóng/giao) dùng chung "Đã cập nhật phiếu." — ghi nhận, không phải lỗi.
- **O-9:** Tỷ lệ thiếu theo phiếu (lô A: 3/150 = 2%) khác tỷ lệ thiếu theo mặt hàng trong báo cáo hao hụt (Khăn: 3/100 = 3%) — cả hai đều đúng theo mẫu số của mình; ghi nhận để tránh nhầm khi đối chiếu.
- **O-10:** Trang chi tiết phiếu không có nút "Hủy phiếu" (hủy chỉ làm được ở danh sách) — cùng mẫu với MNT-01 ở Q320 (đã sửa cho phiếu sửa chữa ở Q321). Với đồ vải, form nhận lại nằm trên chi tiết nên chi tiết không hoàn toàn chỉ-đọc; chỉ riêng nút Hủy là không có trên chi tiết.
- **O-11:** Mã mặt hàng VAI-KHANTAM / VAI-GAGIUONG do agent tự đặt (form bắt buộc nhập mã, brief không cho mã) — ghi lại để dọn đúng mã.
- **O-12:** Chuông cảnh báo theo vai trò: hk_attendant 2 (chỉ MINIBAR_CHECK_REQUESTED), gm 12 → 13 → 14 trong ca; front_desk không thấy biểu tượng chuông ở đầu trang (đã thấy ở Q320).

## 8. Dữ liệu thử để Duy gom dọn trước go-live

- **Phiếu giặt (8 phiếu, không xóa được):** LND-TEST47-LE-2612-0001 (Đã nhận lại), 0002 (Đã hủy), 0003 (Đã nhận lại), 0004 (Đã nhận lại), 0005 (Đã nhận lại), 0006 (Đã hủy), 0007 (Đã hủy), 0008 (Đã hủy). Tất cả đều có ghi chú "[GIẢ LẬP-Muse] …" (Lô A/B/C/D/E/F/H, Thử 12,5).
- **Mặt hàng (đã vô hiệu hóa, không xóa):** VAI-KHANTAM "[GIẢ LẬP-Muse] Khăn tắm" và VAI-GAGIUONG "[GIẢ LẬP-Muse] Ga giường", nhóm "VAI - Đồ vải khách sạn", ĐVT "cai (Cái)" — cả hai đã chuyển trạng thái sang "Ngừng dùng" lúc 09:55–09:57 (chief_accountant), vẫn còn trong Danh mục vật tư.
- **Cảnh báo (2 cảnh báo LINEN_LOSS, "Chưa gửi", chưa bấm xử lý):** LINEN_LOSS Đỏ 09:41 02-12 (lô B, thiếu 15%), LINEN_LOSS Vàng 09:43 02-12 (lô C, thiếu 5%).
