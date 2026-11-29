# Báo cáo kiểm thử — ERP_hotel (K6 form tạo tài khoản + O-03 kiểm kê luân phiên có biến động)

- **Thời gian:** 29/11/2026 22:46 → 23:20 (giờ Asia/Ho_Chi_Minh)
- **Phạm vi:** chỉ khách sạn TEST47 (`b0000000-0000-4000-8000-000000000002`), site Production
  <https://erp-hotelhoian.vercel.app> (main `cff8368` — Q302 đã gộp: hiện lý do miễn ảnh
  cho người duyệt trên phiếu hủy và phiếu trả NCC; Q294: AGENTS.md ghi đúng thư viện form
  thực tế). Tuyệt đối không đụng khách sạn Son Hoi An Boutique Hotel & Spa. Không đóng kỳ
  kế toán, không đổi cấu hình/tài khoản/PIN/phân quyền/quy tắc duyệt. Chỉ test qua giao
  diện web (trình duyệt cloud, chạy tuần tự), bằng tài khoản UAT/TEST.
- **Mục đích:** kiểm K6 (form tạo tài khoản — R-02, Q300c: mẫu vai trò thay thế không
  cộng dồn) và O-03 (kiểm kê luân phiên so số đếm với số sổ lúc mở CỘNG biến động đã ghi
  sổ trong lúc đếm).
- **Người chạy:** Muse. Mọi chứng từ tạo trong ca đều mang ghi chú/lý do
  `[GIẢ LẬP-Muse] 29/11 lần 4` nếu form có ô.
- **Tài liệu tham chiếu:** `docs/go-live/muse-report-retest-q300-gj.md` (ca 4),
  `docs/go-live/muse-report-retest-fixes.md` (ca 3).

## 1. Bảng tóm tắt

| Mục | Nội dung | Kết quả |
| --- | -------- | ------- |
| K6.1 | Form tạo tài khoản: mẫu mặc định + ô đang tích | Không kiểm được — chờ Duy đăng nhập admin |
| K6.2 | Chọn mẫu "Thủ kho": chỉ còn storekeeper tích | Không kiểm được — chờ Duy đăng nhập admin |
| K6.3 | Tick tay thêm receiver, chọn mẫu "Thu mua": giữ tick tay + cộng mẫu mới | Không kiểm được — chờ Duy đăng nhập admin |
| K6.4 | Chọn lại mẫu "Thủ kho" sau khi tick tay | Không kiểm được — chờ Duy đăng nhập admin |
| K6.5 | Rời trang không lưu, không có tài khoản mới | Không kiểm được — chờ Duy đăng nhập admin |
| O0 | Tồn NVL0561/NVL0388 Kho chính T047 trước khi mở đợt | Đạt — NVL0561 = 200, NVL0388 = 41 kg (S = 200) |
| O1 | Mở đợt luân phiên chỉ NVL0561 | Đạt — đợt CNT-...-0010 (chef + storekeeper, cycle, kho T047) ĐANG MỞ; đợt 0009 sai cặp đếm đã hủy; form không có chọn mặt hàng (đợt bao toàn kho 5 dòng) và không có ô ghi chú |
| O2 | Xuất mục đích 1 cái NVL0561 trong lúc đếm, ghi sổ | Đạt — PIS-...-0005 ĐÃ GHI SỔ ~22:54; tồn NVL0561 200→199, NVL0388 41 không đổi |
| O3 | 2 người đếm (chef + storekeeper) đếm 199 | Đạt — chef 5/5 (41/10/199/18/8), storekeeper 5/5 cùng số; màn đếm mù, không hiện số sổ/chênh lệch |
| O4 | Nộp đợt (2 PIN) → CHỜ DUYỆT | Đạt — nộp ngay lần đầu, thông báo "Đã nộp đợt kiểm kê.", CHỜ DUYỆT xác nhận ở 3 nơi |
| O5 | Xem chi tiết đợt: Số sổ / Chênh lệch NVL0561 | Đạt — Số sổ NVL0561 = 199, Chênh lệch 0, "Khớp"; cả 5 dòng đều Khớp, chênh lệch 0 |
| O6 | Khóa đợt + ghi điều chỉnh (kỳ vọng 0 bút toán) | Đạt — kế toán khóa (không lý do, không PIN) → ĐÃ KHÓA; GM ghi điều chỉnh → "Đã ghi 0 bút toán điều chỉnh.", ĐÃ ĐIỀU CHỈNH |
| O7 | Tồn NVL0561 sau điều chỉnh = 199, không đổi | Đạt — 5 dòng tồn đúng kỳ vọng; thẻ kho NVL0561 khớp 199 = 199, dòng gần nhất PIS-0005, không có bút toán điều chỉnh |
| O8 | Đợt luân phiên thứ hai cho NVL0388, không biến động | Đạt — CNT-0011 (da19150d) mở 23:08, chef 5/5 + storekeeper 5/5 (41/10/199/18/8), nộp ngay lần đầu → CHỜ DUYỆT; kế toán xem: NVL0388 Số sổ 41, chênh 0, Khớp, cả 5 dòng Khớp → khóa (không lý do, không PIN) → ĐÃ KHÓA; GM ghi điều chỉnh → "Đã ghi 0 bút toán điều chỉnh." → ĐÃ ĐIỀU CHỈNH; tồn sau đó không đổi |
| O9 | Không hồi quy: CNT-0001…0008 + CNT-0006 không đổi | Đạt — đủ 11 đợt CNT-0001…0011, trạng thái đúng kỳ vọng (0010/0011 ĐÃ ĐIỀU CHỈNH, 0009 ĐÃ HỦY, 0007/0008 CHỜ DUYỆT); CNT-0006 ĐÃ ĐIỀU CHỈNH, "Bút toán đã ghi: 0" (thủ kho không xem được bảng dòng chênh lệch của 0006 — đã xác minh ở ca 3) |

