# Báo cáo kiểm chức năng Kiểm kê Key Items cuối ngày (Q324)

- **Main:** da780bc ("Merge feat/q324-keyitem-count: Q324 kiem ke Key Items cuoi ngay")
- **Site:** https://erp-hotelhoian.vercel.app — chỉ TEST47 (b0000000-0000-4000-8000-000000000002)
- **Thời gian:** ngày 1: 02/12/2026, 13:36–13:54; ngày 2: 03/12/2026, 00:08–00:26 (giờ Asia/Ho_Chi_Minh). Trình duyệt cloud, Environment 1, một tab, tuần tự.
- **Tài khoản:** uat.chef (UAT Bếp trưởng / Bếp), uat.gm (UAT Tổng quản lý), uat.bartender, uat.outlet_head, uat.owner, uat.cost_controller, uat.internal_audit, uat.storekeeper, uat.purchaser, uat.receiver, uat.front_desk. Mật khẩu do Duy cung cấp, không ghi vào file/log/báo cáo.
- **Phiếu mốc gốc ngày 1:** id 805f2b2b-1894-4363-984c-831c8e15ce15, Kho bếp (Demo), nộp 13:49 02/12 bởi uat.chef: "ba chỉ nách" (NVL0388) 3 kg, "Bánh bèo" (NVL0561) 6 cái, trạng thái "Đã nộp · Mốc gốc".
- **Chuông cảnh báo gm:** 14 chưa xử lý lúc 13:51 ngày 1 (12 cũ + 2 LINEN_LOSS); 15 sau cảnh báo KEYITEM_VARIANCE lúc 00:11 03/12.

## 1. Bảng A–G

### Ngày 1 (02/12) — Phần A: quyền xem

| Bước | Kết quả | Bằng chứng |
|---|---|---|
| A1 Hub điện thoại chef/bartender/outlet_head | Đạt | Hub có "Kiểm kê cuối ngày", mô tả "Đếm từng mặt hàng còn lại cuối ngày. Bạn không thấy số sổ, số lý thuyết hay chênh lệch."; trang đếm mở được, tiêu đề "Kiểm kê cuối ngày", ô chọn kho mặc định "Kho bếp (Demo)" (lựa chọn "Kho bếp (Demo)", "Kho nhà hàng"), nút "Bắt đầu kiểm kê hôm nay"; văn phòng 7 tab (chef/bartender) / 8 tab (outlet_head, thêm "Cân rượu"), KHÔNG có "Kiểm kê Key Items" |
| A2 Văn phòng gm/owner/cost_controller/internal_audit | Đạt | Văn phòng CÓ tab "Kiểm kê Key Items" (gm 9 tab, cuối sau "Cân rượu"; owner 3 tab; cost_controller/internal_audit 2 tab); trang kết quả tiêu đề "Kết quả kiểm kê Key Items", mô tả "So số đếm cuối ngày với tiêu hao lý thuyết theo công thức (bán và tặng món đã duyệt); chỉ báo cáo, không tự điều chỉnh kho.", bộ lọc "Tất cả" / "Chỉ phiếu lệch", nội dung "Chưa có phiếu kiểm kê nào.". GM hub điện thoại mở được, KHÔNG có link (5 thẻ). Owner/cost_controller/internal_audit hub điện thoại 404 hoàn toàn (tải lại vẫn 404) — mạnh hơn kỳ vọng "không có link" |
| A3 chef/bartender gõ thẳng URL văn phòng | Đạt (quan sát — xem O-1) | KHÔNG phải 404 mà lỗi quyền "Không thể tải dữ liệu" / "Bạn chưa được cấp quyền keycount.review để thực hiện thao tác này." (giống tiền lệ spirit-weigh I2/I3, khác với linen sau fix Q323 trả 404) |
| A4 storekeeper/purchaser/receiver/front_desk | Đạt | storekeeper/purchaser/receiver: hub điện thoại 404, khu Nhà hàng văn phòng 404 (không có nhóm Nhà hàng), gõ thẳng URL điện thoại → lỗi quyền keycount.perform, gõ thẳng URL văn phòng → 404. front_desk KHÁC: hub điện thoại MỞ ĐƯỢC (4 thẻ, không link), khu Nhà hàng văn phòng MỞ ĐƯỢC (6 tab, không tab), gõ thẳng URL điện thoại → lỗi quyền keycount.perform, URL văn phòng → lỗi quyền keycount.review. Quy tắc nhất quán: có tuyến → lỗi quyền tên quyền; không có tuyến → 404 |

