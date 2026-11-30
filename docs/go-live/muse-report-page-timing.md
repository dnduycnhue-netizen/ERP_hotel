# Báo cáo đo thời gian chuyển trang — ERP_hotel (chỉ đo, không sửa gì)

- **Thời gian:** 30/11/2026 09:18 → 09:51 (giờ Asia/Ho_Chi_Minh)
- **Phạm vi:** chỉ khách sạn TEST47 (`b0000000-0000-4000-8000-000000000002`), site Production
  <https://erp-hotelhoian.vercel.app> (main `4414c89` — Q305 lý do hủy trên màn đếm
  mobile; Q304 my_permissions set-based). Tuyệt đối không đụng khách sạn Son Hoi An
  Boutique Hotel & Spa. Chỉ ĐỌC: không tạo/sửa/xóa chứng từ, không bấm Lưu/Gửi/Duyệt/
  Nộp/Khóa/Hủy, không đổi cấu hình/phân quyền/PIN. Chỉ mở trang, chuyển trang, đổi bộ
  lọc xem. Trình duyệt cloud, chạy tuần tự, một tab.
- **Mục đích:** đo thời gian chuyển trang thật sau khi Q304 tăng tốc hàm quyền
  (my_permissions), để biết trang nào còn chậm và chậm ở khâu nào. Chỉ ghi số đo
  được; không suy đoán nguyên nhân.

## 0. Ghi chú môi trường

| Hạng mục | Nội dung |
| --- | ---- |
| Giờ bắt đầu | 09:22 (+07) 30/11/2026 |
| Giờ kết thúc | 09:51 (+07) 30/11/2026 |
| Loại mạng | Không biết (trình duyệt cloud, không đo được) |
| Cách đo đã dùng | **Cách B cho TẤT CẢ các số đo.** Đã thử cách A trước nhưng trình duyệt cloud KHÔNG chạy được JavaScript trên trang (không có eval trang) và không có bảng network — nên ttfb/dcl/load và yêu cầu mạng "_rsc"/Supabase đều "không đo được", không phải 0. Mốc thời gian của công cụ chỉ hiển thị tới từng phút nên các số giây là ước lượng theo số lượt quan sát (nội dung thật đã hiện ở lần quan sát kế tiếp), độ chính xác thực tế khoảng ±1–2 giây, không đạt ±0,5 giây. Các số dưới đây ghi dạng khoảng (2–3 giây, 3–5 giây), không làm tròn đẹp. |
| Cửa sổ mobile | KHÔNG đổi được cỡ — công cụ trình duyệt không có chức năng đổi cỡ cửa sổ. Đo tiếp trên 1919×998 px; các trang /m/... hiển thị dạng cột hẹp căn giữa trên nền xám, vẫn đo được bình thường. |
| Khung chờ | Không thấy skeleton ở bất kỳ trang nào đã đo; khung chờ duy nhất là chữ "Đang tải dữ liệu…" giữa trang trắng khi tải cứng. 1 lần bắt được vùng nội dung chính trống trắng trung gian ở /procurement (trang 2, mềm lần 2). |

## 1. Bảng số đo

