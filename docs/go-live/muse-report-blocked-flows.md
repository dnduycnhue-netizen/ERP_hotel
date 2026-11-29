# Báo cáo kiểm thử — ERP_hotel (blocked-flows)

- **Thời gian:** 29/11/2026 09:31 → 11:09 (giờ Asia/Ho_Chi_Minh)
- **Phạm vi:** chỉ khách sạn TEST47 (`b0000000-0000-4000-8000-000000000002`), site Production
  <https://erp-hotelhoian.vercel.app> (main `8f8c695` — đã gộp Q295 + báo cáo night-sim).
  Tuyệt đối không đụng khách sạn Son Hoi An Boutique Hotel & Spa. Không đóng kỳ kế toán,
  không đổi cấu hình/tài khoản/PIN/phân quyền/quy tắc duyệt. Chỉ test qua giao diện web
  (trình duyệt cloud, chạy tuần tự), bằng tài khoản UAT/TEST.
- **Mục đích:** (1) chạy lại các luồng đêm 28/11 bị chặn vì tài khoản hết hạn (vai UAT đã
  gia hạn đến 13/12/2026), (2) xác nhận các lỗi Claude Code vừa sửa trên Production (Q295).
- **Người chạy:** Muse. Mọi chứng từ tạo trong ca đều mang ghi chú/lý do
  `[GIẢ LẬP-Muse] đêm 29/11` (PO: ô "Lý do vượt giá trần" vì form PO không có trường
  Ghi chú riêng; phiếu nhận: ô lý do không chụp được / lý do hỏng; hóa đơn + đề nghị
  thanh toán + ghi bán nhà hàng: form không có ô Ghi chú nên không có marker — xác định
  bằng số chứng từ + ngày + NCC/món).
- **Tài liệu tham chiếu:** `docs/modules/M03b-supplier-scorecard.md`,
  `docs/go-live/muse-report-night-sim.md`, `docs/go-live/muse-handoff-rerun7.md`,
  `docs/go-live/uat-guide.md`.

## 1. Bảng tóm tắt

| Mục | Nội dung | Kết quả |
| --- | -------- | ------- |
| V1 | N-13: Báo cáo Chất lượng nhận hàng (đếm trùng số đặt) | Đạt — T047 đặt 280/nhận 280/thiếu 0 (0%); SUP0004 đặt 30/nhận 26/thiếu 4 (13,33%) |
| V2 | N-22: trang 404 có shell | Đạt — đủ sidebar 7 mục + header + nút "Về trang chủ" |
| V3 | N-02: ngày tương lai trên trang Báo giá | Đạt — hiển thị về 29/11, không trang lỗi; 30/11 bị xám/không bấm được |
| V4 | N-20: chuông cảnh báo vs trang Cảnh báo | Đạt — chuông 9 = 9 nút "Đánh dấu đã xử lý" (2 dòng đã "Đã xử lý") |
| V5 | N-19: báo cáo F&B hiển thị 0 giả khi thiếu giá vốn | Đạt — tổng Giá vốn/Lãi gộp hiển thị "—" + ghi chú "Chưa tính món thiếu giá vốn" |
| V6 | R7-N2: sidebar thủ kho sau gia hạn vai | Đạt — 7 mục, có "Nhận hàng", ổn định sau 3 trang + tải lại |
| A1 | Duyệt 4 PO kẹt ở bước 2 (GM) + gửi cho NCC (thủ mua) | Đạt — PO-0008/0011/0012/0013 duyệt 09:37–09:39, gửi 09:39–09:41 |
| A2 | Nhận hàng 4 PO (SUP0003/SUP0004) | Đạt — GRN-0022/0023/0024/0025; nhận mù xác nhận lại; GRN-0024 tự sinh SRT-0006 |
| A3 | Đối chiếu chấm điểm sau nhận hàng | Đạt — xem §3 |
| A4 | Tính tay vs hệ thống (SUP0003/SUP0004) | Đạt — khớp 100% cả 2 NCC |
| B1 | Tạo hóa đơn + khớp 3 chiều (kế toán) | Đạt một phần — tạo + khớp sạch được; hóa đơn thiếu khớp im lặng (M-01) |
| B1b | Hóa đơn vượt số lượng → TẠM GIỮ | Đạt — 0000459 (11 kg vs còn 1 kg) bị giữ đúng thông báo |
| B2a | Hủy hóa đơn TẠM GIỮ + nhập lại | Đạt — 0000459 hủy có lý do; 0000460 (1 kg) khớp |
| B2b | Duyệt hóa đơn + hủy sau duyệt | Đạt — 0000457 duyệt (GM); sau duyệt không còn hành động Hủy |
| B3 | Đề nghị thanh toán + SoD tự duyệt + duyệt (KTT) | Đạt — PAY-0002 duyệt 10:08:05; kế toán (người tạo) không thấy nút Duyệt |
| B4 | Công nợ phải trả + Tạm ứng | Đạt một phần — công nợ khớp đúng 1.750.000đ; Tạm ứng + Tổng quan Tài chính bị chặn quyền (M-02) |
| B5 | Xuất Excel kế toán (kỳ khóa/không khóa) | Đạt — kỳ 11/2026 bị chặn đúng (chưa khóa sổ); kỳ 10/2026 xuất được, file xác minh đúng |
| C1 | Hoàn tất CNT-0006 (đếm lại → khóa → duyệt điều chỉnh) | Không đạt — kẹt (M-03 lưu số đếm lại thất bại; M-04 KTT không thấy vòng; không có nút khóa) |
| C2 | Xác nhận phiếu trả NCC + ảnh hưởng điểm Chất lượng | Không kiểm được — xác nhận bị chặn bởi camera (M-05) |
| C3 | Hủy hàng WST-0002 có đường miễn ảnh không | Đạt — xác nhận KHÔNG có đường miễn ảnh (Q274 vẫn mở) |
| D1 | Minibar: mở ca xe đẩy + kiểm minibar + cấp bù tầng + thu tiền | Không đạt một phần — cấp bù tầng được; mở ca + kiểm minibar bị chặn (M-06); báo cáo minibar khớp, chênh lệch 0 |
| D2 | Nhà hàng: ghi bán + cân rượu + báo cáo F&B | Đạt một phần — ghi bán bếp được, báo cáo khớp 520.000đ; bartender không ghi được (M-07); không có màn cân rượu |
| D3 | Đổi trạng thái phòng (giám sát buồng phòng) | Không đạt — không có chức năng trong giao diện (M-09) |
| E1 | Quyền sau gia hạn: menu + tác vụ × 7 tài khoản | Đạt — đủ 7 tài khoản (xem §6) |
| E2 | SoD báo giá: người nhập tự chọn | Không kiểm được — không có tài khoản phù hợp (0 báo giá hôm nay; ngày cũ chỉ xem) |

