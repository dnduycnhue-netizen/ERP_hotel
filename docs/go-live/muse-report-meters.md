# Báo cáo kiểm chức năng Chỉ số điện – nước (Q316)

- **Main:** f7a454cb6 (kiểm bằng git fetch trước ca)
- **Site:** https://erp-hotelhoian.vercel.app — chỉ TEST47 (b0000000-0000-4000-8000-000000000002)
- **Thời gian:** 30/11/2026, 22:09–22:32 (giờ Asia/Ho_Chi_Minh). 6 task trình duyệt tuần tự, cloud Environment 1.
- **Tài khoản:** uat.* (hạn 13/12/2026). Mật khẩu/PIN do Duy cung cấp, không ghi vào file/log/ảnh.
- **Đồng hồ thử:** TEST-W1 "Nước [GIẢ LẬP-Muse]" (Nước, hệ số 1, Tầng hầm); TEST-E1 "Điện [GIẢ LẬP-Muse]" (Điện, hệ số 2, Phòng máy); TEST-G1 "Gas [GIẢ LẬP-Muse]" (Gas, hệ số 1, Bếp).
- **Pha dài (cảnh báo đêm vọt, 5 ngày):** KHÔNG làm (chỉ làm nếu Duy yêu cầu).

## 1. Bảng A1–A4, B1–B3, C1–C6, D1–D7, E1–E5, F1–F3