| STT | Trang | Tài khoản | Kiểu (mềm/cứng) | Lần 1 | Lần 2 | Lần 3 | Cách đo | Ghi chú |
| --- | ---- | ---- | ---- | ---- | ---- | ---- | ---- | ---- |
| 1 | Tổng quan (/<TEST47>) | uat.gm | cứng | 3–5 giây | 2–3 giây | 3–5 giây | B | Lần 2 nhanh nhất (nội dung hiện ngay trong ảnh sau tải lại). Không skeleton; lần 1 và 3 thấy "Đang tải dữ liệu…". |
| 2 | Thu mua → Yêu cầu mua (/procurement/pr) | uat.gm | mềm + cứng | Mềm: 2–3 / 3–5 / 2–3 giây; Cứng: 3–5 / 3–5 / 3–5 giây | — | — | B | Nội dung thật = "Danh sách yêu cầu mua", 14 dòng (đầu PR-TEST47-LE-2611-0014, 1.020.000đ). Mềm lần 2 bắt được trung gian: URL /procurement, vùng nội dung chính trống trắng (không skeleton, không chữ chờ). Cứng: thấy "Đang tải dữ liệu…"; cứng lần 3 ảnh còn chữ chờ nhưng DOM đã đủ bảng 14 dòng. |
| 3 | Thu mua → Đơn mua (/procurement/po) | uat.gm | mềm + cứng | Mềm: 2–3 / 2–3 / 2–3 giây; Cứng: 3–5 / 3–5 / 3–5 giây | — | — | B | Nội dung thật = "Danh sách đơn mua", 13 dòng (đầu PO-TEST47-LE-2611-0013, 2.940.000đ). Đường mềm: sidebar "Thu mua" → tab "Đơn mua" trong thanh điều hướng Thu mua (sidebar không có mục con Đơn mua trực tiếp). Cứng: thấy "Đang tải dữ liệu…"; cứng lần 3 ảnh còn chữ chờ nhưng DOM đã đủ bảng 13 dòng. |
| 4 | Thu mua → Chấm điểm NCC (/procurement/supplier-scores) | uat.gm | mềm + cứng | Mềm: 3–5 / 3–5 / 3–5 giây; Cứng: 2–4 / 2–3 / 2–4 giây | — | — | B | Mềm thấy chữ chờ "Đang tải điểm nhà cung cấp…", bảng 4 dòng ở lần đọc kế tiếp. Cứng lần 1 và 3: DOM đã có bảng nhưng ảnh chụp vẫn "Đang tải dữ liệu…"; cứng lần 2 không thấy khung chờ. Nội dung thật (theo agent): tiêu đề "Chấm điểm nhà cung cấp", bảng 4 dòng NCC 1–4 với điểm TB 4,4 / 4,2 / 4,4 / 4,2 — xem ghi chú "Không chắc" ở §5. |
| 5 | Thu mua → Báo giá (/procurement/quotes) | uat.gm | mềm + cứng | Mềm: 3–5 / 3–5 / 3–5 giây; Cứng: 3–5 / 2–3 / 2–4 giây | — | — | B | Nội dung thật: "Báo giá hằng ngày", ngày 30/11/2026, trạng thái trống "Chưa có báo giá nào cho ngày này." (0 dòng — trống, không phải lỗi). Mềm thấy "Đang tải báo giá…"; cứng lần 1 thấy "Đang tải dữ liệu…" toàn trang, lần 2 không thấy khung chờ, lần 3 DOM đã có nội dung nhưng ảnh vẫn "Đang tải dữ liệu…". |
| 6 | Nhận hàng → danh sách (/receiving) | uat.gm | mềm + cứng | Mềm: 3–5 / 3–5 / 2–4 giây; Cứng: 2–4 / 2–3 / 3–5 giây | — | — | B | **/receiving KHÔNG phải bảng danh sách trực tiếp mà là trang trung tâm "Nhận hàng" với 3 thẻ: "Danh sách phiếu nhận", "Phiếu trả hàng NCC", "Nhận hàng trên mobile".** Muốn xem danh sách phải bấm thêm thẻ (agent không bấm — chỉ đo đúng URL đã cho). Nội dung thật mỗi lần đo = tiêu đề "Nhận hàng" + 3 thẻ. Mềm: không thấy khung chờ/skeleton; cứng lần 1 và 3 DOM đã có 3 thẻ nhưng ảnh vẫn "Đang tải dữ liệu…". |
| 7 | Kho → Phiếu nhận (/inventory/receipts) + mở 1 GRN đã ghi sổ | uat.gm | mềm + cứng | Mềm: 6–9 / 4–6 / 4–6 giây; Cứng: 3–5 / 3–5 / 3–5 giây; Mở GRN-0022: 3–5 / 3–5 / 3–5 giây | — | — | B | Nội dung thật: "Phiếu nhận hàng", 25 phiếu, 20 dòng/trang (GRN-0022 = PO-0011, NCC Rau củ Đà Lạt, Đã ghi sổ, 29/11/2026). Mềm lần 1 chậm nhất ca đo tới lúc này (6–9 giây: qua /inventory trắng + tab Phiếu nhận bấm 2 lần). Cứng: thấy "Đang tải dữ liệu…", bảng đầy đủ ở lần đọc kế tiếp. Mở phiếu: cần bấm 2 lần vào link, không khung chờ; chi tiết GRN-0022: cải ngọt 10 kg, chấp nhận 10, QC pass, đơn giá gốc 15.000. |
| 8 | Kho → Tồn kho (/inventory/stock) | uat.gm | mềm + cứng | Mềm: 6–9 / 4–6 / 4–6 giây; Cứng: 3–5 / 3–5 / 3–5 giây | — | — | B | Nội dung thật: "Tồn kho", 46 tồn kho, 20 dòng/trang (Kho bếp ba chỉ nách 3, Kho chính T047 ba chỉ nách 41, cải ngọt 18, minibar Coca 9). Có ghi chú "Bạn chưa được cấp quyền xem giá trị tồn — chỉ hiện số lượng." Mềm lần 1: 6–9 giây (Kho 2 lần, tab Tồn kho 2 lần; qua /inventory trắng rồi tự về Phiếu lĩnh). Cứng: thấy "Đang tải dữ liệu…", bảng đầy đủ ở lần đọc kế tiếp. |
| 9 | Kho → Kiểm kê (/inventory/counts) + mở CNT-0010 | uat.gm | mềm + cứng | Mềm: 4–6 / 4–6 / 4–6 giây; Cứng: 2–3 / 3–5 / 3–5 giây; Mở CNT-0010: 3–5 / 3–5 / 3–5 giây | — | — | B | Nội dung thật: "Đợt kiểm kê", 12 đợt (CNT-0012…0001). Cứng lần 1 nhanh nhất ca đo (2–3 giây, bảng đầy đủ ngay, không bắt được khung chờ). Mở đợt: cần bấm 2 lần vào link, không khung chờ; chi tiết CNT-0010: 5 dòng đều Khớp (cải ngọt 18/18, BA CHỈ XÔNG KHÓI 10/10, cải thảo 8/8, ba chỉ nách 41/41, Bánh bèo 199/199; chênh lệch 0), "Phiếu điều chỉnh: Đã ghi điều chỉnh · Bút toán đã ghi: 0". Quay lại danh sách từ chi tiết (cả 2 lần) thấy trang trắng "Đang tải dữ liệu…" toàn trang trước khi danh sách hiện lại — không tính vào số đo mở đợt. |
| 10 | Tài chính (/finance) + tab Hóa đơn | uat.gm | mềm + cứng | Mềm: 3–5 / 3–5 / 3–5 giây; Cứng: 3–5 / 3–5 / 3–5 giây; Tab Hóa đơn: 3–5 / 3–5 / 3–5 giây | — | — | B | Nội dung thật: 4 thẻ "Còn phải trả 1.750.000đ", "Quá hạn 0đ", "Đề nghị chờ duyệt 0", "Tạm ứng chưa quyết toán 1"; bảng "Hóa đơn" ghi "0 hóa đơn". Mềm không thấy khung chờ; cứng thấy "Đang tải dữ liệu…", nội dung thật ở lần đọc kế tiếp. Tab Hóa đơn (/finance/invoices): bảng 10 dòng (đầu 0000463, 15.000đ, ĐÃ HỦY, 2026-11-29; cuối 0000001, 1.000.000đ, ĐÃ THANH TOÁN), không thấy khung chờ. |
| 11 | Nhà hàng → Bán hàng (/restaurant/sales) | uat.gm | mềm + cứng | Mềm: 5–7 / 3–5 / 5–7 giây; Cứng: 2–4 / 2–4 / 2–4 giây | — | — | B | Đường mềm 2 bước: sidebar "Nhà hàng" → /restaurant/kitchen (Bếp), rồi tab "Bán hàng" → /restaurant/sales (lần 1 và 3: 5–7 giây do 2+2 lần bấm; lần 2: 3–5 giây). Nội dung thật: khoảng 01/11–30/11/2026, "Tổng số lượng 7", "Tổng doanh thu 690.000đ", "Tổng giá vốn 0đ", "Tổng lãi gộp 0đ"; theo món 3 dòng (Tôm Chiên Giòn 3 / 435.000đ; Rau muống Xào Tỏi 3 / 255.000đ; Buffet 1 / 0đ). Cứng: nội dung thật đã có ngay, không thấy khung chờ. |
| 12 | Báo cáo (/reports): "Chất lượng nhận hàng" 01/11–30/11 + "Doanh thu F&B" | uat.gm | mềm + cứng | Danh sách — Mềm: 3–5 / 3–5 / 3–5 giây; Cứng: 3–5 / 3–5 / 3–5 giây; "Chất lượng nhận hàng": 3–5 / 3–5 / 3–5 giây; "Doanh thu F&B": 3–5 / 3–5 / 3–5 giây | — | — | B | Danh sách: 11 thẻ báo cáo. "Chất lượng nhận hàng" (/reports/receiving-quality, khoảng mặc định đã là 01/11–30/11/2026, không cần đổi bộ lọc): Tổng phiếu nhận 13, Tổng thiếu 8, Tổng lần cân lại 6, Tổng QC fail 0, Tổng phiếu trả 3; 4 NCC (Rau củ Đà Lạt 3 phiếu thiếu 4 = 13,33%; Thịt Quảng Nam 4 phiếu thiếu 4 = 10%; NCC T047 5 phiếu thiếu 0; An Phát 1 phiếu thiếu 0). "Doanh thu F&B" (/reports/fnb-revenue): Tổng Doanh thu 690.000đ, Giá vốn —, Lãi gộp —. Cả hai báo cáo: không thấy khung chờ. Cứng danh sách: thấy "Đang tải dữ liệu…". |
| 13 | Cảnh báo (/alerts) | uat.gm | mềm + cứng | Mềm: 3–5 / 3–5 / 3–5 giây; Cứng: 3–5 / 3–5 / 3–5 giây | — | — | B | Nội dung thật: "Lịch sử cảnh báo & gửi thông báo", "10 chưa xử lý"; bảng 12 dòng (3 dòng MINIBAR_CHECK_REQUESTED — Xanh, 9 dòng PERMISSION_CRITICAL_CHANGED — Đỏ), "Chưa có tin nào được gửi." Mềm không thấy khung chờ; cứng thấy "Đang tải dữ liệu…", nội dung thật ở lần đọc kế tiếp. Không bấm nút "Đánh dấu đã xử lý". |
| 14 | /m/<TEST47>/receive (danh sách chờ nhận) | uat.storekeeper (điện thoại) | cứng | 2–4 giây | 2–4 giây | 2–4 giây | B | Cửa sổ KHÔNG đổi được cỡ (1919×998 px); trang mobile hiển thị dạng cột hẹp căn giữa trên nền xám, vẫn đo được. Nội dung thật: "4 phiếu chờ nhận" (PO-0010, PO-0012, PO-0009, PO-0013), mỗi phiếu có nút "Nhận hàng". Không thấy khung chờ/skeleton. Tên mặt hàng agent đọc (cá chẽm/cá hồi/cải ngọt) xem ghi chú "Không chắc" ở §5. |
| 15 | /m/<TEST47>/count (đếm kiểm kê): mở CNT-0009 (đã hủy) — kiểm Q305 + mở một đợt đang mở nếu có | uat.storekeeper (điện thoại) | cứng | Danh sách: 2–4 / 2–4 / 2–4 giây; Mở CNT-0009: 5–8 / 3–5 / 3–5 giây | — | — | B | Cửa sổ không đổi được cỡ (như trang 14). Danh sách: "12 đợt kiểm kê" (0012 ĐÃ HỦY, 0011/0010 ĐÃ ĐIỀU CHỈNH, 0009 ĐÃ HỦY, 0008/0007 CHỜ DUYỆT, 0006/0005 ĐÃ ĐIỀU CHỈNH, 0004/0003 ĐÃ HỦY, 0002/0001 CHỜ DUYỆT) — khớp trạng thái đã biết. **Q305 ĐÃ CÓ HIỆU LỰC trên mobile: mở CNT-0009 cả 3 lần đều hiện "Lý do hủy: [GIẢ LẬP-Muse] 29/11 lần 4 — hủy vì chọn sai cặp người đếm, mở lại với chef + storekeeper" (nguyên văn, khớp đúng lý do lúc hủy).** Mở đợt lần 1 cần bấm 3 lần (5–8 giây gộp bấm lại; tính từ lần bấm cuối: 2–4 giây); lần 2–3 cần bấm 2 lần (3–5 giây). Không thấy khung chờ. **Đợt đang mở: không có** — cả 12 đợt chỉ có ĐÃ HỦY (4), ĐÃ ĐIỀU CHỈNH (4), CHỜ DUYỆT (4). Tên 5 mặt hàng agent đọc ở chi tiết CNT-0009 xem ghi chú "Không chắc" ở §5. |