## 2. Danh sách lỗi mới (M-01…M-10)

Mức độ: **P0** chặn hoàn toàn, **P1** sai chức năng/quyền, **P2** khó dùng/sai dữ liệu
phụ, **P3** giao diện/nhãn. Lớp: UI / DB-RPC / quyền / dữ liệu.

### 2.1. Chuyển Claude Code (lỗi code / RPC / báo cáo)

**M-01 (P2, DB-RPC) — Khớp 3 chiều chỉ chặn vượt, không báo thiếu: hóa đơn thiếu
so với số đã nhận vẫn khớp im lặng.**
- URL: Tài chính → Hóa đơn. Tài khoản: uat.accountant (tạo), uat.gm / uat.chief_accountant (duyệt).
- Hiện trạng: hóa đơn C25TAA 0000458 (PO-0007, NVL0388 9 kg @100.000 = 900.000đ) cho
  10 kg đã nhận → khớp sạch, thông báo "Đã khớp đủ 3 chiều.", không cảnh báo nào rằng
  1 kg đã nhận nhưng chưa được hóa đơn. Màn hình khớp cũng không hiển thị số lượng của
  chính hóa đơn (chỉ hiện "SL đã nhận: 10 / SL còn được hóa đơn: 10").
- Kỳ vọng (cần Duy xác nhận đặc tả): nếu không cho phép hóa đơn từng phần thì hệ thống
  phải cờ/cảnh báo khi hóa đơn thiếu; nếu cho phép thì màn khớp phải hiển thị rõ số lượng
  hóa đơn và phần chưa hóa đơn.
- Đối chứng: hóa đơn vượt (0000459, 11 kg vs còn được hóa đơn 1 kg) → TẠM GIỮ đúng,
  dòng đỏ "SL vượt số đã nhận · SL đã nhận: 10 / SL còn được hóa đơn: 1". Vậy khớp là
  chặn một chiều (cap) theo số còn được hóa đơn; không có rủi ro trả thừa, chỉ có nguy cơ
  thiếu hóa đơn / đối soát im lặng.
- Cách sửa gợi ý: thêm cờ "hóa đơn thiếu" (hoặc trạng thái riêng) khi SL hóa đơn < SL đã
  nhận; hiển thị SL hóa đơn trên màn khớp.

**M-02 (P2, quyền) — Kế toán trưởng không mở được Tổng quan Tài chính và Tạm ứng
Tài chính.**
- URL: `/finance` và `/finance/advances`. Tài khoản: uat.chief_accountant.
- Hiện trạng: cả hai trang đều hiện "Không thể tải dữ liệu / Bạn chưa được cấp quyền thực
  hiện thao tác này." (đã tải lại để xác nhận, 29/11 10:08–10:12). Trong khi cùng tài
  khoản mở được Công nợ, Hóa đơn, Đề nghị thanh toán, Xuất file.
- Kỳ vọng: kế toán trưởng (người phụ trách tài chính) xem được Tổng quan Tài chính và
  Tạm ứng.
- Cách sửa gợi ý: kiểm tra quyền nào chặn 2 trang này và có nên gán cho chief_accountant
  không. (Trang "Tạm ứng Thu mua" tồn tại trong tìm kiếm nhưng ngoài phạm vi B4, chưa mở.)

**M-03 (P1, UI/DB-RPC) — Lưu số đếm lại CNT-0006 thất bại với cả 3 người đếm; vòng kẹt
ở ĐANG ĐẾM LẠI.**
- URL: màn mobile đếm `/m/<TEST47>/count` (vòng CNT-TEST47-LE-2611-0006, kho Kho chính
  T047, 2 dòng NVL0388 + NVL0561). Tài khoản: uat.chef, test03@erp.internal, uat.storekeeper.
- Hiện trạng (29/11 10:12–10:26): bếp nhập NVL0561 = 203 rồi bấm "Lưu số đếm" → hiện
  "Đang lưu…" rồi khung đóng im lặng: không thông báo thành công/lỗi, không hỏi PIN,
  tiến độ vẫn 0/2 — thử lại 7 lần (nhập lại, lưu sau "Thêm dòng", xóa ô trống, chờ
  10–60 giây, tải lại) đều y hệt. TEST03: thất bại im lặng 1 lần. Thủ kho (10:24–10:26):
  sau 60 giây hiện lỗi đỏ trong khung **"Chứng từ đang ở trạng thái không phù hợp với
  thao tác này."** — khung vẫn mở, nút bật lại, tiến độ vẫn 0/2 sau tải lại.
- Bối cảnh: theo số liệu DB Claude Code đưa (trong giao nhiệm vụ ca này), dòng NVL0388
  đã có 2 giá trị đếm lại lưu sẵn (uat.chef = 25, uat.storekeeper = 25) — mỗi dòng tối đa
  2 người đếm nên TEST03 (người thứ 3) bị chặn trên dòng đó theo thiết kế; dòng NVL0561
  chưa ai đếm lại. Nhưng màn mobile hiện cả 2 dòng "Chưa đếm" và tiến độ 0/2 với mọi
  người đếm — màn hình không phản ánh trạng thái DB.
- Hậu quả: không nộp được đợt đếm lại → không khóa được → không duyệt điều chỉnh được.
  Vòng kẹt hoàn toàn qua giao diện. Đây là vấn đề N-16 của đêm 28/11 ở dạng nặng hơn.
- Cách sửa gợi ý: (1) sửa lỗi lưu/nộp số đếm lại trên màn mobile; (2) sửa chữ lỗi chung
  chung "trạng thái không phù hợp" thành câu đúng nguyên nhân (vd: đã đủ 2 người đếm);
  (3) đồng bộ tiến độ màn mobile với giá trị đã lưu trong DB.

**M-04 (P1, quyền) — Kế toán trưởng không thấy và không mở được bất kỳ đợt kiểm kê
nào — người phải khóa sổ vòng kiểm kê không tới được vòng.**
- URL: `/inventory/counts` và chi tiết vòng
  `/inventory/counts/0d95fdde-353e-4b45-bd6a-085dcffbe607` (CNT-0006). Tài khoản:
  uat.chief_accountant.