### Ngày 1 (02/12) — Phần B: đếm mốc gốc

| Bước | Kết quả | Bằng chứng |
|---|---|---|
| B1 Kho nhà hàng không có Key Items | Đạt | "Kho này chưa có Key Items nào có tồn hoặc phát sinh gần đây để kiểm kê." KHÔNG tạo phiếu. Lưu ý: lần bấm đầu không hiện thông báo ngay — phải tải lại 1 lần, bấm lại, chờ ~5s mới hiện (xem O-2) |
| B2 Kho bếp 2 mặt hàng, ô trống | Đạt | Thứ tự: 1) "ba chỉ nách" — kg (ô "Còn lại(kg)"); 2) "Bánh bèo" — cái (ô "Còn lại(cai)"). Trang KHÔNG hiện mã NVL, chỉ tên. Cả 2 ô TRỐNG (placeholder "Số lượng (gõ 0 nếu không còn)"). Không hiện số sổ/lý thuyết/chênh lệch |
| B3 Nhập sai / thập phân | Đạt | Nộp rỗng → "ba chỉ nách: nhập số lượng còn lại (gõ 0 nếu không còn)." "abc"/"-1" cho nhập, nút nộp vẫn bật, bấm nộp thì thông báo không đổi (coi như chưa nhập hợp lệ, không lỗi riêng). "3,5" ĐƯỢC CHẤP NHẬN (thông báo chuyển sang "Bánh bèo: nhập số lượng còn lại (gõ 0 nếu không còn).") |
| B4 Nộp 3 + 6 | Đạt | Nhập 3 (ba chỉ nách) + 6 (Bánh bèo) → "Đã nộp kết quả kiểm kê." Tải lại → "Hôm nay đã nộp kết quả kiểm kê.", không ô nhập, không nút. Lưu ý: ánh xạ mã NVL0388=ba chỉ nách / NVL0561=Bánh bèo theo đề bài (đơn vị khớp), trang không hiện mã — "Không chắc" về tương ứng mã–tên từ góc trang đếm; đã đối chiếu ở chi tiết gm (C1) |
| B5 Bartender mở lại | Đạt | Bartender mở lại → "Hôm nay đã nộp kết quả kiểm kê." — cùng phiếu, không phiếu mới |

### Ngày 1 (02/12) — Phần C: gm xem mốc gốc

| Bước | Kết quả | Bằng chứng |
|---|---|---|
| C1 Danh sách + chi tiết phiếu mốc gốc | Đạt | Danh sách 1 dòng "02/12/2026 | Kho bếp (Demo) | Đã nộp · Mốc gốc | Số dòng 2 | Dòng lệch 0 | Người nộp: UAT Bếp trưởng / Bếp | Xem". Chi tiết id 805f2b2b-1894-4363-984c-831c8e15ce15, tiêu đề "Kho bếp (Demo) · 02/12/2026". Ghi chú mốc gốc: "Đây là phiếu mốc gốc: chưa tính chênh lệch. Phiếu sau sẽ so với phiếu này." Cột: MẶT HÀNG, ĐẦU KỲ, NHẬP/XUẤT KHO, ĐẾM CUỐI, THỰC DÙNG, LÝ THUYẾT, LỆCH, LỆCH (%), ĐẾM LẦN ĐẦU, TRẠNG THÁI, LÝ DO. "ba chỉ nách (kg)" — "NVL0388 · Mã ngẫu nhiên": Đếm cuối 3, các cột khác "—". "Bánh bèo (cai)" — "NVL0561 · Mã ngẫu nhiên": Đếm cuối 6, các cột khác "—". → XÁC NHẬN ánh xạ mã NVL0388=ba chỉ nách / NVL0561=Bánh bèo (giải quyết "Không chắc" ở B4). Nút "Hủy phiếu": CÓ (không bấm). Chi tiết không hiện mã phiếu riêng hay giờ nộp, chỉ ngày + ID trong URL |
| C2 Không có cảnh báo KEYITEM_VARIANCE | Đạt | KHÔNG có cảnh báo KEYITEM_VARIANCE mới (tìm không thấy). Mới nhất vẫn LINEN_LOSS 09:43 02-12 (lô C) rồi 09:41 (lô B) |
| C3 owner/cost_controller/internal_audit xem giống gm | Đạt | Cả 3 xem GIỐNG gm; nút "Hủy phiếu": CÓ cả 4 tài khoản (không bấm) |