## 2. Xếp hạng 5 trang chậm nhất (theo số đo lần "ấm" 2–3)

Xếp theo đầu trên của khoảng ấm (lần 2–3). Tất cả đều là chuyển mềm qua sidebar/tab
— tải cứng không có trang nào vượt quá 3–5 giây ở lần ấm.

| Hạng | Trang | Kiểu | Lần ấm (2–3) | Lần 1 (lạnh) |
| --- | ---- | ---- | ---- | ---- |
| 1 | 11. Nhà hàng → Bán hàng | mềm (2 bước: Nhà hàng → Bếp, rồi tab Bán hàng) | 3–5 giây (lần 2), **5–7 giây (lần 3)** | 5–7 giây |
| 2 | 7. Kho → Phiếu nhận | mềm | 4–6 / 4–6 giây | 6–9 giây |
| 3 | 8. Kho → Tồn kho | mềm | 4–6 / 4–6 giây | 6–9 giây |
| 4 | 9. Kho → Kiểm kê | mềm | 4–6 / 4–6 giây | 4–6 giây |
| 5 | 15. Mở CNT-0009 trên mobile | mềm (bấm vào đợt từ danh sách /m/.../count) | 3–5 / 3–5 giây | 5–8 giây (gộp 3 lần bấm) |

Các trang còn lại ở lần ấm đều trong khoảng 2–5 giây (mềm 2–3 hoặc 3–5 giây;
cứng 2–3, 2–4 hoặc 3–5 giây). Lần lạnh chậm nhất toàn ca đo: trang 7 và 8 mềm
(6–9 giây), rồi trang 15 mở CNT-0009 lần 1 (5–8 giây, gộp 3 lần bấm) và trang 11
mềm lần 1 (5–7 giây).