## 2. Bảng O-03 (kết luận ở O5)

| Mặt hàng | Tồn khi mở đợt (S) | Biến động đã lập | Số đếm | Số sổ trên chi tiết đợt | Chênh lệch | Kết luận |
| --- | ---- | ---- | ---- | ---- | ---- | ---- |
| NVL0561 | 200 (O0) | PIS-...-0005: −1 (22:54) | 199 (cả 2 người) | **199** | **0** | **ĐÚNG (sổ hiệu chỉnh)** |
| NVL0388 (O8) | 41 (O7) | Không có | 41 (cả 2 người) | **41** | **0** | **ĐÚNG (sổ = tồn, không tự bù)** |

## 3. Tồn kho trước/sau

| Mặt hàng | O0 (trước mở đợt) | O2 (sau xuất 1) | O7 (sau điều chỉnh) | O8g (sau CNT-0011) |
| --- | ---- | ---- | ---- |
| NVL0561 (Bánh bèo, cái) — Kho chính T047 | 200 | 199 (sau PIS-0005) | 199 (sau điều chỉnh, không đổi) | 199 (sau CNT-0011, không đổi) |
| NVL0388 (ba chỉ nách, kg) — Kho chính T047 | 41 | — | 41 (sau điều chỉnh, không đổi) | 41 (sau CNT-0011, không đổi) |

## 4. Lỗi mới

### 4.1. Chuyển Claude Code

### 4.2. Cần Duy quyết

## 5. Dữ liệu giả lập trong ca (để dọn trước vận hành thật)

- CNT-TEST47-LE-2611-0009 — đợt luân phiên Kho chính T047, 29/11/2026: mở với cặp đếm sai
  (bartender + storekeeper), **ĐÃ HỦY** với lý do `[GIẢ LẬP-Muse] 29/11 lần 4 — hủy vì
  chọn sai cặp người đếm, mở lại với chef + storekeeper`. Chưa đếm dòng nào.
- CNT-TEST47-LE-2611-0010 (id `96e8132f-ee76-4317-9cea-139cf8c81e54`) — đợt luân phiên
  Kho chính T047, 29/11/2026, 2 người đếm chef + storekeeper: **ĐÃ ĐIỀU CHỈNH**, 0 bút
  toán điều chỉnh, cả 5 dòng Khớp.
- CNT-TEST47-LE-2611-0011 (id `da19150d-37fd-4023-8c40-0d5d5b2936c4`) — đợt luân phiên
  Kho chính T047, 29/11/2026, 2 người đếm chef + storekeeper: **ĐÃ ĐIỀU CHỈNH**, 0 bút
  toán điều chỉnh, cả 5 dòng Khớp.
- PIS-TEST47-LE-2611-0005 (id `3ac9c3f4-8684-4cc1-a820-aa357d773d9e`) — phiếu xuất mục
  đích, NVL0561 ×1, Kho chính T047, mục đích "Khác", TTCP T047, "Chi phí test T047",
  ghi chú `[GIẢ LẬP-Muse] 29/11 lần 4 — xuất 1 cái NVL0561 trong lúc đợt CNT-0010
  đang đếm (biến động O-03)`: **ĐÃ GHI SỔ** ~22:54, tồn NVL0561 200→199 (biến động
  có chủ đích của ca kiểm thử, không phải xuất thật).