### Ngày 2 (03/12) — Phần D: đếm có lệch (uat.chef, điện thoại, Kho bếp)

| Bước | Kết quả | Bằng chứng |
|---|---|---|
| D1 Nộp lần 1: 3 + 4 | Đạt | Trình duyệt đăng nhập sẵn sai uat.gm ("UAT Tổng quản lý / Tổng quản lý"), trang đếm báo "Bạn chưa được cấp quyền keycount.perform" — đã đăng xuất + gõ tay uat.chef@erp.internal, xác nhận "UAT Bếp trưởng / Bếp", "Khách sạn test T047". Kho mặc định "Kho bếp (Demo)", nút "Bắt đầu kiểm kê hôm nay"; danh sách 2 ô trống ("ba chỉ nách" kg, "Bánh bèo" cái). Nhập 3 + 4 → khung vàng: "Có mặt hàng cần đếm lại (chỉ được đếm lại một lần). Hãy đếm lại các mặt hàng được đánh dấu rồi nộp lại." "Bánh bèo" nhãn "Cần đếm lại"; "ba chỉ nách" ô số bị khóa (mờ, không sửa được). Trang KHÔNG hiện số lệch, chiều lệch hay lý do lệch — đúng mô tả "Bạn không thấy số sổ, số lý thuyết hay chênh lệch." Khác kỳ vọng nhỏ: thông báo nằm trong khung nội dung trang, không phải toast riêng; trang đếm không hiện mã NVL, chỉ tên + đơn vị. Không bước nào phải tải lại |
| D2 Đếm lại "Bánh bèo" = 4 | Đạt | Đếm lại "Bánh bèo" = 4 → khung vàng: "Đếm lại vẫn còn lệch. Hãy chọn lý do cho các mặt hàng được đánh dấu rồi nộp." Nhãn "Cần lý do"; ô số "Bánh bèo" BỊ KHÓA (mờ, giá trị 4) — cả 2 ô đều khóa. Ô chọn lý do + ô ghi chú "Ghi chú (không bắt buộc)". Đủ 5 lựa chọn nguyên văn: "Quên ghi hủy hàng", "Bán nhầm món trên máy", "Khách trả lại", "Nếm thử", "Chưa rõ nguyên nhân" (+ mục mặc định "Chọn lý do") |
| D3 Nộp lý do "Nếm thử" | Đạt (một phần — xem O-3) | Bấm "Nộp lý do" khi chưa chọn → khung đỏ: "Bánh bèo: chọn lý do lệch." Chọn "Nếm thử", ghi chú "[GIẢ LẬP-Muse] Bếp nếm thử" → trang chuyển thẳng sang "Hôm nay đã nộp kết quả kiểm kê." — KHÔNG quan sát thấy thông báo "Đã nộp kết quả kiểm kê." ở bất kỳ lần đọc nào ("Không chắc" toast có thoáng hiện giữa 2 lần đọc hay không). Tải lại trang vẫn "Hôm nay đã nộp kết quả kiểm kê." |
| D4 Mã/id phiếu hôm nay | Đạt (một phần) | Không thấy mã/id phiếu hôm nay trên màn hình trang đếm hay trong URL (URL chỉ có UUID khách sạn). Đã lấy id ở chi tiết gm (E2): d16181d8-e182-4ae7-bbec-34893e61268d |