## 3. Chi tiết top 5 chậm nhất

- **Số yêu cầu mạng và yêu cầu chậm nhất: không đo được** — cách A (JavaScript +
  bảng network) không chạy được trên trình duyệt cloud, nên không có số ttfb/dcl/
  load và không quan sát được yêu cầu "_rsc" hay POST tới Supabase ở bất kỳ trang
  nào. Không ghi số thay thế.
- **Khung chờ trước khi có nội dung:** không trang nào trong top 5 hiện skeleton
  (ô xám). Khung chờ quan sát được:
  - Trang 11 (Bán hàng): không thấy khung chờ ở cả mềm lẫn cứng — nội dung thật
    hiện ngay khi chuyển xong.
  - Trang 7, 8, 9 (mềm): không thấy khung chờ/skeleton — chỉ thấy vùng nội dung
    chính trắng trơn ở /inventory trung gian (trang 7, 8) rồi tự chuyển về tab mặc
    định "Phiếu lĩnh"; trang 9 chỉ thấy /inventory trắng ở giữa.
  - Trang 15 (mở CNT-0009): không thấy khung chờ/skeleton ở cả 3 lần mở.
  - (Để đối chiếu: tải cứng ở hầu hết các trang khác đều thấy chữ "Đang tải dữ
    liệu…" giữa trang trắng.)
- **Điểm chung của top 5:** cả 5 đều là chuyển mềm nhiều bước (sidebar → tab đích,
  hoặc bấm vào dòng trong danh sách), và số đo đã tính gộp thời gian bấm lại khi
  link cần bấm 2 lần (trang 15 lần 1 cần tới 3 lần bấm). Tải cứng cùng trang luôn
  nhanh hơn hoặc bằng chuyển mềm ở lần ấm.

## 4. Phép đo đặc biệt S1–S3

| Phép đo | Kết quả |
| --- | ---- |
| S1. Thời gian đăng nhập (bấm "Đăng nhập" → thấy Tổng quan, uat.gm) | **3–5 giây (cách B)**, đo 1 lần 09:22–09:23. Gõ tay cả hai ô, không tự điền. Khung chờ dạng chữ "Đang tải dữ liệu…", không skeleton. Nội dung thật Tổng quan: Sáng nay 3.840.000đ, 672 mặt hàng, 8 nhà cung cấp, 14 yêu cầu chờ duyệt, 13 đơn đang giao. (Lưu ý: lúc mở site lần đầu phiên đã đăng nhập sẵn nên agent đã đăng xuất trước để đo S1 đúng 1 lần.) |
| S2. Đổi khách sạn (nếu tài khoản có >1 khách sạn) | **Không đo được — tài khoản uat.gm chỉ có 1 khách sạn.** Header chỉ hiện "Khách sạn test T047" (link về trang chính, bấm không mở bộ chọn/dropdown); menu người dùng chỉ có "Đổi mật khẩu" và "Đăng xuất", không có danh sách khách sạn. |
| S3. Nút Back từ trang chi tiết về danh sách (3 lần) | **2–4 / 2–4 / 2–4 giây (cách B)**, chi tiết GRN-0022 → danh sách Phiếu nhận (25 phiếu). Cả 3 lần danh sách hiện lại ngay trong cùng một lần gọi, KHÔNG thấy khung chờ/skeleton. (Lưu ý: mở chi tiết GRN-0022 lần nào cũng cần bấm 2 lần vào link — đã tính gộp vào thao tác mở, không ảnh hưởng số đo Back. Ngược lại với quan sát ở trang 9: quay lại danh sách từ chi tiết CNT-0010 thì thấy trang trắng "Đang tải dữ liệu…" toàn trang trước khi danh sách hiện lại.) |

## 5. Điều bất thường

- **Sidebar thường cần bấm 2 lần mới chuyển trang** (task 2, lặp lại ở cả Tổng quan, Thu mua, Nhận hàng suốt buổi đo): lần bấm đầu báo "không chuyển trang", vẫn ở trang cũ; lần bấm thứ hai mới đổi URL. Các số "mềm" đã tính gộp thời gian bấm lại. Chỉ ghi hiện tượng, không suy đoán nguyên nhân.
- **Trang 4 — nội dung bảng "Không chắc":** agent đọc bảng 4 dòng NCC 1–4 với điểm TB 4,4 / 4,2 / 4,4 / 4,2 (thang 5), khác với bảng chấm điểm đã kiểm chứng ở các ca trước (NCC-T047 75,9 B; SUP0004 65,9 C; SUP0003 58,3 D, thang 100). Số đo thời gian không bị ảnh hưởng (trang đã tải và hiện bảng), nhưng nội dung bảng chưa được kiểm chứng lại — ghi "Không chắc".
- **Trang 6 — /receiving là trang trung tâm, không phải danh sách:** xem hàng 6 trong bảng §1.
- Ảnh chụp đôi khi chậm hơn DOM (DOM đã có bảng nhưng ảnh vẫn "Đang tải dữ liệu…") và ngược lại — đã ghi rõ cả hai mỗi lần đo.
- **Bấm "Kho" từ Tổng quan vào /inventory thì vùng nội dung chính trắng trơn** (không skeleton, không chữ chờ), rồi /inventory tự chuyển về tab mặc định "Phiếu lĩnh"; phải bấm tab đích thêm lần nữa. Đây là một phần lý do số mềm trang 7–8 cao (lần 1: 6–9 giây).
- **Quay lại danh sách từ chi tiết CNT-0010** (cả 2 lần) thấy trang trắng với chữ "Đang tải dữ liệu…" toàn trang trước khi danh sách 12 đợt hiện lại (ghi ở trang 9; liên quan phép đo S3).
- **Q305 ĐÃ CÓ HIỆU LỰC trên mobile (trang 15):** chi tiết CNT-0009 đã hủy hiện "Lý do hủy: [GIẢ LẬP-Muse] 29/11 lần 4 — hủy vì chọn sai cặp người đếm, mở lại với chef + storekeeper" nguyên văn cả 3 lần mở. Lỗi L-01 ở ca trước (mobile không hiện lý do hủy) nay đã hết trên trang này.
- **Trang 14–15 — tên mặt hàng agent đọc "Không chắc":** tên mặt hàng ở danh sách chờ nhận mobile (PO-0010 "cá chẽm", PO-0012 "cá hồi", PO-0009 "cải ngọt") và ở chi tiết CNT-0009 mobile ("cải ngọt, cá chẽm, cá hồi, gà, trứng gà") chỉ khớp 1 phần với dữ kiện đã biết (PO-0013 cải ngọt khớp; PO-0010/PO-0012 theo ca trước là ba chỉ nách/cải thảo; 5 dòng KHO-T047 của CNT-0009 theo ca trước là ba chỉ nách, BA CHỈ XÔNG KHÓI, Bánh bèo, cải ngọt, cải thảo). Số đo thời gian không bị ảnh hưởng (trang đã tải và hiện đủ dòng), nhưng tên mặt hàng chưa được kiểm chứng lại — ghi "Không chắc". Riêng dòng "Lý do hủy" ở trang 15 khớp nguyên văn lý do đã biết nên được coi là tin cậy.