- Hiện trạng (29/11 10:27–10:31): danh sách Kiểm kê hiện "Chưa có đợt kiểm kê nào."
  với mọi bộ lọc (Tất cả / Đang đếm lại / Chờ duyệt / Đã khóa). Mở trực tiếp chi tiết
  bằng UUID đúng, thử 3 lần (gồm 1 lần tải lại): trang không tải được — "Không thể tải
  dữ liệu" / "Đã xảy ra lỗi. Vui lòng thử lại; nếu lỗi tiếp diễn, hãy liên hệ quản trị
  viên." Chỉ có nút "Thử lại"; không hiện trạng thái/dòng/chênh lệch, không có nút
  "Khóa sổ"/"Khóa đợt", không báo rõ "không có quyền".
- Đối chứng: uat.accountant (kế toán) XEM ĐƯỢC vòng — danh sách 6 dòng, chi tiết tải
  được (CNT-0006 ĐANG ĐẾM LẠI; NVL0388: Đếm lần 1: 25, Đếm lần 2: 25, Số sổ: 25;
  NVL0561: 203/203/203; Số đếm và Chênh lệch đều "—"). Nhưng kế toán cũng KHÔNG thấy
  nút "Khóa sổ"/"Khóa đợt" trên cả danh sách lẫn chi tiết (chi tiết chỉ có nút
  "Xuất Excel").
- Kỳ vọng (SOP-02 bước 6): người khóa xem chênh lệch, nhập mã lý do cho từng dòng đỏ,
  rồi "Khóa đợt". Người khóa theo thiết kế (kế toán trưởng) không tới được vòng.
- Cách sửa gợi ý: kiểm tra quyền `count.view` / `count.view_variance` của vai
  chief_accountant (hoặc lỗi tải dữ liệu ở trang chi tiết với vai này); đồng thời kiểm tra
  nút "Khóa đợt" hiện với vai nào và ở trạng thái vòng nào.

**M-05 (P1, UI) — Xác nhận trả NCC bắt buộc ảnh camera và không có đường miễn ảnh
hoạt động — không xác nhận được phiếu trả nào từ trình duyệt cloud.**
- URL: danh sách Trả NCC `/receiving/returns`; màn mobile
  `/m/<TEST47>/receive/returns/<id>`. Tài khoản: uat.storekeeper.
- Hiện trạng (29/11 10:36–10:42): cả 3 phiếu đều "Chờ xác nhận" (SRT-0002 NCC-T047
  bánh bèo ×2 = 10.000đ; SRT-0004 SUP0004 ba chỉ nách ×2 = 200.000đ; SRT-0006 SUP0003
  cải ngọt ×2 = 30.000đ — mới từ GRN-0024). Trên desktop, chi tiết phiếu KHÔNG có nút
  Xác nhận; ghi nguyên văn: "Xác nhận NCC đã lấy hàng / Hủy phiếu trả: Thao tác này chỉ
  làm được trên màn hình mobile hiện trường." Trên màn mobile, nút "Xác nhận đã lấy hàng"
  bị vô hiệu cho tới khi có ảnh bằng chứng. Bấm "Chụp ảnh" → "Không tìm thấy camera trên
  thiết bị này. Hãy dùng thiết bị có camera rồi thử lại." (thử lại nhiều lần, 2 tab, chờ
  30 giây — vẫn vậy). Bài hướng dẫn mô tả ngoại lệ "không có camera" (tích xác nhận +
  nhập lý do) nhưng ô tích/lý do ĐÓ KHÔNG HIỆN trên trình duyệt này trong mọi lần thử.
- Khác luồng nhận hàng: nhận hàng CÓ đường miễn ảnh (ô tích + lý do không chụp được) và
  đã dùng được trong ca này; xác nhận trả NCC thì không.
- Hậu quả: không xác nhận được SRT-0004/SRT-0002 → không kiểm được việc xác nhận phiếu
  trả có làm điểm Chất lượng đổi không (câu hỏi đếm trùng 200.000đ vẫn mở — xem §7).
- Cách sửa gợi ý: thêm đường miễn ảnh (ô tích + lý do) vào màn xác nhận trả NCC như luồng
  nhận hàng, hoặc cho phép xác nhận trên desktop với lý do; kiểm tra vì sao ô miễn ảnh
  trong hướng dẫn không render.

**M-06 (P1, UI/quyền) — Không có nút "Mở ca" xe đẩy cho bất kỳ vai nào — toàn bộ
luồng xe đẩy / kiểm minibar không khởi động được.**
- URL: `/housekeeping/trolleys`. Tài khoản: uat.hk_attendant, uat.hk_supervisor.
- Hiện trạng (29/11 10:44–10:58): trang Ca xe đẩy chỉ có đúng 1 ca duy nhất, ĐÃ ĐÓNG
  (13/11/2026, Ca ngày, Xe đẩy 1 (Demo), 0 phòng đã dọn, không phiếu lĩnh bù, chưa có
  phiếu tiêu hao). KHÔNG có nút "Mở ca"/"Mở ca mới" với cả attendant lẫn giám sát (đã tải
  lại trang để xác nhận). Tìm "mở ca" → "Không tìm thấy chức năng nào". SOP-06 ghi
  "Ca xe đẩy → Mở ca: chọn xe, ngày, ca" nhưng liên kết "Mở màn hình" của SOP chỉ dẫn về
  lại danh sách ca (không có nút). Chi tiết ca đã đóng cũng không có nút hành động nào
  (không "Tạo phiếu kiểm minibar", "Tạo phiếu lĩnh bù", "Đóng ca").
- Hậu quả: không tạo được phiếu kiểm minibar (không ghi được khách dùng 1 lon Tiger
  35.000đ phòng 101; không phát sinh số tiền), không thu tiền minibar được (D1b chỉ thấy
  phiếu 0đ cũ MB-TEST47-LE-2611-0002 đang chờ thu).
- Cách sửa gợi ý: thêm hành động "Mở ca" (hoặc quyền tương ứng) cho vai buồng phòng;
  kiểm tra ca 13/11 được tạo bằng đường nào để khôi phục lại đường đó.

**M-07 (P2, quyền) — Bartender không ghi bán được — trang Bán hàng chỉ xem với vai
bartender.**
- URL: `/restaurant/sales`. Tài khoản: uat.bartender (đối chứng: uat.chef ghi được).
- Hiện trạng (29/11 10:53–10:57): bartender mở được màn Bán hàng nhưng trang chỉ hiện bộ
  lọc + tổng hợp + bảng, không có form nhập "Ghi bán" như tài khoản bếp (đã tải lại).
  Tìm "bán hàng" chỉ trả về đúng trang chỉ-xem này.