### Ngày 2 (03/12) — Phần E: xem kết quả và cảnh báo (uat.gm)

| Bước | Kết quả | Bằng chứng |
|---|---|---|
| E1 Cảnh báo KEYITEM_VARIANCE | Đạt | URL trần /alerts trả "Không tìm thấy trang"; trang cảnh báo thật ở /b0000000-0000-4000-8000-000000000002/alerts (mở qua link "Cảnh báo chưa xử lý (15)"). Chuông 15 (tăng 1 so với 14 ngày 1), huy hiệu đỏ 15. Cảnh báo mới nhất "00:11 03-12": mã "KEYITEM_VARIANCE", mức "Vàng", tiêu đề "Key Items cuối ngày lệch ngoài ngưỡng", cột "Đã gửi" ghi "Chưa gửi", cột "Đã xử lý" chỉ có nút "Đánh dấu đã xử lý" (KHÔNG bấm). Trang tổng quan còn ghi "Cảnh báo đỏ chưa xử lý: 9". Tiêu đề trang: "Lịch sử cảnh báo & gửi thông báo". Lưu ý: bảng không có cột nội dung riêng — ngoài tiêu đề không thấy đoạn nội dung chi tiết nào khác; thời gian chỉ ghi "00:11 03-12" (không năm) — xem O-4 |
| E2 Danh sách + chi tiết phiếu 03/12 | Đạt | Danh sách 2 phiếu: "03/12/2026 | Kho bếp (Demo) | Đã nộp | 2 dòng | 1 dòng lệch | UAT Bếp trưởng / Bếp" và "02/12/2026 | Kho bếp (Demo) | Đã nộp · Mốc gốc | 2 dòng | 0 dòng lệch | UAT Bếp trưởng / Bếp". Lọc "Chỉ phiếu lệch" (?only=over) chỉ còn phiếu 03/12. Chi tiết phiếu hôm nay id d16181d8-e182-4ae7-bbec-34893e61268d, tiêu đề "Kho bếp (Demo) · 03/12/2026", trạng thái "Đã nộp", KHÔNG phải "Mốc gốc". "ba chỉ nách (kg)" — "NVL0388 · Mã ngẫu nhiên": Đầu kỳ 3 | Nhập/xuất 0 | Đếm cuối 3 | Thực dùng 0 | Lý thuyết 0 | Lệch 0 | Lệch (%) "—" | Đếm lần đầu "—" | "Trong ngưỡng" | Lý do "—". "Bánh bèo (cai)" — "NVL0561 · Mã ngẫu nhiên": Đầu kỳ 6 | Nhập/xuất 0 | Đếm cuối 4 | Thực dùng 2 | Lý thuyết 0 | Lệch 2 | Lệch (%) "—" | Đếm lần đầu 4 | "Vượt ngưỡng" | Lý do "Nếm thử" kèm ghi chú "[GIẢ LẬP-Muse] Bếp nếm thử". Tất cả khớp kỳ vọng. Lưu ý: đơn vị Bánh bèo hiện "(cai)" không dấu (xem O-5); cột "Đếm lần đầu" của dòng trong ngưỡng hiện "—" (chỉ dòng đếm lại mới hiện số 4); không thấy chú thích "Có dòng công thức không đổi được đơn vị…". Dưới bảng có nút "Hủy phiếu" (không bấm) |
| E3 Lý thuyết khác 0 | Đạt | Lý thuyết = 0 cả 2 dòng, không có món nào cần ghi |

### Ngày 2 (03/12) — Phần F: hủy phiếu và đếm lại trong ngày