| Bước | Kết quả | Bằng chứng |
|---|---|---|
| A1 Không quyền: storekeeper/purchaser/receiver/bartender | Đạt | Gõ thẳng /engineering/meters cả 4 tài khoản đều ra "Không tìm thấy trang" / "Đường dẫn không tồn tại hoặc khách sạn này không nằm trong phạm vi truy cập của bạn." + nút "Về trang chủ"; không ai thấy mục "Điện – nước" ở sidebar |
| A2 GM: có mục, có form Thêm, KHÔNG form Ghi | Đạt | Sidebar có "Điện – nước" (nhóm Nghiệp vụ, sau "Nhà hàng"); tiêu đề "Điện – nước", mô tả "Ghi chỉ số đồng hồ điện, nước, gas hai lần mỗi ngày; xem tiêu thụ ban ngày, ban đêm và trên mỗi phòng-đêm."; trạng thái "Chưa có đồng hồ nào. Người quản lý cần thêm đồng hồ trước."; có form "Thêm đồng hồ" (Mã, Loại Điện/Nước/Gas, Tên, Vị trí, Hệ số nhân mặc định 1; nút disabled khi chưa nhập); KHÔNG có ô Ghi chỉ số; mục "Tiêu thụ 14 ngày gần nhất" ghi "Chưa có số liệu tiêu thụ trong khoảng này." |
| A3 Engineer: có mục + thanh dưới, KHÔNG form Thêm, CÓ ô ghi | Đạt | Sidebar có mục; desktop KHÔNG form Thêm; ô ghi chỉ số chưa quan sát được lúc chưa có đồng hồ (kiểm lại ở Phần C — có); mobile /m/.../meters tiêu đề "Ghi chỉ số đồng hồ", thanh dưới (nhãn "Màn hình hiện trường") có "Điện – nước" |
| A4 Owner: thấy bảng tiêu thụ, KHÔNG ô ghi, KHÔNG form Thêm | Đạt | Trang có mục tiêu thụ (trống), KHÔNG ô ghi, KHÔNG form Thêm; sidebar (qua nút Menu) có mục "Điện – nước" |
| B1 Thêm TEST-W1 | Đạt | Toast "Đã lưu đồng hồ."; danh sách "Nước [GIẢ LẬP-Muse](TEST-W1)", "Nước·m3· Tầng hầm", "Lần ghi gần nhất / Chưa có chỉ số" |
| B2 Thêm TEST-E1 + TEST-G1; đơn vị kWh/m3 | Đạt | TEST-E1 "Điện·kWh· Phòng máy", TEST-G1 "Gas·m3· Bếp", mỗi lần đều toast "Đã lưu đồng hồ."; cả 3 trong danh sách + bảng tiêu thụ; tải lại trang vẫn đúng 3 đồng hồ |
| B3 Trùng mã / hệ số 0 / trống mã | Đạt | Trùng mã TEST-W1 → banner "Dữ liệu không hợp lệ. Hãy kiểm tra lại các trường đã nhập." (chung, không câu riêng về trùng mã); hệ số 0 → nút Thêm TẮT; trống Mã → nút Thêm TẮT; không tạo thêm đồng hồ nào |
| C1 Màn ghi mobile: lần gần nhất, ô chỉ số, buổi mặc định, tích thay đồng hồ | Đạt | Thứ tự thẻ: E1 trên, G1 giữa, W1 cuối; cả 3 "Chưa có chỉ số"; mỗi đồng hồ có ô "Chỉ số mới", ô "Buổi" (Sáng/Tối), tích "Đồng hồ thay mới / quay vòng", nút "Ghi chỉ số" mờ khi chưa nhập; buổi mặc định thực tế "Tối" cả 3 (22:19) |
| C2 TEST-W1 Sáng 1000 | Đạt | "Đã ghi chỉ số."; "Lần ghi gần nhất" = "1.000 m3 · 30/11/2026 Sáng" (không hiện tên người ghi) |
| C3 TEST-E1 Sáng 500 | Đạt | "Đã ghi chỉ số."; "500 kWh · 30/11/2026 Sáng" |
| C4 Trùng buổi TEST-W1 Sáng 1001 → chặn | Đạt | CHẶN nguyên văn "Buổi này hôm nay đã có chỉ số cho đồng hồ."; 1001 không được ghi; ô nhập vẫn giữ số 1001 |
| C5 Thấp hơn: TEST-W1 Tối 900 → chặn | Đạt | CHẶN nguyên văn "Chỉ số thấp hơn lần ghi trước. Nếu đồng hồ vừa thay hoặc quay vòng, hãy tích "Đồng hồ thay mới / quay vòng" và ghi lý do."; 900 không được ghi |
| C6 Ghi đúng: W1 Tối 1005, E1 Tối 510 | Đạt | Cả hai đều "Đã ghi chỉ số."; W1 "1.005 m3 · 30/11/2026 Tối", E1 "510 kWh · 30/11/2026 Tối"; TEST-G1 không đụng. "Lần ghi gần nhất" đổi sau vài giây, không phải tải lại |
| D1 TEST-G1 Sáng 100 | Đạt | "Đã ghi chỉ số."; "100 m3 · 30/11/2026 Sáng" |
| D2 TEST-G1 Tối 50 không tích → chặn | Đạt | CHẶN nguyên văn như C5; 50 không được ghi |
| D3 Tích thay đồng hồ + lý do → ghi Tối 50 | Đạt | Tích hiện ô "Lý do (ít nhất 5 ký tự)"; nút Ghi TẮT khi lý do trống và khi "ab", BẬT khi lý do "[GIẢ LẬP-Muse] thay đồng hồ gas" → "Đã ghi chỉ số.", "50 m3 · 30/11/2026 Tối" (màn đổi sau ~5 giây) |
| D4 Engineer có nút Hủy không (kỳ vọng KHÔNG) | Đạt | KHÔNG có nút "Hủy chỉ số mới nhất" cả mobile lẫn desktop (tìm chữ "Hủy" trên desktop không có kết quả) |
| D5 GM hủy chỉ số mới nhất TEST-G1 | Đạt | Bấm nút hiện ô "Lý do hủy (ít nhất 5 ký tự)" + nút "Xác nhận hủy chỉ số" (TẮT khi trống/"ab", BẬT khi lý do "[GIẢ LẬP-Muse] ghi nhầm thay đồng hồ") + nút "Hủy"; xác nhận → "Đã hủy chỉ số.", G1 quay về "100 m3 · 30/11/2026 Sáng" |
| D6 GM hủy lần nữa: nút ứng với chỉ số sáng 100 (KHÔNG bấm) | Đạt | Nút "Hủy chỉ số mới nhất" vẫn hiện, ứng với chỉ số sáng 100; KHÔNG bấm xác nhận |
| D7 Engineer ghi lại TEST-G1 Tối 120 | Đạt | "Đã ghi chỉ số."; "120 m3 · 30/11/2026 Tối" — buổi Tối đã trống sau khi hủy |
| E1 Bảng tiêu thụ 14 ngày | Đạt | Cột nguyên văn "NGÀY", "BAN NGÀY", "BAN ĐÊM", "TỔNG", "PHÒNG BÁN", "MỖI PHÒNG-ĐÊM", "TB ĐÊM 7 NGÀY", "ĐÊM VỌT"; 3 bảng × 14 dòng (30/11→17/11); chỉ dòng 30/11 có số, 13 dòng còn lại đều "—" |
| E2 Dòng hôm nay: W1 ban ngày 5, E1 ban ngày 20, G1 ban ngày 20 | Đạt | W1 5/—/5, E1 20/—/20, G1 20/—/20. E1 = 20 chứng minh hệ số 2 đã lưu đúng ((510−500)×2) — đóng điểm "Không chắc" về hệ số ở Phần B |
| E3 Phòng bán / Mỗi phòng-đêm hôm nay | Đạt | Trước PMS: cả 3 đồng hồ "Phòng bán —", "Mỗi phòng-đêm —" |
| E4 PMS ngày: phòng bán 20 → W1 mỗi phòng-đêm 0,25 | Đạt | Trang "Số liệu PMS ngày" 30/11 ban đầu "Ngày này chưa có số liệu."; lễ tân nhập Phòng có thể bán 60, Phòng đã bán 20, Số khách 35, Suất ăn sáng 30, Giường phụ 2, Lượt trả phòng 18 → "Đã lưu số liệu ngày."; đọc lại: W1 Phòng bán 20, Mỗi phòng-đêm "0,25" (dấu phẩy vi-VN); E1/G1 20 và 1 |
| E5 Cost_controller: thấy bảng, KHÔNG ô ghi/nút hủy | Đạt | Thấy bảng tiêu thụ y hệt GM (số liệu sau PMS); KHÔNG ô ghi, KHÔNG nút Hủy, KHÔNG form Thêm |
| F1 Mobile: bố cục, thanh dưới, nhập thập phân | Đạt | 3 thẻ xếp dọc 1 cột, không tràn ngang, không cuộn ngang; thanh dưới "Điện – nước" đang chọn (tím); "Lần ghi gần nhất" đúng (E1 510, G1 120, W1 1.005 Tối); nhập thử "1000,5" và "1000.5" đều được chấp nhận ở mức ô nhập, nút Ghi bật cả hai (KHÔNG bấm Ghi nên không kết luận về lưu trữ); ô đã xóa sạch sau thử. Không chắc: hiển thị trên điện thoại vật lý (kiểm trên cửa sổ desktop 1920px ở đường /m/) |
| F2 4 trạng thái màn hình | Đạt | Có dữ liệu: quan sát được; trống: đã quan sát ở Phần A; đang tải: "Đang tải dữ liệu…" quan sát được; lỗi: không quan sát được (không gặp lỗi) |
| F3 Thời gian mỗi lần bấm; có kẹt không | Đạt | Đăng nhập ~5 giây; mở màn mobile 1–2 giây; mở trang desktop 1–3 giây; mở form Hủy <2 giây; không bấm nào phải bấm 2 lần; nút Đăng nhập/Đăng xuất phản hồi chậm vài giây nhưng bấm 1 lần là đủ; không phải tải lại trang (cả ca chỉ tải lại 1 lần cuối Phần B để xác nhận) |