- Kỳ vọng: quầy bar tự ghi doanh thu đồ uống được (bếp không phải ghi hộ).
- Cách sửa gợi ý: kiểm tra quyền ghi bán của vai bartender (sm_kitchen hay vai bar riêng);
  nếu bartender không được ghi bán theo thiết kế thì ghi rõ vào SOP và giao việc ghi bán
  cho bếp.

**M-08 (P3, chức năng) — Không tìm thấy màn cân rượu / cân spirit.**
- Tài khoản: uat.bartender.
- Hiện trạng: tìm "cân rượu", "spirit", "rượu", "quầy bar" đều "Không tìm thấy chức năng
  nào"; sidebar bartender không có mục "Quầy bar"/"Cân rượu".
- Ghi chú: chưa rõ màn cân rượu có trong đặc tả không (giao nhiệm vụ chỉ hỏi "nếu có màn
  đó"). Nếu có trong đặc tả thì đây là lỗi thiếu chức năng; nếu không thì bỏ qua.
- Cách sửa gợi ý: Duy/Claude xác nhận cân rượu có trong phạm vi không; nếu có thì chỉ
  rõ đường dẫn + vai được dùng.

**M-09 (P2, UI) — Không có chức năng đổi trạng thái phòng.**
- URL: `/master/rooms`, form sửa phòng 101. Tài khoản: uat.hk_supervisor.
- Hiện trạng (29/11 10:57–10:58): danh sách Phòng có 30 phòng (101–110 Tầng 1 Standard;
  201–214 Tầng 2 Deluxe; 301–306 Tầng 3 Suite), bảng chỉ có 4 cột (SỐ PHÒNG, TẦNG,
  LOẠI PHÒNG, THAO TÁC Sửa/Xóa), KHÔNG có cột trạng thái. Form "Sửa phòng" 101 chỉ có:
  Số phòng* = 101, Tầng = 1, Loại phòng* = STD - Standard (Demo) [lựa chọn DLX/STD/SUI],
  nút Hủy / Lưu — không có trường trạng thái (không Trống / Đang dọn / Sạch / Out of
  order). Tìm "trạng thái phòng" và "dọn phòng" → "Không tìm thấy chức năng nào".
  (Khớp kết quả đêm 28/11 với cả giám sát lẫn lễ tân.)
- Kỳ vọng: buồng phòng đổi được trạng thái phòng (Trống → Đang dọn → Sạch / Out of order).
- Cách sửa gợi ý: thêm trường trạng thái vào form phòng + cột trạng thái vào danh sách,
  hoặc chỉ rõ trạng thái phòng được quản lý ở màn nào (nếu đã có ở chỗ khác).

**M-10 (P3, UI) — Ghi chú trọng số trên trang Chấm điểm NCC sai so với cách tính thật.**
- URL: `/procurement/supplier-scores`. Tài khoản: uat.gm (29/11 11:02–11:03).
- Hiện trạng: trang ghi chú "Đúng hạn 40%, Đủ số lượng 25%, Chất lượng 25%, Giá 10%".
  Nhưng điểm hệ thống khớp với trọng số M03b (Đúng hạn 30%, Đủ SL 25%, Chất lượng 30%,
  Giá 15%) — chứng minh bằng tính tay (§3): với trọng số 40/25/25/10 thì SUP0003 ra
  49,9 (hệ thống 58,3), SUP0004 ra 56,1 (hệ thống 65,9), NCC-T047 ra 67,9 (hệ thống
  75,9); với trọng số 30/25/30/15 thì cả 3 khớp đúng.
- Kỳ vọng: ghi chú trên trang khớp với cách tính thật (30/25/30/15 theo M03b).
- Cách sửa gợi ý: sửa dòng ghi chú trọng số trên trang Chấm điểm thành 30/25/30/15
  (hoặc cập nhật M03b nếu trọng số đã đổi có chủ đích — nhưng khi đó điểm hệ thống cũng
  phải đổi theo).

### 2.2. Cần Duy quyết

- **PO-0002 + PO-0004 vẫn CHỜ DUYỆT ở bước 1 (Quản lý)** — PO-0002 (NCC T047,
  1.040.000đ, NVL0388 10 kg + NVL0561 8 cái, do uat.storekeeper gửi duyệt từ 16/11) và
  PO-0004 (0đ, 13/11/2026). Cả hai vẫn nằm trong hộp "Chờ tôi duyệt" của GM cuối ca
  29/11. Duy chưa quyết (không thuộc phạm vi ca này, chỉ ghi lại).
- **Q274 — có làm đường miễn ảnh cho hủy hàng không?** C3 xác nhận luồng hủy hàng KHÔNG
  có đường miễn ảnh (WST-0002 bấm "Gửi duyệt" → "Thiếu ảnh bắt buộc. Hãy chụp ảnh rồi
  gửi lại."). Cùng họ: đường miễn ảnh cho xác nhận trả NCC (M-05). Duy quyết có làm
  không, và làm cho cả hai luồng hay chỉ hủy hàng.
- **M-01 — có cho phép hóa đơn từng phần không?** Nếu không thì cần cờ cảnh báo khi hóa
  đơn thiếu so với số đã nhận; nếu có thì màn khớp phải hiển thị rõ phần chưa hóa đơn.
- **Câu hỏi đếm trùng (chất lượng NCC):** xác nhận SRT-0004 có làm Chất lượng SUP0004
  đổi không? Công thức M03b cộng cả `rejected_qty` trên dòng GRN lẫn `qty` trên dòng
  trả NCC đã xác nhận — 2 kg hỏng của GRN-0021 đã tính 200.000đ vào sai số; nếu xác
  nhận SRT-0004 cộng thêm 200.000đ nữa thì Chất lượng SUP0004 sẽ rơi từ 94,5% xuống
  ~89,0% (đếm trùng cùng 2 kg). Cần xác nhận thật trên điện thoại (đang bị chặn bởi
  M-05) mới trả lời được.

## 3. Đối chiếu chấm điểm NCC — tính tay vs hệ thống

Kỳ 90 ngày, đọc 29/11 09:49–09:50 bằng uat.gm. Trọng số theo M03b: Đúng hạn 30%,
Đủ số lượng 25%, Chất lượng 30%, Giá 15%; tiêu chí null thì chuẩn hóa lại trọng số.
Tất cả các lần giao đều nhận ngày 29/11/2026, đều trễ so với ngày dự kiến (27–28/11).

### SUP0003 — Công ty CP Rau củ Mẫu Đà Lạt — 3 lần giao

| Tiêu chí | Tính tay | Hệ thống |
| -------- | -------- | -------- |
| Đúng hạn | 0/3 = **0,0%** (dự kiến 28/11, 27/11, 28/11; nhận 29/11) | 0,0% |
| Đủ số lượng | (1,0 + 0,8 + 0,8)/3 = **86,7%** (GRN-0022 đủ 10/10; GRN-0023 8/10; GRN-0024 tốt 8/10) | 86,7% |
| Chất lượng | sai số 2 kg × 15.000 = 30.000đ; giá trị nhận (10+8+10) × 15.000 = 420.000đ → 100 − 7,143 = **92,9%** | 92,9% |
| Giá | **"—" (null)** — NVL0021/NVL0240 không có giá trần | — |
| **Tổng điểm** | (0×30 + 86,667×25 + 92,857×30)/85 = **58,3** | **58,3 — D — Kém** |

Chi tiết theo PO: PO-0013 đủ 80,0%, hỏng 20,0%; PO-0012 đủ 80,0%, hỏng 0,0%; PO-0011
đủ 100,0%, hỏng 0,0%; cả 3 đều "Trễ", nhận 29/11/2026.

### SUP0004 — Công ty TNHH Thịt Mẫu Sạch Quảng Nam — 4 lần giao

| Tiêu chí | Tính tay | Hệ thống |
| -------- | -------- | -------- |
| Đúng hạn | 0/4 = **0,0%** | 0,0% |
| Đủ số lượng | (1,0 + 0,8 + 0,8 + 1,0)/4 = **90,0%** | 90,0% |
| Chất lượng | sai số 2 kg × 100.000 = 200.000đ (GRN-0021); giá trị nhận 2.800.000 + 10×85.000 = 3.650.000đ → 100 − 5,479 = **94,5%** | 94,5% |
| Giá | 3/3 dòng có giá trần không vượt = **100,0%** (NVL0152 không có giá trần) | 100,0% |
| **Tổng điểm** | (0×30 + 90×25 + 94,521×30 + 100×15)/100 = **65,9** | **65,9 — C — Cần theo dõi** |

Chi tiết theo PO: PO-0010 đủ 80,0%, vượt trần 0/1; PO-0009 đủ 80,0%, hỏng 20,0%, vượt
trần 0/1; PO-0008 đủ 100,0%, giá trần "—"; PO-0007 đủ 100,0%, vượt trần 0/1; cả 4
đều "Trễ", nhận 29/11/2026.

### Đối chứng thêm

- **NCC-T047: 75,9 — B — Khá** (5 lần giao; Đúng hạn 20,0%; Đủ SL 100,0%; Chất lượng
  99,7%; Giá 100,0%) — khớp tính tay đêm 28/11, không đổi trong ca này.
- **SUP0001: chưa đủ dữ liệu** (1 lần giao; Đúng hạn 0,0%; Đủ SL 100,0%; Chất lượng
  100,0%; Giá 100,0%).
- Lưu ý: hệ thống tính Đủ số lượng theo **số lượng tốt (accepted)** — hàng hỏng không
  tính (GRN-0024: 10 kg nhận, hỏng 2 kg → đủ 80,0%). Phiếu trả chưa xác nhận (SRT-0004)
  không bị đếm trùng vào sai số (Chất lượng SUP0004 vẫn 94,5% sau khi có SRT-0004 ở
  trạng thái "Chờ xác nhận").

## 4. Dữ liệu giả lập tạo trong ca (để dọn dẹp)

| Loại | Số chứng từ | Người tạo | Thời gian | Ghi chú/marker | Trạng thái cuối ca |
| ---- | ----------- | --------- | --------- | -------------- | ------------------ |
| Phiếu nhận | GRN-0022 (PO-0011, SUP0003, NVL0021 10 kg đủ) | uat.receiver | 29/11 09:42–09:48 | lý do không chụp được "[GIẢ LẬP-Muse] đêm 29/11" | Đã ghi sổ |
| Phiếu nhận | GRN-0023 (PO-0012, SUP0003, NVL0240 8/10 kg) | uat.receiver | 29/11 09:42–09:48 | như trên | Đã ghi sổ |
| Phiếu nhận | GRN-0024 (PO-0013, SUP0003, NVL0021 10 kg, hỏng 2 kg) | uat.receiver | 29/11 09:42–09:48 | lý do hỏng "[GIẢ LẬP-Muse] đêm 29/11" | Đã ghi sổ; tự sinh SRT-0006 |
| Phiếu nhận | GRN-0025 (PO-0008, SUP0004, NVL0152 10 kg đủ) | uat.receiver | 29/11 09:42–09:48 | như trên | Đã ghi sổ |
| Phiếu trả NCC | SRT-0006 (SUP0003, cải ngọt ×2 = 30.000đ) | hệ thống (tự sinh từ GRN-0024) | 29/11 09:42–09:48 | — | Chờ xác nhận |
| Hóa đơn | C25TAA 0000457 (PO-0008, NVL0152 10 kg = 850.000đ) | uat.accountant | 29/11 ~09:50 | form không có ô Ghi chú | ĐÃ DUYỆT (GM) |
| Hóa đơn | C25TAA 0000458 (PO-0007, NVL0388 9 kg = 900.000đ) | uat.accountant | 29/11 ~09:55 | form không có ô Ghi chú | ĐÃ DUYỆT (KTT) |
| Hóa đơn | C25TAA 0000459 (PO-0007, NVL0388 11 kg = 1.100.000đ) | uat.accountant | 29/11 ~09:57 | form không có ô Ghi chú | ĐÃ HỦY (lý do có marker) |
| Hóa đơn | C25TAA 0000460 (PO-0007, NVL0388 1 kg = 100.000đ) | uat.accountant | 29/11 ~10:00 | form không có ô Ghi chú | ĐÃ KHỚP |
| Đề nghị TT | PAY-TEST47-LE-2611-0002 (SUP0004, 900.000đ, hóa đơn 0000458) | uat.accountant | 29/11 ~10:06 | form không có ô Ghi chú | ĐÃ DUYỆT (KTT 10:08:05), chưa thanh toán |
| Ghi bán | ALA-01 Rau muống trộn tôm thịt ×1 @85.000đ | uat.chef | 29/11 ~10:54 | form không có ô Ghi chú | Đã ghi |
| Ghi bán | ALA-02 Tôm Chiên Giòn ×1 @145.000đ | uat.chef | 29/11 ~10:55 | form không có ô Ghi chú | Đã ghi |
| Cấp bù tầng | Tiger ×1 cho phòng 101–108 (Tầng 1) | uat.hk_attendant | 29/11 ~10:46 | không hiện số phiếu | Đã bổ sung 8 phòng; phòng 109–110 thiếu tồn kho tổng |
| Xuất file | Excel Bảng kê nhập kho kỳ 10/2026 (01/10–31/10) | uat.chief_accountant | 29/11 10:11 | — | File đã xuất (kỳ 10 trống, 0đ) |

Thay đổi trạng thái trên chứng từ đêm 28/11 (không phải chứng từ mới):
PO-0008/0011/0012/0013 duyệt bước 2 (GM 09:37–09:39) + gửi cho NCC (thủ mua
09:39–09:41); hóa đơn 0000457 duyệt (GM ~10:00); hóa đơn 0000458 duyệt (KTT ~10:05);
PAY-0002 duyệt (KTT 10:08:05).

## 5. Số liệu cuối ca (29/11/2026)

### Tồn kho

| Kho | Mặt hàng | Tồn | Giá bình quân | Giá trị |
| --- | -------- | --- | ------------- | ------- |
| Kho chính T047 | NVL0388 — ba chỉ nách (kg) | **41 kg** | 100.000đ | 4.100.000đ |
| Kho chính T047 | NVL0561 — Bánh bèo (cái) | **203** | 5.000đ | 1.015.000đ |
| Kho chính T047 | Tổng 5 mặt hàng | — | — | 6.355.000đ |
| Kho bếp | NVL0388 / NVL0561 | 3 kg / 5 cái | — | — (không đổi so với đêm 28/11) |
| MINIBAR_MAIN | Tiger | **0** (đã 8 — dùng hết cho cấp bù tầng 101–108) | — | — |
| MINIBAR_MAIN | Diet Coke / Lavie / Coca-Cola / Larue / Sprite / Rượu vang | 9 / 8 / 9 / 9 / 4 / 2 | — | — |
| Minibar phòng 101 | Tiger | 2 (đã 1 + 1 cấp bù — suy ra, chưa xem trực tiếp được do thiếu quyền stock.view_qty) | — | — |

Thẻ kho NVL0388: tồn đầu kỳ 0, tổng nhập +47, tổng xuất −6, tồn cuối 41 = tồn sổ 41
(5 dòng gần nhất: 15/11 PIS-0002 đảo +1 → 16; 29/11 GRN-0019 +10 → 26; 29/11
PIS-0003 −1 → 25; 29/11 GRN-0020 +8 → 33; 29/11 GRN-0021 +8 → 41). Thẻ kho NVL0561:
tồn đầu kỳ 0, tổng nhập +208, tổng xuất −5, tồn cuối 203 = tồn sổ 203 (GRN-0009 +180;
GRN-0016 +8; TRF-0010 +18; GRN-0018 +2; TRF-0012 −5).

### Công nợ phải trả (đọc 29/11 10:08–10:12, uat.chief_accountant)

- **Tổng Còn phải trả 1.750.000đ, Quá hạn 0đ.**
- SUP0004: Phải trả 1.750.000đ, Đã trả 0đ, Còn nợ 1.750.000đ, Chưa đến hạn 1.750.000đ
  (= 850.000đ hóa đơn 0000457 + 900.000đ hóa đơn 0000458, cả hai đã duyệt; hóa đơn
  0000460 đã khớp nhưng chưa duyệt (100.000đ) đúng là chưa tính; hóa đơn 0000459 đã hủy
  đúng là không tính).
- SUP0001: Phải trả 1.000.000đ, Đã trả 1.000.000đ, Còn nợ 0đ.
- Sổ cái (4 dòng): 29/11 Quảng Nam — Hóa đơn, hạn 14/12/2026, 900.000đ; 29/11 Quảng Nam
  — Hóa đơn, hạn 14/12/2026, 850.000đ; 14/11 An Phát — Đề nghị thanh toán, hạn
  14/12/2026, −1.000.000đ; 14/11 An Phát — Hóa đơn, hạn 14/12/2026, 1.000.000đ.

### Trạng thái chứng từ đã chạm tới

- **PO:** 0008/0011/0012/0013 ĐÃ GỬI + đã nhận (0009 còn chờ 2 kg; 0012 còn chờ 2 kg;
  0013 còn chờ 2 kg tốt); 0007/0009/0010 đã nhận (đêm 28/11); 0001/0003/0005/0006 đã
  nhận (trước đó); **0002 + 0004 vẫn CHỜ DUYỆT bước 1 (Quản lý)**.
- **GRN:** 25 phiếu tổng cộng (21 sau đêm 28/11 + 4 mới 0022–0025, đều đã ghi sổ).
- **Hóa đơn:** 0000457 ĐÃ DUYỆT; 0000458 ĐÃ DUYỆT; 0000459 ĐÃ HỦY; 0000460 ĐÃ KHỚP.
- **Đề nghị thanh toán:** PAY-0002 ĐÃ DUYỆT (chưa thanh toán); PAY-0001 ĐÃ THANH TOÁN
  (trước đó).
- **Phiếu trả NCC:** SRT-0002, SRT-0004, SRT-0006 đều "Chờ xác nhận".
- **Kiểm kê:** CNT-0006 ĐANG ĐẾM LẠI (kẹt); CNT-0005 ĐÃ ĐIỀU CHỈNH; CNT-0004/0003 ĐÃ
  HỦY; CNT-0002/0001 CHỜ DUYỆT (xe đẩy, không đụng).
- **Hủy hàng:** WST-0002 NHÁP (0 ảnh); WST-0001 NHÁP (Duy tự test bằng điện thoại thật,
  không đụng).
- **Minibar:** MB-TEST47-LE-2611-0002 "Chờ thu tiền" 0đ (phòng 104, 13/11); báo cáo
  minibar 01/11–29/11: doanh thu 140.000đ, giá vốn 81.000đ, lãi gộp 59.000đ, đã thu
  140.000đ, chênh lệch đối soát 0đ.
- **F&B:** doanh thu 520.000đ (5 món: ALA-02 ×3 = 435.000đ; ALA-01 ×1 = 85.000đ;
  Buffet ×1 = 0đ); tổng giá vốn/lãi gộp "—" (chưa tính món thiếu giá vốn).

## 6. Quyền sau gia hạn — E1 (tóm tắt theo tài khoản)

| Tài khoản | Vai | Sidebar | 3 tác vụ đã thử | Ghi chú |
| --------- | --- | ------- | --------------- | ------- |
| uat.gm | gm (sm_manager) | Tổng quan, Hướng dẫn; Thu mua, Kho, Tài chính, Nhà hàng; Minibar — Lễ tân, Số liệu PMS ngày, Minibar — Buồng phòng; Báo cáo, Cảnh báo; Danh mục | Duyệt PO bước 2 (4 PO); duyệt hóa đơn 0000457; đọc báo cáo Minibar + F&B | Chuông "Cảnh báo chưa xử lý (9)"; hộp duyệt còn PO-0002/0004; không thấy nút "Nhập báo giá" (quyền nhập thuộc thủ mua + thủ kho) |
| uat.storekeeper | storekeeper | 7 mục: Tổng quan, Hướng dẫn, Thu mua, Nhận hàng, Kho, Tài chính, Danh mục | Xem vòng CNT-0006 + tồn kho + thẻ kho; xem phiếu trả; kiểm báo giá (E2) | Có "Nhận hàng" (V6); xem được chấm điểm NCC (N-01 đêm 28/11 — vẫn mở); có nút "Nhập báo giá" |
| uat.receiver | receiver | (đã kiểm đêm 28/11; ca này chỉ dùng để nhận hàng) | Nhận 4 PO (GRN-0022–0025), PIN 333333 chấp nhận | Nhận mù xác nhận lại; sau ghi sổ không xem lại được phiếu (thiếu receiving.view) |
| uat.chief_accountant | chief_accountant | (Tài chính) | Duyệt hóa đơn 0000458; duyệt PAY-0002; đọc công nợ; xuất Excel kỳ 10/2026 | **Bị chặn:** /finance + /finance/advances (M-02); danh sách + chi tiết kiểm kê (M-04) |
| uat.accountant | accountant | (Tài chính) | Tạo 4 hóa đơn; hủy 0000459; tạo PAY-0002; xem được CNT-0006 | Xem được vòng kiểm kê (khác KTT); không thấy nút "Khóa đợt" |
| uat.cost_controller | cost_controller | Tổng quan, Hướng dẫn; Nhận hàng, Kho; Minibar — Buồng phòng; Cảnh báo; Danh mục (KHÔNG có nhóm Thu mua) | Xem báo giá (0 báo giá 29/11); xem chấm điểm (khớp); xem danh mục khoản mục chi phí (2 dòng, không số tiền) | Mở được /procurement/… bằng URL trực tiếp; không tìm thấy màn báo cáo chi phí có số tiền; trang /alerts trống ("Không có cảnh báo nào.") |
| uat.hk_attendant | hk_attendant | Tổng quan, Hướng dẫn; Kho; Minibar — Buồng phòng, Tiêu chuẩn phòng, Ca xe đẩy; Cảnh báo; Danh mục | Cấp bù tầng (8 phòng OK); xem Tiêu chuẩn phòng (36 dòng); xem Tổng quan | Bị chặn xem tồn minibar từng phòng (thiếu stock.view_qty — R4-N3 vẫn mở); không mở được ca xe đẩy (M-06); thẻ quản trị trên Tổng quan bấm vào bị chặn đúng (E1d) |
| uat.hk_supervisor | hk_supervisor | (Buồng phòng) | Tìm đổi trạng thái phòng (không có — M-09); kiểm nút "Mở ca" (không có — M-06); kiểm tồn minibar (bị chặn stock.view_qty) | — |
| uat.bartender | bartender | Tổng quan, Hướng dẫn; Nhà hàng (Bếp, Món ăn, Bán hàng, Buffet, Đặt tiệc, Sảnh tiệc); Danh mục | Mở Bán hàng (chỉ xem — M-07); tìm cân rượu (không có — M-08); mở Báo cáo (bị chặn: "Bạn chưa được cấp quyền xem báo cáo nào.") | Xem được danh mục Kho (23 kho, chỉ tên kho) |
| uat.front_desk | front_desk | (Lễ tân) | Xem Minibar — Lễ tân: 1 phiếu chờ thu 0đ (MB-...-0002, phòng 104); không thu tiền | — |
| uat.chef | chef | (Nhà hàng/Bếp) | Ghi bán ALA-01 + ALA-02; đếm lại CNT-0006 (thất bại im lặng — M-03) | — |

## 7. Không kiểm được + vì sao

| Mục | Vì sao |
| --- | --- |
| C1: khóa vòng CNT-0006 + GM duyệt điều chỉnh | M-03 (lưu số đếm lại thất bại với cả 3 người đếm) + M-04 (KTT không thấy/mở được vòng) + không có nút "Khóa đợt" ngay cả với kế toán xem được vòng. Vòng kẹt ở ĐANG ĐẾM LẠI. |
| C2: xác nhận phiếu trả + ảnh hưởng điểm Chất lượng | M-05 (xác nhận trả NCC bắt buộc ảnh camera, không có đường miễn ảnh hoạt động). Cần điện thoại có camera thật hoặc sửa waiver. |
| D1: kiểm minibar + thu tiền minibar | M-06 (không mở được ca xe đẩy với bất kỳ vai nào). Không có phiếu kiểm mới nên không có gì để thu (chỉ còn phiếu 0đ cũ). |
| E2: SoD báo giá (người nhập tự chọn) | Không có tài khoản phù hợp: hôm nay 0 báo giá (không có nút Chọn); ngày cũ chỉ xem (không có nút Chọn). Cần 3 NCC nhập cùng 1 mặt hàng trong ngày mới hiện nút Chọn để kiểm. |
| Cân rượu (bar spirit-weighing) | Không tìm thấy màn nào với vai bartender (tìm 4 từ khóa). Chưa rõ có trong đặc tả không (M-08). |
| Câu hỏi đếm trùng Chất lượng (SRT-0004) | Bị chặn bởi M-05 (chưa xác nhận được phiếu trả). |
| Kiểm tra 390px | Trình duyệt cloud không đổi được viewport (đã biết từ đêm 28/11). |

## 8. Quan sát thêm (không phải lỗi, ghi lại để khỏi quên)

- **O-01 — Đơn mua vượt giá trần không tạo được qua giao diện:** danh mục "Hợp đồng &
  Giá trần" toàn hệ thống chỉ có đúng 2 dòng (NVL0388 = 100.000đ/kg, NVL0561 =
  5.000đ/cái); giá PO của mặt hàng có giá trần bị khóa theo giá trần. Tiêu chí Giá của
  chấm điểm vì vậy chỉ có thể là 100% hoặc null — không đo được khả năng vượt trần thật.
- **O-02 — Ngoại lệ "dời lịch +1 ngày" không tồn tại:** Duy đã đính chính trong giao
  nhiệm vụ ca này — không có ngoại lệ dời lịch/ngày lễ trong code hay tài liệu; nếu thấy
  chữ đó trên màn hình thì chụp lại nguyên văn. Ca này không thấy chữ đó ở đâu.
- **O-03 — "Số sổ" của vòng kiểm kê là ảnh chụp lúc mở vòng:** CNT-0006 ghi Số sổ
  NVL0388 = 25 (đúng tồn lúc mở vòng, sau PIS-0003, trước GRN-0020/0021); tồn live hiện
  41 kg. Nếu hệ thống so số đếm với tồn live (41) thay vì ảnh chụp (25) thì phiếu nhận
  trong lúc đếm sẽ tạo chênh lệch ảo −16 kg. Cần Claude xác nhận cơ sở so chênh lệch.
- **O-04 — Dòng hủy WST-0002 ghi đơn giá vốn 0đ** trong khi trang Tồn kho ghi NVL0561
  giá bình quân 5.000đ — cần kiểm tra cách tính giá vốn trên phiếu hủy.
- **O-05 — Số hiệu PO không thống nhất:** 3 dạng trong hệ thống — PO-TEST47-LE-2611-XXXX
  (hầu hết), PO-2607-XXXX (thấy 1 lần trên danh sách PO ngày 28/11), PO-T047-0023..0026
  (chi tiết chấm điểm NCC-T047). Có thể do các lô tạo khác nhau; cần chuẩn hóa hoặc giải
  thích.
- **O-06 — Trang Tổng quan hiện thẻ quản trị với vai thường:** attendant thấy thẻ
  "Người dùng & Phân quyền" và "Cấu hình & Quy tắc duyệt"; bấm vào bị chặn đúng
  ("Bạn chưa được cấp quyền quản trị"). Không phải lỗ hổng — chỉ hơi ồn giao diện.
- **O-07 — Không món nào trên TEST47 tính được foodcost:** cả 6 món ALA đều "Chưa tính
  được (thiếu giá trần)" — lãi gộp F&B toàn kỳ không tính được (thiếu giá trần nguyên
  liệu, không phải lỗi báo cáo; báo cáo đã hiển thị "—" đúng sau sửa Q295).