| Bước | Kết quả | Bằng chứng |
|---|---|---|
| F1 uat.gm hủy phiếu 03/12 | Đạt (một phần — xem O-3) | Chi tiết phiếu d16181d8-e182-4ae7-bbec-34893e61268d, bấm "Hủy phiếu" → ô "Lý do hủy phiếu (ít nhất 5 ký tự)" + nút "Xác nhận hủy" + nút "Hủy". Lý do "ab": nút "Xác nhận hủy" BỊ TẮT (mờ, không bấm được), không hiện thông báo lỗi nào. Lý do "[GIẢ LẬP-Muse] Hủy để đếm lại" → nút bật, bấm xác nhận → trang chuyển thẳng sang trạng thái "Đã hủy". KHÔNG quan sát thấy thông báo "Đã hủy phiếu kiểm kê." ("Không chắc" toast có thoáng hiện giữa 2 lần đọc hay không — cùng kiểu như phần D). Sau hủy: khung riêng "Lý do hủy: [GIẢ LẬP-Muse] Hủy để đếm lại"; nút "Hủy phiếu" KHÔNG còn. Các dòng trong bảng không đổi (ba chỉ nách Trong ngưỡng; Bánh bèo Vượt ngưỡng, lý do "Nếm thử [GIẢ LẬP-Muse] Bếp nếm thử") |
| F2 uat.chef đếm lại phiếu mới 3 + 6 | Đạt (một phần — xem O-3) | Trang đếm KHÔNG còn "Hôm nay đã nộp…" — hiện lại nút "Bắt đầu kiểm kê hôm nay", mở được phiếu mới. Nhập 3 + 6 → trang chuyển thẳng "Hôm nay đã nộp kết quả kiểm kê." — nộp ngay, KHÔNG đếm lại, KHÔNG bước lý do. KHÔNG quan sát thấy toast "Đã nộp kết quả kiểm kê." (cùng kiểu "Không chắc" như trên). Không thấy mã/id phiếu mới trên màn đếm hay URL. Lưu ý thêm: ngay sau khi đăng nhập chef, trang chủ hiện một phần tử dạng thông báo ghi "Kho bếp (Demo) · 03/12/2026" (không bấm vào, không rõ nội dung đầy đủ) — xem O-6 |
| F3 uat.gm kiểm tra lại | Đạt | Danh sách 3 phiếu: "03/12/2026 | Kho bếp (Demo) | Đã nộp | 2 dòng | 0 dòng lệch | UAT Bếp trưởng / Bếp" (mới), "03/12/2026 | Kho bếp (Demo) | Đã hủy | 2 dòng | 1 dòng lệch | UAT Bếp trưởng / Bếp" (đã hủy), "02/12/2026 | Kho bếp (Demo) | Đã nộp · Mốc gốc | 2 dòng | 0 dòng lệch | UAT Bếp trưởng / Bếp". Chi tiết phiếu mới id 8c3d24a2-ae97-4d58-8fb6-721314d824b1, "Đã nộp", KHÔNG phải mốc gốc. "ba chỉ nách (kg)" NVL0388: Đầu kỳ 3 | Nhập/xuất 0 | Đếm cuối 3 | Thực dùng 0 | Lý thuyết 0 | Lệch 0 | Lệch (%) "—" | Đếm lần đầu "—" | "Trong ngưỡng" | "—". "Bánh bèo (cai)" NVL0561: Đầu kỳ 6 | Nhập/xuất 0 | Đếm cuối 6 | Thực dùng 0 | Lý thuyết 0 | Lệch 0 | Lệch (%) "—" | Đếm lần đầu "—" | "Trong ngưỡng" | "—". /alerts: cảnh báo chưa xử lý vẫn 15; KEYITEM_VARIANCE vẫn chỉ 1 — "00:11 03-12 | KEYITEM_VARIANCE | Vàng | Key Items cuối ngày lệch ngoài ngưỡng | Chưa gửi" — không có cảnh báo mới từ phiếu đếm lại |

### Ngày 2 (03/12) — Phần G: điện thoại và bố cục