## 2. Nguyên văn mọi thông báo

- "Đã lưu đồng hồ." (thêm đồng hồ, B1/B2)
- "Dữ liệu không hợp lệ. Hãy kiểm tra lại các trường đã nhập." (trùng mã TEST-W1, B3)
- "Đã ghi chỉ số." (ghi thành công, C2/C3/C6/D1/D3/D7)
- "Buổi này hôm nay đã có chỉ số cho đồng hồ." (trùng buổi, C4)
- "Chỉ số thấp hơn lần ghi trước. Nếu đồng hồ vừa thay hoặc quay vòng, hãy tích "Đồng hồ thay mới / quay vòng" và ghi lý do." (C5/D2)
- "Đã hủy chỉ số." (hủy, D5)
- "Đã lưu số liệu ngày." (lưu PMS, E4)
- "Chưa có đồng hồ nào. Người quản lý cần thêm đồng hồ trước." (trạng thái trống)
- "Đang tải dữ liệu…" (đang tải)

## 3. Bảng số liệu tiêu thụ hôm nay (30/11/2026)

Sau E4 (đã có PMS: Phòng bán 20):

| Đồng hồ | Ban ngày | Ban đêm | Tổng | Phòng bán | Mỗi phòng-đêm |
|---|---|---|---|---|---|
| TEST-W1 | 5 | — | 5 | 20 | 0,25 |
| TEST-E1 | 20 | — | 20 | 20 | 1 |
| TEST-G1 | 20 | — | 20 | 20 | 1 |

