# Báo cáo kiểm thử qua đêm — ERP_hotel (night-sim)

- **Thời gian:** 28/11/2026 22:34 → 29/11/2026 03:29 (giờ Asia/Ho_Chi_Minh)
- **Phạm vi:** chỉ khách sạn TEST47 (`b0000000-0000-4000-8000-000000000002`), site Production
  <https://erp-hotelhoian.vercel.app> (main `8a009a5` — đã gộp Q293 UI + review).
  Tuyệt đối không đụng khách sạn Son Hoi An Boutique Hotel & Spa. Không đóng kỳ kế toán,
  không đổi cấu hình/tài khoản/PIN/phân quyền/quy tắc duyệt. Chỉ test qua giao diện web
  (trình duyệt cloud, chạy tuần tự), bằng tài khoản UAT/TEST.
- **Người chạy:** Muse (tự động qua đêm, một mình). Mọi chứng từ/báo giá tạo trong ca đều
  mang ghi chú/lý do `[GIẢ LẬP-Muse] đêm 28/11` (riêng PO thì marker nằm ở ô
  "Lý do vượt giá trần" vì form PO không có trường Ghi chú riêng).
- **Tài liệu tham chiếu:** `docs/modules/M03b-supplier-scorecard.md`,
  `docs/modules/M03c-daily-quotes.md`, `docs/go-live/muse-report-daily-quotes-ui.md`,
  `docs/go-live/muse-handoff-rerun7.md`.

## 1. Bảng tóm tắt

| Mục | Nội dung | Kết quả |
| --- | -------- | ------- |
| A1 | Q293 đã deploy + tab Báo giá theo 5 tài khoản | Đạt một phần — deploy live; thủ kho thấy cả 2 tab + nút Nhập (N-01) |
| A2 | Thu mua tạo báo giá 8 mặt hàng (3×3, 3×2, 2×1 NCC) | Đạt — 17 báo giá, thống kê tự tính khớp hết |
| A3 | Cập nhật giá + nhập sai (0/âm/quá lớn/chữ) | Đạt — giá sai đều bị chặn đúng thông báo; NCC chưa duyệt không kiểm được qua UI |
| A4 | GM chọn báo giá (đủ 3 / thiếu NCC + lý do / chọn lần 2) | Đạt |
| A5 | Tách biệt nhiệm vụ — người nhập không được tự chọn | Đạt — không tài khoản nào vừa nhập vừa chọn |
| A6 | Rút báo giá + chặn sửa báo giá của người khác / đã chọn | Đạt |
| A7 | Ngày cũ / ngày sai / ngày tương lai | Đạt một phần — ngày tương lai ra trang lỗi chết (N-02) |
| A8 | Cửa sổ hẹp ~390px | Không kiểm được — trình duyệt cloud không đổi được viewport |
| B1 | Tạo dữ liệu PO → nhận hàng cho ≥3 NCC | Đạt một phần — SUP0004 đủ 3 PO + 3 lần giao + 1 phiếu trả; SUP0003 kẹt bước 2; SUP0002 bỏ theo thiết kế |
| B2 | Đối chiếu chấm điểm NCC — tự tính vs hệ thống | Đạt — T047 (75,9) và SUP0004 (64,5) đều khớp; ngưỡng <3 đúng; S4-N1 đúng |
| B3 | Quyền xem chấm điểm theo 5 tài khoản | Đạt một phần — 4/5 xem được; thủ kho xem được là lỗi (N-01); kế toán trưởng bị chặn cửa khách sạn (N-14) |
| C1 | Kho: duyệt + xuất yêu cầu lĩnh, chuyển kho, xuất mục đích, hủy hàng | Đạt một phần — các luồng chính chạy; xác nhận nhận cần vai bếp (đã xong ở C4); hủy hàng kẹt ảnh |
| C2 | Kiểm kê: mở vòng chu kỳ, đếm, nộp, khóa, duyệt điều chỉnh | Đạt một phần — mở/đếm/nộp chạy; lưu số đếm lại không có tác dụng (N-16); khóa kẹt N-14 |
| C3 | Tài chính: hóa đơn + khớp 3 chiều + đề nghị thanh toán + hủy | Không kiểm được — chặn bởi quyền (N-14, N-17) |
| C4 | Minibar / buồng phòng / nhà hàng | Đạt một phần — xác nhận nhận REQ-0004 xong; ghi bán nhà hàng xong; minibar + bartender kẹt N-18; không tìm thấy đổi trạng thái phòng |
| C5 | Báo cáo + cảnh báo + chuông thông báo | Đạt một phần — 11 báo cáo đều tải được; huy hiệu chuông mâu thuẫn trang Cảnh báo (N-20) |
| C6 | Xuất file: PDF đơn mua, Excel kế toán | Đạt một phần — PDF tải được + nội dung đã xác minh; Excel kẹt quyền export.accounting (N-21) |
| C7 | Kiểm lại R7-N2 (sidebar thủ kho sau trang 404) | Đạt một phần — sidebar đúng 7 mục trên trang thường; trang 404 vẫn trần, không có shell (N-22) |
| C8 | Đổi 3 tài khoản trong cùng trình duyệt | Đạt — không sót tên/menu tài khoản trước |

## 2. Danh sách lỗi