| Bước | Kết quả | Bằng chứng |
|---|---|---|
| G1 Khổ hẹp | Đạt (một phần — xem O-7) | Trình duyệt KHÔNG có chức năng đổi kích thước viewport (cửa sổ 1920×999) nên KHÔNG kiểm được trang văn phòng ở khổ điện thoại thật — phần này "Không chắc", chưa được kiểm chứng. Trang đếm /m/ hiện dạng cột hẹp giữa màn hình ở mọi độ rộng nên bố cục hẹp của nó quan sát được: trạng thái "Hôm nay đã nộp kết quả kiểm kê." vừa cột, chữ đọc được, không vỡ; thanh điều hướng dưới 4 mục "Nhận hàng | Kiểm kê | Nhà hàng | Bảo trì" dàn đều, không chồng nhau. Trang kết quả văn phòng ở cửa sổ hiện có: đầy đủ, không vỡ; 2 nút lọc không chồng nhau; bảng 3 phiếu đủ 6 cột "NGÀY | KHO | TRẠNG THÁI | SỐ DÒNG | DÒNG LỆCH | NGƯỜI NỘP", không chữ tràn, không nút chồng, không thấy bảng tràn ngang. Xác nhận lại các lần đếm D1/D2/F2 (cùng cột hẹp): ô nhập số, nhãn mặt hàng, đơn vị (kg/cái), nút "Nộp kết quả"/"Nộp lý do", nhãn "Cần đếm lại"/"Cần lý do", ô chọn lý do, ô ghi chú đều dùng được bình thường — không thấy vỡ bố cục ở bất kỳ bước đếm nào |
| G2 Dòng ngẫu nhiên 2 phiếu cùng ngày | Đạt | 2 phiếu 03/12 GIỐNG NHAU hoàn toàn về danh sách mặt hàng — cùng 2 dòng, cùng thứ tự: dòng 1 "ba chỉ nách" NVL0388, dòng 2 "Bánh bèo" NVL0561; không dòng nào khác nhau về tên/ma/thứ tự. Chỉ khác giá trị + trạng thái: phiếu đã hủy Bánh bèo đếm cuối 4, thực dùng 2, lệch 2, đếm lần đầu 4, "Vượt ngưỡng", lý do "Nếm thử"; phiếu mới Bánh bèo đếm cuối 6, thực dùng 0, lệch 0, đếm lần đầu "—", "Trong ngưỡng", không lý do; phiếu đã hủy có thêm hộp "Lý do hủy", phiếu mới không có |

## 2. Bảng số liệu — đối chiếu kỳ vọng

### Phiếu mốc gốc 02/12/2026 (id 805f2b2b-1894-4363-984c-831c8e15ce15, "Đã nộp · Mốc gốc", 0 dòng lệch)

| Mặt hàng | Đầu kỳ | Nhập/xuất | Đếm cuối | Thực dùng | Lý thuyết | Lệch | Lệch (%) | Đếm lần đầu | Trạng thái | Lý do |
|---|---|---|---|---|---|---|---|---|---|---|
| ba chỉ nách (kg) NVL0388 | — | — | 3 | — | — | — | — | — | — | — |
| Bánh bèo (cai) NVL0561 | — | — | 6 | — | — | — | — | — | — | — |

### Phiếu lệch 03/12/2026 (id d16181d8-e182-4ae7-bbec-34893e61268d, "Đã hủy", 1 dòng lệch)

| Mặt hàng | Đầu kỳ | Nhập/xuất | Đếm cuối | Thực dùng | Lý thuyết | Lệch | Lệch (%) | Đếm lần đầu | Trạng thái | Lý do |
|---|---|---|---|---|---|---|---|---|---|---|
| ba chỉ nách (kg) NVL0388 | 3 | 0 | 3 | 0 | 0 | 0 | — | — | Trong ngưỡng | — |
| Bánh bèo (cai) NVL0561 | 6 | 0 | 4 | 2 | 0 | 2 | — | 4 | Vượt ngưỡng | Nếm thử + "[GIẢ LẬP-Muse] Bếp nếm thử" |

### Phiếu mới 03/12/2026 (id 8c3d24a2-ae97-4d58-8fb6-721314d824b1, "Đã nộp", 0 dòng lệch)