## 6. Số liệu cuối ca

- Tồn Kho chính T047 (29/11/2026 23:19): NVL0388 41 kg, NVL0152 10 kg, NVL0561 199 cái,
  NVL0021 18 kg, NVL0240 8 kg.
- Đợt kiểm kê: CNT-0010 và CNT-0011 đều ĐÃ ĐIỀU CHỈNH với 0 bút toán; CNT-0009 ĐÃ HỦY;
  CNT-0006 giữ nguyên ĐÃ ĐIỀU CHỈNH, 0 bút toán.
- Không thay đổi số liệu nào khác trên TEST47 trong ca (không tạo PO/PR/GRN/hóa đơn/
  phiếu trả/phiếu hủy; không đóng kỳ kế toán).

## 7. Chưa kiểm được + vì sao

- K6.1–K6.5 — form tạo tài khoản: **chưa kiểm, chờ Duy đăng nhập admin**
  (dnduy@hueic.edu.vn). Tau không tự gõ mật khẩu admin; chỉ quan sát form sau khi Duy
  xác nhận đã đăng nhập. Nếu Duy không đăng nhập trong ca này thì mục này giữ nguyên
  "Không kiểm được — chờ Duy đăng nhập admin".
- Q302 (hiện lý do miễn ảnh cho người duyệt trên phiếu hủy + phiếu trả NCC) — ngoài
  phạm vi ca này, chưa kiểm lại.

## 8. Quan sát thêm (chưa kết luận là lỗi)

- O-1: form mở đợt kiểm kê **không có ô chọn mặt hàng** (đợt luôn bao toàn bộ kho —
  KHO-T047 có 5 dòng) và **không có ô ghi chú** (marker không ghi được lên đợt; chỉ
  ghi được lên phiếu xuất PIS-0005 và lý do hủy đợt 0009).
- O-2: chi tiết đợt **đã hủy không hiển thị lại lý do hủy** (CNT-0009: lý do hủy đã
  nhập lúc hủy nhưng trang chi tiết không hiện lại).
- O-3: hộp thoại xác nhận "Ghi điều chỉnh vào sổ" hiện tại chỉ ghi "Chứng từ:
  CNT-...-0010/0011" + "• Ghi điều chỉnh vào sổ" — ngắn hơn câu giải thích ở ca 3
  ("Hệ thống sẽ ghi bút toán điều chỉnh cho các dòng chênh lệch khác 0..."). Chưa
  rõ là đổi giao diện hay agent đọc thiếu; không ảnh hưởng kết quả (0 bút toán).
- O-4: sau khi bấm "Lưu số đếm" trên màn đếm, danh sách có độ trễ làm mới vài giây
  (lần đọc đầu vẫn hiện trạng thái cũ) — gặp ở cả 4 lượt đếm trong ca; đã chờ xác
  nhận từng dòng trước khi đếm dòng tiếp theo nên không ảnh hưởng số liệu.
- O-5: sau khi bấm "Khóa đợt" không ghi nhận được toast nguyên văn (chỉ thấy nút
  chuyển "Đang khóa…" rồi trạng thái đổi) — bằng chứng khóa thành công là trạng thái
  ĐÃ KHÓA sau reload. Tương tự, sau khi lưu từng dòng đếm cũng không thấy toast chữ.
- O-6: tài khoản thủ kho mở chi tiết CNT-0006 chỉ thấy "Bạn chưa được cấp quyền xem
  chênh lệch — chỉ người có quyền mới xem được biên bản." (đúng thiết kế phân quyền;
  chênh lệch 0 của CNT-0006 đã xác minh ở ca 3 bằng tài khoản kế toán).
- O-7 (độ tin cậy agent): báo cáo task O8f ghi thêm dòng mặt hàng bịa
  ("Xà phòng tắm: 40, Khăn tắm: 8, Sữa tắm: 14, Giấm ăn: 7, Dầu gội: 11") — 5 dòng
  thật của CNT-0011 là NVL0021/NVL0152/NVL0240/NVL0388/NVL0561 (đã đọc nguyên văn ở
  O8e). Chi tiết bịa này đã bỏ khỏi báo cáo; chỉ giữ kết luận 0 bút toán + ĐÃ ĐIỀU
  CHỈNH (khớp trạng thái đã xác minh ở O8e + reload).