Trước E4: Phòng bán và Mỗi phòng-đêm đều "—". TB đêm 7 ngày "—" cả 3. Cột "Đêm vọt" trống trên mọi dòng (xem O-1).

## 4. Bảng nút theo vai trò

| Vai trò | Thêm đồng hồ | Ô Ghi chỉ số | Hủy chỉ số mới nhất | Bảng tiêu thụ |
|---|---|---|---|---|
| gm | Có | Không | Có | Có |
| engineer | Không | Có | Không | Có |
| owner | Không | Không | Không chắc (không kiểm nút hủy ở owner) | Có |
| cost_controller | Không | Không | Không | Có |
| storekeeper / purchaser / receiver / bartender | Không (không vào được trang) | Không | Không | Không |

## 5. Lỗi mới

### Chuyển Claude Code

Chưa có — không phát hiện lỗi chức năng nào. Mọi kỳ vọng của brief đều đúng.

### Cần Duy quyết / Ghi nhận

- **O-1 (quan sát):** cột "Đêm vọt" trong bảng tiêu thụ để TRỐNG trên mọi dòng (kể cả dòng 30/11 có số liệu), trong khi các cột khác hiện "—" khi không có số. Chưa rõ là thiết kế (chưa có dữ liệu đêm vọt thì để trống) hay thiếu "—".
- **O-2 (quan sát):** màn điện thoại chỉ hiển thị "Lần ghi gần nhất" của mỗi đồng hồ; chỉ số buổi Sáng hôm nay (E1 500, G1 100, W1 1000) không xuất hiện ở đâu trên màn mobile — chỉ từ màn này không xác nhận được cả 2 buổi đã ghi đủ (bảng tiêu thụ desktop vẫn chứng minh đủ). Có cần mobile hiện lịch sử 2 buổi trong ngày không, Duy/Claude quyết.
- **O-3 (ghi nhận về phương pháp, KHÔNG phải lỗi sản phẩm):** lần đọc Phần F ghi thẻ mobile có dòng "Ca sáng (Đã ghi) / Ca tối (Chưa ghi)" — kiểm chứng lại (đọc 2 lần + tìm kiếm trên trang) cho thấy KHÔNG có dòng nào như vậy trên màn; các chữ "Ca sáng", "Chưa ghi", "Đã ghi" không tồn tại. Lần đọc đó là đọc sai, đã loại khỏi kết quả.
- **O-4:** hệ số nhân không hiển thị ở đâu trên danh sách đồng hồ hay bảng tiêu thụ — chỉ kiểm gián tiếp qua phép tính (E1 ban ngày 20 chứng minh hệ số 2).
- **O-5:** sau khi bấm Ghi/Xác nhận thành công, "Lần ghi gần nhất" đổi sau ~2 giây (D3 ~5 giây), không cần tải lại.
- **O-6:** lỗi trùng mã chỉ báo bằng thông báo chung "Dữ liệu không hợp lệ…", không có câu riêng về trùng mã.
- **O-7:** nhập thập phân chấp nhận cả dấu phẩy và dấu chấm ở mức ô nhập; việc lưu trữ số thập phân chưa kiểm được (hôm nay không còn buổi trống để ghi thử).
- **O-8:** sidebar của cost_controller không có mục "Số liệu PMS ngày" (chỉ có "Minibar — Buồng phòng" trong nhóm Buồng phòng & Lễ tân).

## 6. Dữ liệu giả lập đã tạo

- 3 đồng hồ: TEST-W1 (Nước, hệ số 1, Tầng hầm), TEST-E1 (Điện, hệ số 2, Phòng máy), TEST-G1 (Gas, hệ số 1, Bếp).
- Chỉ số ngày 30/11/2026: TEST-W1 Sáng 1000 / Tối 1005; TEST-E1 Sáng 500 / Tối 510; TEST-G1 Sáng 100 / Tối 120.
- 1 chỉ số đã hủy: TEST-G1 Tối 50 (ghi với lý do "[GIẢ LẬP-Muse] thay đồng hồ gas", hủy với lý do "[GIẢ LẬP-Muse] ghi nhầm thay đồng hồ").
- Số liệu PMS ngày 30/11/2026 (lễ tân nhập): Phòng có thể bán 60, Phòng đã bán 20, Số khách 35, Suất ăn sáng 30, Giường phụ 2, Lượt trả phòng 18.
- Không tạo/sửa/xóa dữ liệu nào khác. Không mở khách sạn nào ngoài TEST47.