Mức độ: **P0** chặn hoàn toàn, **P1** sai chức năng/quyền, **P2** khó dùng/sai dữ liệu
phụ, **P3** giao diện/nhãn. Lớp: UI / DB-RPC / quyền / dữ liệu.

### 2.1. Chuyển Claude Code (lỗi code / RPC / báo cáo)

**N-13 (P1, báo cáo) — Báo cáo Chất lượng nhận hàng đếm trùng số đặt của PO có
nhiều phiếu nhận, báo sai "thiếu 400 (58,82%)".**
- URL: Báo cáo → Chất lượng nhận hàng, kỳ 01/11–29/11/2026. Tài khoản: uat.gm.
- Hiện trạng: NCC T047 hiện 5 phiếu, 12 dòng, đặt 680, nhận 280, thiếu 400 (58,82%).
- Kỳ vọng: tổng đặt thật của 3 PO đã nhận của T047 là 280 (PO-0006 62 + PO-0005 200 +
  PO-0001 18), nhận đủ 280, thiếu 0.
- Nguyên nhân đã xác minh: PO-0005 có 3 phiếu nhận đã ghi sổ (GRN-0009, GRN-0014,
  GRN-0018); báo cáo cộng số đặt 200 của PO-0005 một lần cho mỗi phiếu
  (62 + 200×3 + 18 = 680) nhưng cộng số nhận theo hàng thật (280). Số dòng cũng
  đếm trùng (12 thay vì 10).
- Cách sửa gợi ý: tính số đặt theo dòng PO (mỗi dòng PO đếm 1 lần), không theo dòng GRN.

**N-16 (P1, luồng kiểm kê) — Lưu số đếm lại không có tác dụng; vòng CNT-0006 kẹt
ở ĐANG ĐẾM LẠI.**
- Vòng: CNT-TEST47-LE-2611-0006 (chu kỳ, Kho chính T047), người đếm TEST03 + thủ kho
  + bếp trưởng. Tài khoản thử: cả 3 người đếm.
- Hiện trạng: sau khi nộp vòng (PIN 111111/111111/444444), hệ thống báo
  "Đã nộp đợt kiểm kê. 2 dòng cần đếm lại." → ĐANG ĐẾM LẠI. Nhập đúng số
  (NVL0388 25 kg) rồi bấm "Lưu số đếm" nhưng tiến độ vẫn "Đã đếm 0/2 dòng" sau
  30 giây + tải lại trang; TEST03 hiện lỗi đỏ
  "Chứng từ đang ở trạng thái không phù hợp với thao tác này."
- Kỳ vọng: lưu được số đếm lại để vòng đi tiếp tới khóa/duyệt điều chỉnh.
- Lưu ý: vòng chu kỳ nên không đóng băng kho; tồn không đổi. Cần kiểm tra RPC/máy
  trạng thái của bước đếm lại. (Cả 2 dòng đều bị yêu cầu đếm lại dù số đếm khớp đúng
  tồn sổ — có thể do chỉ 1/3 người đếm đã đếm, hệ thống yêu cầu người đếm còn lại
  đếm độc lập; đó là hành vi cần xác nhận, không phải lỗi.)

**N-01 (P1, quyền) — Thủ kho có quyền nhập báo giá và xem toàn bộ chấm điểm NCC
(vi phạm blind-role).**
- Tài khoản: uat.storekeeper. URL: /procurement/quotes, /procurement/supplier-scores.
- Hiện trạng: thủ kho thấy cả 2 tab, thấy nút "Nhập báo giá", và LƯU ĐƯỢC báo giá
  thật (NVL0152, SUP0004, 85.000đ, 28/11). Thủ kho cũng xem được toàn bộ bảng điểm
  NCC (điểm + % + giá) ở cả 4 kỳ 30/60/90/180.
- Kỳ vọng (M03c §3, M03b §5): quote.enter chỉ thuộc thu mua; chấm điểm NCC không
  dành cho thủ kho (thủ kho không được thấy giá).
- Lưu ý: thủ kho KHÔNG có quote.select (không thấy nút Chọn ở bất kỳ dòng nào) —
  phần tách biệt nhiệm vụ vẫn đúng.

**N-02 (P2, UI) — Ngày tương lai trên trang Báo giá ra trang lỗi chết.**
- URL: /procurement/quotes?date=2026-11-29 (ngày mai). Tài khoản: uat.purchaser.
- Hiện trạng: trang "Không thể tải dữ liệu / Không tải được báo giá. Vui lòng thử
  lại."; bấm Thử lại + tải lại vẫn lỗi; không có ngày hiển thị, không có nút
  Nhập báo giá, không có lối về ngoài đổi URL tay.