- **O-08 — Cost_controller không có màn báo cáo chi phí có số tiền:** chỉ xem được danh
  mục khoản mục chi phí (2 dòng). Sidebar không có nhóm Thu mua nhưng mở được
  /procurement/… bằng URL trực tiếp.
- **O-09 — Bartender không có quyền xem báo cáo nào:** mở /reports → "Bạn chưa được cấp
  quyền xem báo cáo nào."
- **O-10 — Mã MB-0002:** mã đầy đủ là MB-TEST47-LE-2611-0002, trạng thái "Chờ thu tiền"
  (0đ, phòng 104, 13/11) — không phải "Đã kiểm" như ghi tắt đêm 28/11. Mã MB-0001/MB-0002
  không hiện ở đâu trong giao diện (mã đầy đủ là MB-TEST47-LE-2611-XXXX).
- **O-11 — Chuông cảnh báo theo vai:** GM 9, hk_attendant 1, cost_controller 0 — trang
  /alerts của cost_controller trống trong khi chuông GM có 9. Không phải lỗi.
- **O-12 — Lịch sử xuất file trùng dòng:** sau khi tải lại, mục xuất Excel kỳ 10/2026
  hiện 2 lần giống hệt nhau (cùng hiện tượng đã thấy đêm 28/11 với lịch sử xuất PDF PO).