| Mặt hàng | Đầu kỳ | Nhập/xuất | Đếm cuối | Thực dùng | Lý thuyết | Lệch | Lệch (%) | Đếm lần đầu | Trạng thái | Lý do |
|---|---|---|---|---|---|---|---|---|---|---|
| ba chỉ nách (kg) NVL0388 | 3 | 0 | 3 | 0 | 0 | 0 | — | — | Trong ngưỡng | — |
| Bánh bèo (cai) NVL0561 | 6 | 0 | 6 | 0 | 0 | 0 | — | — | Trong ngưỡng | — |

## 3. Nguyên văn mọi thông báo

- "Đã nộp kết quả kiểm kê." (B4 — nộp mốc gốc ngày 1)
- "Hôm nay đã nộp kết quả kiểm kê." (sau tải lại, B4; D3; F2)
- "Kho này chưa có Key Items nào có tồn hoặc phát sinh gần đây để kiểm kê." (B1, Kho nhà hàng)
- "ba chỉ nách: nhập số lượng còn lại (gõ 0 nếu không còn)." (B3, nộp rỗng)
- "Có mặt hàng cần đếm lại (chỉ được đếm lại một lần). Hãy đếm lại các mặt hàng được đánh dấu rồi nộp lại." (D1, khung vàng trong trang — không phải toast riêng)
- "Đếm lại vẫn còn lệch. Hãy chọn lý do cho các mặt hàng được đánh dấu rồi nộp." (D2, khung vàng)
- "Bánh bèo: chọn lý do lệch." (D3, khung đỏ khi nộp lý do chưa chọn)
- "Key Items cuối ngày lệch ngoài ngưỡng" (tiêu đề cảnh báo KEYITEM_VARIANCE, E1; mức Vàng, 00:11 03-12)
- "Bạn chưa được cấp quyền keycount.review để thực hiện thao tác này." (A3)
- "Bạn chưa được cấp quyền keycount.perform để thực hiện thao tác này." (A4; D1 khi đăng nhập sai uat.gm)
- "Không tìm thấy trang" (URL trần /alerts, E1)
- "Đây là phiếu mốc gốc: chưa tính chênh lệch. Phiếu sau sẽ so với phiếu này." (C1)
- "Lý do hủy: [GIẢ LẬP-Muse] Hủy để đếm lại" (F1, sau hủy)
- **Xác nhận màn đếm mù: CÓ — trang đếm không hiện số sổ, số lý thuyết hay chênh lệch (D1); chỉ hiện nhãn "Cần đếm lại"/"Cần lý do" và ô số do bếp tự nhập.**

## 4. Lỗi mới

Không phát hiện lỗi chức năng nào trong cả 2 ngày. Mọi kỳ vọng của brief đều đúng (trừ các điểm ghi nhận dưới đây, không đủ kết luận là lỗi).

## 5. Chuyển Claude Code

Chưa có — không phát hiện lỗi chức năng nào.

## 6. Cần Duy quyết / Ghi nhận