- Kỳ vọng: hiện trang trống chỉ xem như ngày cũ ("Ngày cũ chỉ để xem, không nhập
  hoặc chọn được.") hoặc quay về hôm nay + thông báo rõ.
- Cách vào: ô chọn ngày (input date) cho phép chọn ngày mai.

**N-12 (P2, quyền) — Không tài khoản test nào xem được dòng phiếu nhận đã ghi sổ;
GM + chủ thiếu receiving.view.**
- Hiện trạng: GM mở danh sách phiếu nhận bị chặn
  "Bạn chưa được cấp quyền receiving.view để thực hiện thao tác này."; chủ khách sạn
  mở chi tiết GRN-0011 cũng bị chặn receiving.view, menu không có mục Nhận hàng.
  Thủ kho / TEST03 / thủ mua mở chi tiết phiếu đã ghi sổ chỉ thấy
  "Phiếu đã ghi sổ. Người nhận hàng không xem lại được phiếu này."
  Kế toán trưởng không vào được khách sạn (N-14).
- Hệ quả: bảng điểm NCC (tính từ GRN) không kiểm chứng được từ GRN gốc bằng bất kỳ
  tài khoản test nào; đường kiểm toán duy nhất còn lại là chi tiết PO.
- Cần Duy quyết trước: đây là thiết kế (chỉ người nhận/kế toán được xem lại) hay
  thiếu quyền? Nếu thiếu thì cấp receiving.view cho GM/chủ (chỉ đọc).

**N-20 (P2, UI) — Huy hiệu chuông "9 chưa xử lý" mâu thuẫn trang Cảnh báo
(cả 11 đều "Đã xử lý").**
- Hiện trạng: chuông ở góc trên hiện "Cảnh báo chưa xử lý (9)"; trang Cảnh báo ghi
  cả 11 cảnh báo đều "Đã xử lý" (2 MINIBAR_CHECK_REQUESTED 13/11 +
  9 PERMISSION_CRITICAL_CHANGED 12/11, đã gửi 08:00).
- Kỳ vọng: số huy hiệu = số cảnh báo chưa xử lý thật trên trang.
- Phụ: bấm chuông chỉ mở trang Cảnh báo (không có danh sách thả xuống, không có
  trạng thái đã đọc/chưa đọc riêng).

**N-21 (P2, quyền) — GM thiếu export.accounting; xuất Excel kế toán không kiểm được.**
- Hiện trạng: xuất Excel tại báo cáo Chất lượng nhận hàng (kỳ 11/2026 chưa đóng) bị
  chặn "Bạn chưa được cấp quyền export.accounting để thực hiện thao tác này."
  → thông báo "kỳ chưa đóng" chưa quan sát được (kiểm tra quyền chạy trước).
- Cần Duy quyết: GM có được xuất Excel kế toán không, hay chỉ kế toán trưởng?
  (Kế toán trưởng hiện không vào được khách sạn — xem N-14.)

**N-03 (P3, UI) — Danh sách báo giá chậm cập nhật sau khi lưu (1 lần).**
- Sau khi lưu báo giá thứ 3 của nhóm Gạo khách, danh sách vẫn hiện 2 dòng cho tới
  khi tải lại trang mới đủ 3 (dữ liệu lưu đúng).

**N-04 (P3, UI) — Thông báo lỗi cũ còn sót khi đổi NCC/mặt hàng trong cùng form
báo giá đang mở (1 lần).**

**N-05 (P3, UI) — Trạng thái PR/PO chậm cập nhật sau khi Gửi duyệt/Duyệt; phải tải
lại trang mới thấy trạng thái thật (gặp ở cả PR và PO).**

**N-06 (P3, UI) — Lưu nháp PO khi đơn giá tay còn trống → lỗi chung chung
"Đã xảy ra lỗi. Vui lòng thử lại; nếu lỗi tiếp diễn, hãy liên hệ quản trị viên."
thay vì báo đúng ô (dù nút Gửi duyệt đã có chú thích đúng ô).**

**N-09 (P3, UI) — Hộp thoại PIN ghi sổ GRN lúc đầu không hiện ô nhập; 6 ô số chỉ
hiện sau khi bấm nút "Ghi sổ" trong hộp thoại.**

**N-10 (P3, nhãn) — Chi tiết chấm điểm ghi "5 đơn gần nhất" nhưng bảng chỉ liệt kê
4 PO (5 lần giao = 5 GRN trên 4 PO; số 5 là số lần giao, không phải số đơn).**

**N-19 (P3, báo cáo) — Báo cáo Doanh thu F&B: tổng Giá vốn 0đ / Lãi gộp 0đ khi
foodcost NULL, trong khi dòng món hiện "—" đúng.**
- Kỳ 01/11–29/11/2026: doanh thu 290.000đ; dòng ALA-02 ×2 = 290.000đ, giá vốn "—"
  (foodcost NULL, món thiếu giá trần). Tổng nên hiện "—" khi chưa có giá vốn thay vì 0đ.

**N-22 (P3, UI) — Trang 404 không có shell (mất toàn bộ sidebar/header).**
- URL: /b0000000-0000-4000-8000-000000000002/khong-co-trang-nay. Tài khoản: thủ kho.
- Hiện trạng: 0 mục sidebar, không có header/thông tin người dùng; tải lại trang
  vẫn 0 mục; để 6 phút không chạm vẫn 0 mục; chỉ bấm "Về trang chủ" mới khôi phục
  đủ 7 mục. (Q292 đã sửa đúng số mục trên trang thường; còn lại là trang 404 trần.)

### 2.2. Cần Duy / quản trị quyết (phân quyền, dữ liệu, quyết định)

**Q-01 (chặn đường) — Vai "Tổng quản lý (gm)" của uat.gm đã hết hạn 26/11/2026;
không tài khoản test nào duyệt được bước 2 "Tổng quản lý".**
- Hồ sơ uat.gm: vai gm tại TEST47 có "ĐẾN NGÀY 2026-11-26" (đã hết hạn); vai
  "Quản lý (sm_manager)" từ 13/11 không hết hạn nên vẫn duyệt được bước 1.
- Hậu quả: PO-0008 (SUP0004, NVL0152 giá tay) + PO-0011/0012/0013 (SUP0003, rau củ
  giá tay) kẹt CHỜ DUYỆT ở bước 2 — GM thử 3 lần và chủ khách sạn thử 1 lần đều bị
  "Bạn không phải người duyệt được giao cho bước này." Nút Duyệt/Từ chối của bước 2
  vẫn hiện với GM (bấm mới bị chặn) — hiển thị nút không đồng nghĩa có quyền duyệt.
- Cần làm: gia hạn vai gm cho uat.gm (hoặc gán vai gm cho một tài khoản test khác).
  Tau không tự đổi phân quyền.

**Q-02 (chặn đường) — 4 tài khoản test không có quyền truy cập khách sạn TEST47.**
- uat.chief_accountant (xác nhận 3 lần, B3/C2/C3), uat.receiver (đã biết từ trước),
  uat.hk_attendant (C4), uat.bartender (C4) — đều đăng nhập thành công nhưng bị
  "Bạn chưa được phân quyền khách sạn". Mâu thuẫn: N1 (22:35) ghi kế toán trưởng thấy
  cả 2 tab Báo giá/Chấm điểm — có thể quyền bị thu hồi sau 22:35, hoặc N1 đọc nhầm;
  cần đối chiếu lại phân quyền.
- Hậu quả: không khóa được vòng kiểm kê CNT-0006, không tạo/khớp/duyệt hóa đơn,
  không test được minibar (hk_attendant) và nhà hàng (bartender).
- Tài khoản còn vào được TEST47: gm, purchaser, storekeeper, owner, chef,
  front_desk, hk_supervisor, TEST03. Có thể một loạt phân quyền hết hạn 26/11
  (như vai gm) — cần kiểm tra và gán lại.

**Q-03 — Thủ kho thiếu receiving.perform (N-07, P1).**
- uat.storekeeper mở trang nhận hàng mobile bị chặn
  "Bạn chưa được cấp quyền receiving.perform để thực hiện thao tác này." (4 lần,
  kể cả đăng nhập lại). Trái docs/04-SECURITY-RLS.md (Thủ kho có receiving.perform)
  và ma trận M9. Nghi do gán vai hết hạn (như vai gm) — chưa xác minh được ngày hết
  hạn của thủ kho qua UI (menu tài khoản không hiện vai/ngày; /admin/users bị chặn
  với thủ kho). Hiện chỉ TEST03 nhận được hàng.

**Q-04 — PO-0002 vẫn CHỜ DUYỆT ở bước 1 (Quản lý) từ 16/11/2026 — Duy chưa quyết.**
- PO-TEST47-LE-2611-0002, NVL0388 10 kg × 100.000 + NVL0561 8 × 5.000 = 1.040.000đ,
  do uat.storekeeper gửi duyệt. Bảng điểm vẫn tính nó là "Chưa nhận".

**Q-05 — Dòng PO vượt giá trần không tạo được qua UI (quan sát, cần quyết).**
- Danh mục "Hợp đồng & Giá trần" toàn hệ thống chỉ có 2 dòng: NVL0388 100.000đ/kg
  (11/10/2026–10/11/2027) và NVL0561 5.000đ/cái; không có hợp đồng khung nào.
  Ô đơn giá của mặt hàng có trần bị KHÓA theo trần → tiêu chí giá của bảng điểm hiện
  chỉ có thể là 100% hoặc null, không bao giờ có dòng vượt trần để kiểm.
  Cần quyết: có bổ sung giá trần/hợp đồng để kiểm tiêu chí giá không, hay chấp nhận?

**Q-06 — Ai được xem phiếu trả NCC / phiếu nhận đã ghi sổ (N-12) — xem mục 2.1.**

**Q-07 — Món ăn thiếu foodcost → báo cáo F&B hiện giá vốn 0đ (N-19) — xem mục 2.1.
Cần quyết có bổ sung giá trần/công thức món ALA-02 không.**

### 2.3. Đã đóng trong ca (không còn là lỗi)
- **N-11 (ô chọn kỳ) — KHÔNG PHẢI LỖI.** Ô chọn kỳ hoạt động: chọn "30 ngày" thì
  trang tải lại, URL ?days=30, ô hiện 30 ngày (kiểm 2 lần: thủ kho + GM). Số T047
  giống hệt ở 30/90 ngày là đúng (mọi giao hàng đều trong 30 ngày). Quan sát ở B2a
  là do agent chưa bấm đúng.
- **S4-N1 — ĐÃ XÁC MINH ĐÃ SỬA.** Link tên NCC mang ?days= sang trang chi tiết ở
  cả 4 kỳ 30/60/90/180; nút "Về bảng điểm" giữ ?days=.
- **Xác nhận nhận REQ-0004 — KHÔNG PHẢI LỖI.** Nút "Xác nhận nhận hàng" có hiện
  với bếp trưởng (bộ phận yêu cầu); C1 chỉ thử sai vai (thủ kho/TEST03/GM).

## 3. Đối chiếu chấm điểm NCC — tự tính vs hệ thống (B2)

Công thức M03b: Đúng hạn 30% + Đủ SL 25% + Chất lượng 30% + Giá 15%; <3 lần giao
thì không có điểm tổng (các tiêu chí % vẫn hiện). Kỳ mặc định 90 ngày.

### 3.1. NCC T047 (dữ liệu cũ, 5 lần giao)

| Tiêu chí | Tự tính | Hệ thống | Khớp |
| -------- | ------- | -------- | ---- |
| Số lần giao | 5 GRN đã ghi sổ (PO-0006: GRN-0011; PO-0005: GRN-0009/0014/0018; PO-0001: GRN-0016) | 5 | ✓ |
| Đúng hạn | 1/5 = 20,0% (chỉ GRN-0011 nhận 14/11 ≤ hẹn 14/11; còn lại trễ) | 20,0% | ✓ |
| Đủ SL | Mọi dòng đều nhận đủ → 100,0% | 100,0% | ✓ |
| Chất lượng | Lỗi 10.000đ (2 × NVL0561 × 5.000đ, hàng hỏng PO-0005) / giá trị nhận 3.220.000đ (1.180.000 + 1.000.000 + 1.040.000) = 0,31% → 99,69% ≈ 99,7% | 99,7% | ✓ |
| Giá | 0 dòng vượt trần trong 5 dòng có trần (PO-0001 ×2, PO-0005 ×1, PO-0002 ×2 — PO-0002 chưa nhận vẫn tính) → 100,0% | 100,0% | ✓ |
| **Điểm tổng** | 0,30×20 + 0,25×100 + 0,30×99,7 + 0,15×100 = **75,91 ≈ 75,9** | **75,9** | ✓ |
| Hạng | B (75–89,9) — Khá | B — Khá | ✓ |

Lưu ý: lỗi 10.000đ vừa khớp 2 cái hỏng trên GRN-0014, vừa khớp phiếu trả SRT-0002
(NVL0561 ×2, 10.000đ, "Chờ xác nhận"). Theo M03b, phiếu trả chưa xác nhận không được
đếm — nên lỗi này phải đến từ số lượng hỏng trên dòng GRN. Chi tiết GRN đã ghi sổ
không xem được qua UI nên chưa phân biệt chắc chắn được; cần Claude đối chiếu DB
nếu cần. Đủ SL 100,0% của T047 cũng chỉ khớp công thức "số lượng tốt" nếu 2 cái hỏng
đó được ghi qua phiếu trả (rejected_qty = 0 trên dòng GRN) — xem ghi chú ở mục 6.

### 3.2. NCC Thịt Mẫu Sạch Quảng Nam — SUP0004 (dữ liệu mới trong ca, 3 lần giao)

| Tiêu chí | Tự tính | Hệ thống | Khớp |
| -------- | ------- | -------- | ---- |
| Số lần giao | 3 GRN đã ghi sổ (GRN-0019 PO-0007, GRN-0020 PO-0010, GRN-0021 PO-0009) | 3 | ✓ |
| Đúng hạn | 0/3 = 0,0% (cả 3 đều nhận 29/11, hẹn 27–28/11) | 0,0% | ✓ |
| Đủ SL | Theo số lượng TỐT (đã trừ hỏng): (10 + 8 + 8)/30 = 26/30 = 86,7% | 86,7% | ✓ |
| Chất lượng | Lỗi 200.000đ (2 kg hỏng × 100.000đ, GRN-0021) / giá trị nhận 2.800.000đ (1.000.000 + 800.000 + 1.000.000) = 7,14% → 92,857% ≈ 92,9% | 92,9% | ✓ |
| Giá | 3/3 dòng có trần, 0 vượt → 100,0% | 100,0% | ✓ |
| **Điểm tổng** | 0,30×0 + 0,25×86,7 + 0,30×92,9 + 0,15×100 = **64,545 ≈ 64,5** | **64,5** | ✓ |
| Hạng | C (60–74,9) — Cần theo dõi | C — Cần theo dõi | ✓ |

Kết luận quan trọng từ SUP0004:
- "Đủ SL" tính theo **số lượng tốt** (đã trừ hàng hỏng), không phải số nhận gộp
  (nếu tính gộp sẽ là 93,3%, sai với hệ thống).
- Phiếu trả SRT-0004 (chưa xác nhận) KHÔNG bị đếm trùng vào lỗi chất lượng
  (nếu đếm trùng thì chất lượng chỉ còn 85,7%) — đúng M03b.
- Trước khi đủ 3 lần giao, SUP0004 hiện "Chưa đủ dữ liệu" dù 4 tiêu chí % vẫn hiện
  (đã kiểm ở B2a với 1 lần giao) — ngưỡng <3 hoạt động đúng.

### 3.3. Ngưỡng và kỳ
- SUP0001 (1 lần giao) và SUP0003 (0 lần giao): "Chưa đủ dữ liệu" — đúng.
- Số T047 giống hệt ở kỳ 30/60/90/180 — đúng (mọi giao hàng đều trong 30 ngày).
- Ghi chú trên trang chi tiết: "Đúng hạn tính theo ngày nhận ghi sổ thực tế, trừ
  những lần giao đã xác nhận lùi lịch và ngày lễ được phép lùi 1 ngày." — quy tắc
  ngoại lệ lùi lịch/ngày lễ này chưa có trong tóm tắt M03b của ca trước; hand-calc
  ở trên dùng quy tắc đơn giản (ngày nhận ≤ ngày hẹn) và vẫn khớp vì không có lần
  giao nào thuộc diện ngoại lệ trong dữ liệu kiểm.

## 4. Dữ liệu giả lập đã tạo trong ca (để dọn sau)

Tất cả đều mang `[GIẢ LẬP-Muse] đêm 28/11` trong Ghi chú/Lý do (PO: ô "Lý do vượt
giá trần"). Chỉ tạo trên TEST47.

### 4.1. Báo giá hằng ngày 28/11/2026 — 19 báo giá (18 thu mua + 1 thủ kho)
| Mặt hàng | NCC — giá (đ) | Trạng thái cuối |
| -------- | ------------- | -------------- |
| Gạo khách NVL0045 | SUP0001 19.800 (đã cập nhật từ 19.500), SUP0003 20.000, SUP0014 21.000 | SUP0001 **Đã chọn** (không lý do); 2 còn lại Đang mở, mất nút Chọn |
| Coca-Cola MB-COCA | SUP0005 9.500, SUP0006 10.000, SUP0001 10.800 | SUP0006 **Đã rút** (GM rút); 2 còn lại Đang mở |
| Bàn chải AMN-BANCHAI | SUP0009 14.500, SUP0007 15.000, SUP0008 16.200 | Đang mở |
| Diet Coke MB-DIETCOKE | SUP0005 12.000, SUP0006 13.500 | SUP0005 **Đã chọn** (lý do: chỉ có 2 NCC) |
| Sprite MB-SPRITE | SUP0005 11.000, SUP0001 12.500 | Đang mở |
| Lavie MB-LAVIE | SUP0005 8.000, SUP0006 9.000 | Đang mở |
| Trà cozy AMN-TRA-COZY | SUP0001 25.000 | **Đã chọn** (lý do: chỉ có 1 NCC) |
| Xà phòng cục AMN-XAPHONG | SUP0009 18.000 | Đang mở |
| Ba chỉ nách NVL0388 | SUP0004 100.000 | **Đã rút** (thu mua rút) |
| BA CHỈ XÔNG KHÓI NVL0152 | SUP0004 85.000 (thủ kho nhập) | Đang mở |

Tổng: tạo 19, đã chọn 3, đã rút 2, đang mở 14.

### 4.2. Yêu cầu mua + đơn mua (28/11/2026, người tạo uat.purchaser)
| PR | PO | NCC / mặt hàng / giá | Trạng thái cuối |
| -- | -- | --------------------- | -------------- |
| PR-0008 | PO-0007 | SUP0004 / NVL0388 10 kg @100.000 (trần) / 1.000.000đ, hẹn 28/11 | ĐÃ NHẬN (GRN-0019, 29/11) |
| PR-0009 | PO-0008 | SUP0004 / NVL0152 10 kg @85.000 (tay) / 850.000đ, hẹn 27/11 | CHỜ DUYỆT bước 2 "Tổng quản lý" (kẹt Q-01) |
| PR-0010 | PO-0009 | SUP0004 / NVL0388 10 kg @100.000 (trần) / 1.000.000đ, hẹn 28/11 | ĐÃ NHẬN (GRN-0021, 29/11; hỏng 2 kg) |
| PR-0011 | PO-0010 | SUP0004 / NVL0388 10 kg @100.000 (trần) / 1.000.000đ, hẹn 27/11 | ĐÃ GỬI, nhận thiếu 8/10 (GRN-0020, 29/11; còn thiếu 2 kg) |
| PR-0012 | PO-0011 | SUP0003 / NVL0021 Cải ngọt 10 kg @15.000 (tay) / 150.000đ, hẹn 28/11 | CHỜ DUYỆT bước 2 (kẹt Q-01) |
| PR-0013 | PO-0012 | SUP0003 / NVL0240 Cải thảo 10 kg @15.000 (tay) / 150.000đ, hẹn 27/11 | CHỜ DUYỆT bước 2 (kẹt Q-01) |
| PR-0014 | PO-0013 | SUP0003 / NVL0021 Cải ngọt 10 kg @15.000 (tay) / 150.000đ, hẹn 28/11 | CHỜ DUYỆT bước 2 (kẹt Q-01) |

Lưu ý: giá 15.000đ/kg rau củ do agent tự nhập (không có giá trần/căn cứ trên hệ
thống) — dữ liệu giả lập. Tất cả PR đều đã duyệt 1 bước (Quản lý). Cả 3 PO đã duyệt
đều đã bấm "Gửi cho nhà cung cấp".

### 4.3. Phiếu nhận + phiếu trả (người nhận TEST03, ghi sổ PIN 111111)
| Phiếu | PO / NCC | Nội dung | Trạng thái |
| ----- | -------- | -------- | ---------- |
| GRN-0019 | PO-0007 / SUP0004 | NVL0388 10 kg, hỏng 0, nhận 29/11 | Đã ghi sổ |
| GRN-0020 | PO-0010 / SUP0004 | NVL0388 8/10 kg, hỏng 0, cân lại lần 2, nhận 29/11 | Đã ghi sổ |
| GRN-0021 | PO-0009 / SUP0004 | NVL0388 10 kg, HỎNG 2 kg, cân lại lần 2, nhận 29/11 | Đã ghi sổ |
| SRT-0004 | từ GRN-0021 / SUP0004 | NVL0388 ×2 kg hỏng (hệ thống tự lập) | Chờ xác nhận |

### 4.4. Kho / kiểm kê / F&B (29/11/2026)
| Chứng từ | Nội dung | Trạng thái cuối |
| -------- | -------- | -------------- |
| TRF-0012 | NVL0561 5 cái, Kho chính → Kho bếp (thủ kho) | ĐÃ NHẬN (5/5) |
| PIS-0003 | NVL0388 1 kg, mục đích "Khác" (thủ kho) | ĐÃ GHI SỔ, −100.000đ |
| WST-0002 | NVL0561 1 cái (thủ kho) | NHÁP — kẹt vì thiếu ảnh minh chứng |
| CNT-0006 | Vòng kiểm kê chu kỳ, Kho chính, 2 mặt hàng (thủ kho mở) | ĐANG ĐẾM LẠI — kẹt (N-16) |
| Ghi bán nhà hàng | ALA-02 Tôm Chiên Giòn ×1 @145.000đ (chef, nguồn "Ghi tay") | Đã ghi (doanh thu F&B kỳ 09–29/11 lên 290.000đ) |

Chứng từ có sẵn đã dịch chuyển trong ca (không phải tạo mới — chỉ ghi để đối chiếu
khi dọn): REQ-0004 (bếp, NVL0388 1 kg) CHỜ DUYỆT → ĐÃ DUYỆT (GM) → ĐÃ XUẤT
(thủ kho) → ĐÃ NHẬN (bếp trưởng xác nhận, C4).

## 5. Số liệu cuối ca (03:29, 29/11/2026)

- **Tồn kho:** Kho chính T047 — NVL0388 **41 kg** (đầu ca 17 kg), NVL0561 **203 cái**
  (đầu ca 208 cái). Kho bếp — NVL0388 **3 kg**, NVL0561 **5 cái**. Kho trung chuyển —
  NVL0388 **0 kg**. Đối chiếu NVL0388 Kho chính:
  17 +10 (GRN-0019) −1 (REQ-0004) −1 (PIS-0003) +8 (GRN-0020) +8 (GRN-0021) = 41 ✓.
  2 kg hỏng của GRN-0021 không vào tồn (đúng thiết kế).
- **Phiếu nhận:** tổng 21 phiếu (đầu ca 18; +1 GRN-0019 trong B1b3; +2 GRN-0020/0021
  trong B1b4 thử lại; GRN-0017 vẫn là nháp 0 dòng của PO-0005).
- **Đơn mua:** PO-0007/0009 đã nhận đủ; PO-0010 đã nhận 8/10, còn thiếu 2 kg, vẫn
  trong danh sách chờ nhận; PO-0008/0011/0012/0013 kẹt CHỜ DUYỆT bước 2;
  PO-0002 (cũ) vẫn CHỜ DUYỆT bước 1 từ 16/11.
- **Bảng điểm:** T047 75,9 (B); SUP0004 64,5 (C); SUP0001 + SUP0003 "Chưa đủ dữ liệu".
- **Vòng kiểm kê:** CNT-0006 kẹt ĐANG ĐẾM LẠI; không có điều chỉnh tồn nào được ghi.
- **Hóa đơn:** không tạo được hóa đơn mới nào (N-17); danh sách vẫn 3 hóa đơn cũ
  (0000124 ĐÃ KHỚP 990.000đ, 0000123 ĐÃ HỦY, 0000001 ĐÃ THANH TOÁN).
- **Minibar:** không thay đổi (MB-0001 đã thu 140.000đ; MB-0002 đã kiểm 0đ).

## 6. Chưa kiểm được + vì sao

| Mục | Lý do |
| --- | --- |
| A8 (390px) | Trình duyệt cloud không đổi được viewport (không DevTools, không resize). Cần máy thật hoặc môi trường đổi được viewport. |
| NCC chưa duyệt (A3) | Ô chọn NCC chỉ liệt kê 17 NCC đang hoạt động, không có nhãn trạng thái — không tạo được trường hợp NCC chưa duyệt qua UI. |
| Khóa vòng kiểm kê + duyệt điều chỉnh (C2) | Kế toán trưởng không vào được khách sạn (N-14); vòng CNT-0006 kẹt ở đếm lại (N-16). |
| Toàn bộ C3 (hóa đơn/khớp/thanh toán/hủy) | Kế toán trưởng bị chặn cửa (N-14); thủ mua + GM thiếu quyền quản lý hóa đơn (N-17). |
| Minibar tiêu thụ/bổ sung (C4) | hk_attendant không vào được khách sạn (N-18). |
| Đổi trạng thái phòng (C4) | Không tìm thấy chức năng ở hk_supervisor lẫn front_desk (có thể nằm ở màn khác như ca xe đẩy — chưa kiểm). |
| Màn POS tạo đơn nhà hàng (C4) | Chỉ thấy form "Ghi bán" tay theo món, không sinh số đơn; chưa tìm thấy màn POS có số đơn (có thể không có). |
| Thông báo "kỳ chưa đóng" khi xuất Excel (C6) | GM thiếu export.accounting nên kiểm tra quyền chạy trước (N-21); chưa quan sát được thông báo kỳ. |
| Xác nhận phiếu trả SRT-0004 | Chỉ làm được trên màn hình mobile hiện trường; chưa đổi trạng thái (vẫn "Chờ xác nhận"). |
| Hủy hàng WST-0002 (C1) | Form không có trường ảnh, chi tiết chặn gửi duyệt vì thiếu ảnh; trình duyệt cloud không có camera, không có đường miễn ảnh như nhận hàng (Q274/Q278). |
| Trạng thái SRT-0002 (cũ, từ GRN-0014) | Vẫn "Chờ xác nhận" theo lần đọc gần nhất (16/11); không đọc lại được trong ca này (danh sách trả NCC ở /receiving/returns, GM không có receiving.view). |

## 7. Quan sát khác (không phải lỗi, ghi để đối chiếu)

- Sau đăng nhập, trang "/" thoáng qua trắng hoặc "Đang tải dữ liệu…" ở nhiều tài
  khoản (GM, kế toán, thủ kho, chủ, purchaser, storekeeper) — trang chủ vẫn tải được
  sau đó (chủ kẹt lâu hơn, phải gõ thẳng URL Tổng quan).
- Dòng "Chưa có yêu cầu mua hàng cho ngày này." xuất hiện thêm trên trang Báo giá
  ngày cũ (27/11) — chưa rõ nguồn, chưa kết luận.
- Mục "Đơn mua chờ nhận" ở trung tâm Nhận hàng desktop tải không ổn định (hiện 1 lần
  liệt kê PO-0010/0007 rồi biến mất, không có link bấm).
- Ô ngày trên form PR lúc gõ 27/11 ban đầu hiện 26/11 rồi sửa lại được trước khi lưu
  (nghi quirk parse ngày theo múi giờ — chưa kết luận).
- Cột ngày trên danh sách PO là ngày đặt, không phải ngày dự kiến nhận.
- Đơn vị "cai"/"goi" không dấu là dữ liệu gốc của hệ thống (seed), không phải lỗi nhập.
- Cột ngày trên danh sách phiếu nhận của GRN-0019 hiện 28/11 trong khi ghi sổ 29/11
  (cột này có thể là ngày hẹn giao, không phải ngày nhận; bảng điểm vẫn tính đúng
  hạn 0% theo ngày nhận 29/11 nên không mâu thuẫn).
- Lịch sử xuất PDF: PO-0010 có 3 lượt ghi lúc 03:10 cho 1 lần tải (có thể ghi trùng).
- Nội dung PDF đơn mua đã xác minh bằng pdftotext (đúng số đơn, NCC, MST 0900000004,
  dòng hàng, tổng tiền, lịch sử duyệt, ghi chú giả lập); logo trên PDF chưa xác minh
  trực quan (trích xuất text không thấy logo).
- Màn Minibar của hk_supervisor ẩn tồn phòng vì thiếu stock.view_qty (liên quan R4-N3
  đang mở); trang Tồn kho của GM cũng không hiện cột giá trị ("Bạn chưa được cấp
  quyền xem giá trị tồn — chỉ hiện số lượng.").
- Trang Báo giá báo lỗi "Không thể tải dữ liệu báo giá" với thủ kho 1 lần ở C7
  (không thử lại; trước đó thủ kho đã lưu báo giá thành công).
- **Độ tin cậy của ca kiểm:** 3 lần agent đọc sai/bịa chi tiết (N5 bước 1: giá NCC
  không tồn tại; N7: ví dụ mặt hàng không khớp; N8: ô tìm kiếm/bộ lọc/phân trang
  không có trong code) — cả 3 đều đã bị bắt bằng đối chiếu danh sách kỳ vọng (N5b),
  đối chiếu code (N8), hoặc bỏ qua phần bịa giữ lại phần khớp logic (N7). Mọi số liệu
  trong báo cáo này đều đã đối chiếu chéo (danh sách kỳ vọng / code / tính tay /
  đọc lại bằng tài khoản khác) trước khi ghi.

## 8. Top 5 việc tiếp theo đề xuất cho Claude Code

1. **N-13** — Sửa báo cáo Chất lượng nhận hàng: tính số đặt theo dòng PO (mỗi dòng
   PO đếm 1 lần), không theo dòng GRN. Ảnh hưởng quyết định mua hàng (báo sai thiếu
   58,82% cho NCC thực tế nhận đủ).
2. **N-16** — Sửa bước đếm lại kiểm kê (CNT-0006 đang kẹt ĐANG ĐẾM LẠI): kiểm tra
   RPC/máy trạng thái của thao tác lưu số đếm lại.
3. **N-01** — Thu hồi quote.enter của thủ kho + ẩn tab Báo giá/Chấm điểm NCC với
   thủ kho (blind-role: thủ kho không được thấy giá).
4. **N-02** — Ngày tương lai trên trang Báo giá: hiện trang trống chỉ xem (như ngày
   cũ) thay vì trang lỗi chết.
5. **N-12** — Quyết định + triển khai quyền xem phiếu nhận đã ghi sổ cho GM/chủ
   (hoặc màn kiểm toán chỉ đọc): hiện không ai kiểm chứng được GRN đứng sau bảng điểm.

---

*Hết báo cáo. Nhánh `feat/muse-night-sim` (từ origin/main `8a009a5`) chỉ chứa file
này. Không có thay đổi code/migration nào trong ca.*