- **O-13 — Tên mặt hàng xác nhận lại:** NVL0388 = "ba chỉ nách" (khớp form hóa đơn +
  chi tiết vòng kiểm kê); NVL0561 = "Bánh bèo"; NVL0152 = "BA CHỈ XÔNG KHÓI". (Một agent
  trong ca này đọc NVL0388 là "Bò viên" — đã loại bỏ vì mâu thuẫn với 2 nguồn độc lập +
  tồn kho thật.)
- **O-14 — SRT-0002 thuộc NCC-T047, không phải SUP0001** (sửa brief ca này): GRN-0014
  là của NCC-T047 (bánh bèo ×2 = 10.000đ, lý do "Dập nát trong quá trình vận chuyển").
- **O-15 — Form không có ô Ghi chú:** hóa đơn, đề nghị thanh toán, ghi bán nhà hàng —
  marker `[GIẢ LẬP-Muse]` không nhập được; xác định bằng số chứng từ + ngày + NCC/món.

## 9. 5 việc code tiếp theo theo mức ảnh hưởng

1. **M-03 + M-04 — Gỡ kẹt CNT-0006** (P1): sửa lưu/nộp số đếm lại trên màn mobile +
   cho kế toán trưởng thấy/mở được vòng kiểm kê + hiện nút "Khóa đợt" đúng vai/trạng
   thái. Chặn toàn bộ luồng khóa sổ kiểm kê.
2. **M-06 — Thêm hành động "Mở ca" xe đẩy** (P1): không vai nào mở được ca → toàn bộ
   luồng xe đẩy / kiểm minibar / thu tiền minibar không khởi động được.
3. **M-05 — Đường miễn ảnh cho xác nhận trả NCC** (P1, cùng quyết Q274 cho hủy hàng):
   phiếu trả không xác nhận được nếu không có điện thoại có camera; đồng thời trả lời
   câu hỏi đếm trùng Chất lượng (SRT-0004).
4. **M-02 — Quyền của kế toán trưởng trên /finance và /finance/advances** (P2): kế
   toán trưởng không xem được Tổng quan Tài chính và Tạm ứng.
5. **M-01 + M-10 — Hai sửa nhỏ, làm cùng lúc** (P2/P3): quyết hành vi hóa đơn thiếu
   (cờ cảnh báo khi SL hóa đơn < SL đã nhận) + sửa dòng ghi chú trọng số trang Chấm
   điểm thành 30/25/30/15.