- **O-1 (quan sát — Cần Duy quyết):** A3 — chef/bartender gõ thẳng URL văn phòng trang kết quả thì ra lỗi quyền keycount.review thay vì 404 — tính nhất quán với linen sau fix Q323 (linen trả 404). Có cần nhất quán không?
- **O-2 (quan sát):** B1 — lần bấm đầu vào Kho nhà hàng không hiện thông báo ngay; phải tải lại 1 lần, bấm lại, chờ ~5s mới hiện "Kho này chưa có Key Items nào…". Chỉ gặp 1 lần trong ca.
- **O-3 (quan sát):** D3/F1/F2 — các thông báo "Đã nộp kết quả kiểm kê." (D3, F2) và "Đã hủy phiếu kiểm kê." (F1) KHÔNG quan sát được ở bất kỳ lần đọc màn hình nào; trang chuyển thẳng sang trạng thái đã nộp/đã hủy. "Không chắc" toast có thoáng hiện giữa 2 lần đọc hay không. Trạng thái sau đó đã xác nhận bằng tải lại trang. (Ngày 1 ở B4 thì thông báo "Đã nộp kết quả kiểm kê." quan sát được.)
- **O-4 (quan sát):** E1 — URL trần /alerts trả "Không tìm thấy trang"; trang cảnh báo thật nằm ở /<property-id>/alerts. Bảng cảnh báo không có cột nội dung riêng — ngoài tiêu đề không thấy đoạn nội dung chi tiết nào; thời gian chỉ ghi "00:11 03-12" (không năm); cột "Đã gửi" ghi "Chưa gửi".
- **O-5 (quan sát, P3 UI):** đơn vị Bánh bèo hiển thị không nhất quán: nhãn mặt hàng ở trang đếm là "cái" nhưng ô nhập ghi "Còn lại(cai)" (không dấu); trang kết quả cũng ghi "Bánh bèo (cai)" — thiếu dấu. Đối chiếu: "ba chỉ nách (kg)" có dấu đầy đủ.
- **O-6 (quan sát):** F2 — ngay sau khi đăng nhập chef, trang chủ hiện một phần tử dạng thông báo ghi "Kho bếp (Demo) · 03/12/2026" (không bấm vào, không rõ nội dung đầy đủ).
- **O-7 (chưa kiểm được):** G1 — trang kết quả kiểm kê văn phòng ở khổ điện thoại thật chưa được kiểm chứng (trình duyệt không đổi được kích thước viewport). Trang đếm /m/ đã kiểm ở dạng cột hẹp, không vỡ.
- **O-8 (quan sát):** E2 — cột "Đếm lần đầu" của dòng trong ngưỡng hiện "—" (chỉ dòng đếm lại mới hiện số 4) — hợp lý theo thiết kế (không đếm lại thì không có lần đầu), ghi nhận chứ không kết luận lỗi.
- **O-9 (quan sát):** D1 — trang đếm không hiển thị mã NVL, chỉ tên mặt hàng + đơn vị; mã chỉ thấy ở chi tiết gm. Phù hợp tính mù, ghi nhận.

## 7. Phần chưa kiểm được

- Chọn Key Item thật: TEST47 chưa có Key Item còn tồn ở kho outlet nên chưa kiểm được luồng chọn Key Item thật (chỉ kiểm được 2 mặt hàng ngẫu nhiên NVL0388/NVL0561 ở Kho bếp).
- Trang kết quả kiểm kê văn phòng ở khổ điện thoại thật (xem O-7).

## 8. Danh sách phiếu thử

| Phiếu | Ngày | Kho | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 805f2b2b-1894-4363-984c-831c8e15ce15 | 02/12/2026 | Kho bếp (Demo) | Đã nộp · Mốc gốc | Mốc gốc ngày 1: ba chỉ nách 3 kg, Bánh bèo 6 cái |
| d16181d8-e182-4ae7-bbec-34893e61268d | 03/12/2026 | Kho bếp (Demo) | Đã hủy | Phiếu lệch ngày 2: Bánh bèo 4 (lệch 2, "Vượt ngưỡng", lý do "Nếm thử"); lý do hủy "[GIẢ LẬP-Muse] Hủy để đếm lại" |
| 8c3d24a2-ae97-4d58-8fb6-721314d824b1 | 03/12/2026 | Kho bếp (Demo) | Đã nộp | Phiếu mới ngày 2 sau hủy: ba chỉ nách 3, Bánh bèo 6, 0 dòng lệch, không phải mốc gốc |

## 9. Dữ liệu giả lập đã tạo

- 1 cảnh báo KEYITEM_VARIANCE mới: 00:11 03-12, mức Vàng, tiêu đề "Key Items cuối ngày lệch ngoài ngưỡng", "Chưa gửi", chưa xử lý (không bấm "Đánh dấu đã xử lý"). Chuông gm 14 → 15.
- 2 phiếu kiểm kê ngày 03/12/2026 (1 đã hủy d16181d8…, 1 đã nộp 8c3d24a2…); phiếu mốc gốc ngày 1 giữ nguyên.
- Ghi chú "[GIẢ LẬP-Muse] Bếp nếm thử" (lý do lệch Bánh bèo) và "[GIẢ LẬP-Muse] Hủy để đếm lại" (lý do hủy phiếu).
- Không sửa tồn kho, không nhập/xuất hàng, không đóng kỳ, không mở khách sạn nào ngoài TEST47.
