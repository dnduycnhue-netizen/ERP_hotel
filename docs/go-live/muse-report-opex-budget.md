# Báo cáo kiểm thử — Q330: Ngân sách chi phí (OPEX budget)

- Main: `df706ee` ("Merge feat/q330-opex-budget: Q330 ngan sach chi phi van hanh", feature `a305cad`, migration 618, types `02c9db1`).
- Ngày kiểm: thứ Tư 02/12/2026 (giờ Việt Nam). M = 2026-12 (31 ngày, hôm nay là ngày thứ 2); M+1 = 2027-01; M−1 = 2026-11.
- Site: https://erp-hotelhoian.vercel.app, chỉ khách sạn TEST47 (`b0000000-0000-4000-8000-000000000002`). Trang: `/<KS>/finance/budget`.
- Nhánh báo cáo: `feat/muse-opex-budget`. Người kiểm: Muse (trình duyệt cloud, Environment 1, tuần tự).
- Khoản mục trong hệ thống: CHỈ CÓ 2 — `EC-T047` ("Chi phí test T047") và `GUEST_SUPPLIES` ("Guest supplies"). Mọi bước cần khoản mục thứ ba (K3) đều không làm được — xem "Cần Duy quyết".

## Kết quả tổng hợp

| Phần | Kết quả |
|---|---|
| A. Quyền và menu (13 tài khoản) + A2 | Đạt trừ A1-purchaser (lỗi A-01) |
| B. Thực tế trước khi lập ngân sách | Đạt (khớp ở mức 0) |
| C. Tạo chi phí thử | Đạt (C2 bỏ qua — không có khoản mục thứ ba) |
| D. Lập ngân sách (D1–D6) | Đạt trừ D1-K3/D5 (không kiểm được) + D-01 |
| E. Nhập sai (E1–E4) | Đạt |
| F. Tháng khác (F1–F4) | Đạt |
| G. Chỉ xem và phân quyền ghi | Đạt trừ G3 (không kiểm được) |
| H. Tác dụng phụ và bố cục + dọn cuối ca | Đạt (trừ 390px không kiểm được) |

## A. Quyền và menu — 21:56–22:04

Đủ trang + khối "Lập ngân sách": gm (9 tab Tài chính), cost_controller (chỉ 2 tab: Tổng quan tài chính, Ngân sách), chief_accountant (8 tab, không có "Tạm ứng").
Chỉ xem, KHÔNG khối lập: owner (9 tab), internal_audit (2 tab), accountant (9 tab).
404 nguyên văn ("Không tìm thấy trang" / "Đường dẫn không tồn tại hoặc khách sạn này không nằm trong phạm vi truy cập của bạn."), không lộ chữ "budget.": front_desk, chef, storekeeper, receiver, hk_supervisor, engineer.

- A2: owner bấm sidebar "Tài chính" → "Tổng quan tài chính" (`/finance`, 9 tab) — có quyền công nợ nên vào tổng quan, không vào thẳng Ngân sách. internal_audit + cost_controller → thẳng trang "Ngân sách chi phí" (`/finance/budget`, 2 tab). Không lỗi/trang trắng.
- **Lỗi mới A-01 (P3, quyền/UI — Chuyển Claude Code):** uat.purchaser CÓ mục "Tài chính" ở sidebar dù không có quyền nào trong khu Tài chính — mở vào chỉ thấy 2 tab (Tổng quan tài chính, Xuất file) kèm dòng "Không thể tải dữ liệu" / "Bạn chưa được cấp quyền quản lý hoặc duyệt hóa đơn."; `/finance/budget` vẫn 404. Kỳ vọng theo đề bài: không có mục Tài chính.

## B. Thực tế trước khi lập ngân sách (gm) — 22:05–22:06 — Đạt

- Trang "Ngân sách chi phí", mô tả: "Ngân sách theo tháng và khoản mục, so với chi phí thực tế của báo cáo chi phí vận hành (xuất kho mục đích, hủy hàng, dịch vụ đã nghiệm thu, hóa đơn đã duyệt). Chỉ lập được từ tháng hiện tại trở đi."
- 4 thẻ tổng tháng 2026-12: "Tổng ngân sách" 0 đ, "Tổng thực tế" 0 đ, "Chênh lệch" —, "Đã dùng" —. Bảng trống: "Tháng này chưa có ngân sách và chưa có chi phí nào."
- Ghi chú trên trang: "Thực tế lấy từ báo cáo chi phí vận hành cùng tháng; hóa đơn chỉ tính dòng có khoản mục trên đơn mua." + "Dự báo = thực tế đến hôm nay ÷ số ngày đã qua × số ngày trong tháng (chỉ cho tháng hiện tại)."
- Khối "Lập ngân sách — 2026-12": "Nhập số tiền cho từng khoản mục rồi bấm Lưu; để trống để xóa ngân sách của khoản mục đó. Chỉ gửi những dòng bạn đã đổi." Ô "Thêm khoản mục" có đúng 2 lựa chọn: EC-T047, GUEST_SUPPLIES. Ghi chú: "Chỉ điền khoản mục chưa có ngân sách, không ghi đè."
- B2: RPT_OPEX (`/reports/opex`) tháng 2026-12: tổng 0 đ, "Đêm phòng bán" 0, "CPOR chung" —, bảng trống → KHỚP ở mức 0 với trang ngân sách; không có dòng "Chưa phân khoản mục" ở cả hai.

## C. Tạo chi phí thử — 22:07–22:11 — Đạt

- Form xuất mục đích: chỉ có đúng 2 khoản mục (EC-T047, GUEST_SUPPLIES); 7 cost center (Hành chính & Quản lý; Trung tâm chi phí T047; Ẩm thực - Đồ uống; Ẩm thực - Món ăn; Bảo trì & Kỹ thuật; Buồng phòng; Năng lượng & Nước); 7 mục đích (Ăn ca nhân viên; VIP / Comp; Marketing; Họp; Đào tạo; Sửa chữa; Khác).
- PIS-TEST47-LE-2612-0006 | thủ kho tạo + ghi sổ | NVL0388 1 kg | EC-T047 (K1) | Trung tâm chi phí T047 | 100.000 đ | mục đích "Khác" | "[GIẢ LẬP-Muse] xuat muc dich K1" | 2026-12-02 | ĐÃ GHI SỔ.
- PIS-TEST47-LE-2612-0007 | thủ kho tạo + ghi sổ | NVL0561 1 cái | GUEST_SUPPLIES (K2) | Trung tâm chi phí T047 | 5.000 đ | mục đích "Khác" | "[GIẢ LẬP-Muse] xuat muc dich K2" | ĐÃ GHI SỔ.
- C2 bỏ qua: không có khoản mục thứ ba.
- C3 (gm): RPT_OPEX tháng 12: tổng 105.000 đ (EC-T047: xuất kho 100.000; GUEST_SUPPLIES: xuất kho 5.000). Trang Ngân sách: Tổng thực tế 105.000 đ; EC-T047 thực tế 100.000, dự báo 1.550.000 (= 100.000 ÷ 2 × 31), "Chưa có ngân sách"; GUEST_SUPPLIES thực tế 5.000, dự báo 77.500 (= 5.000 ÷ 2 × 31), "Chưa có ngân sách" → KHỚP cả 3 số.
- Lưu ý: không có toast nào khi lưu nháp/ghi sổ (chỉ chuyển NHÁP → ĐÃ GHI SỔ, nút "Ghi sổ"/"Hủy phiếu" biến mất). Form phiếu thứ hai tự giữ lại dữ liệu phiếu K1 (kho, mục đích, cost center, khoản mục, ghi chú, dòng hàng) — phải sửa tay sang K2. Chọn kho phải dùng đúng nhãn "Kho chính T047 (KHO-T047)", gõ mã KHO-T047 báo không tìm thấy. Thủ kho không có quyền xem báo cáo ("Bạn chưa được cấp quyền xem báo cáo nào.") — C3 phải đổi sang gm.

## D. Lập ngân sách (gm) — 22:12–22:14 — Đạt trừ D-01, D1-K3/D5

- D1: thêm EC-T047 200000 + GUEST_SUPPLIES 6000 → Lưu → bảng cập nhật ngay; F5 giữ nguyên 200000/6000. Sau khi thêm cả hai, "Thêm khoản mục" chỉ còn "Chọn khoản mục…" + nút "Thêm" vô hiệu hóa.
- D2: K1 200.000 / 100.000 / −100.000 / 50% / dự báo 1.550.000 / "Trong ngân sách" / nhãn "Dự báo vượt" CÓ. K2 6.000 / 5.000 / −1.000 / 83,3% / 77.500 / "Gần hết (từ 80%)" / "Dự báo vượt" CÓ. Nhãn "Dự báo vượt" ở CẢ HAI dòng, khớp tự tính (1.550.000 > 200.000; 77.500 > 6.000).
- D3: 4 thẻ: Tổng ngân sách 206.000 / Tổng thực tế 105.000 / Chênh lệch −101.000 / Đã dùng 51% (105.000 ÷ 206.000 ≈ 51,0%; trang hiển thị "51%" không có số thập phân — xem O-1).
- D4: K1 → 50000 → "Vượt ngân sách", 200%, chênh lệch +50.000; nhãn "Dự báo vượt" biến mất. K2 → 0 → "Vượt ngân sách", Đã dùng "—", chênh lệch 5.000; nhãn "Dự báo vượt" biến mất. 4 thẻ sau D4: 50.000 / 105.000 / +55.000 / 210%.
- D6: Lưu không đổi → "Chưa thay đổi gì để lưu."; đổi K1 50000 → 50001 rồi trả lại 50000 → Lưu → cũng "Chưa thay đổi gì để lưu.".
- **Lỗi mới D-01 (P3, UI — Chuyển Claude Code):** không quan sát được thông báo "Đã lưu ngân sách." sau bất kỳ lần lưu thành công nào — 9 lần lưu trong ca (D1, D4 ×2, E2 ×2 + trả về 0, F1, G2 ×2), chỉ thấy ô nhập vô hiệu hóa trong lúc lưu rồi bảng cập nhật. Trong khi "Chưa thay đổi gì để lưu." (D6, E2) và "Đã sao chép 0 khoản mục." (F2) hiện rõ.
- D1-K3/D5: **Không kiểm được** — hệ thống chỉ có 2 khoản mục, không có khoản mục thứ ba để đặt ngân sách 500.000 (K3 chưa có chi phí) rồi xóa.

## E. Nhập sai (gm) — 22:14–22:17 — Đạt

- E1 (ô K2, K1 giữ 50000): cả 6 giá trị sai đều bị từ chối với cùng thông báo nguyên văn "Số tiền phải là số không âm (tối đa 2 chữ số thập phân).": "-5", "abc", "1.234.567", "1e5", "12345678901234" (không có thông báo riêng về độ dài), "100000,555". Sau mỗi lần: ô nhập GIỮ giá trị sai; sau tải lại K2 vẫn 0, K1 vẫn 50.000.
- E2: "100000,5" → chấp nhận, K2 hiển thị "100.000,5 đ", chênh lệch "−95.000,5 đ", 5%, "Trong ngân sách"; ô nhập sau lưu hiển thị "100000.5". "100000.5" → "Chưa thay đổi gì để lưu." (trùng giá trị đã lưu — "Không chắc" có gửi lưu mới hay không; chỉ chắc không lỗi, hiển thị đúng). Trả K2 về 0 → lưu OK, K2 "0 đ" / "Vượt ngân sách", tổng về 50.000 / 105.000 / 55.000 / 210%.
- E3: đã chứng minh ở D4 (K2 = 0 lưu thành công), quan sát lại cuối E2.
- E4: K1 = 60000 (hợp lệ) + K2 = "abc" (sai) → lỗi như E1; sau tải lại K1 VẪN 50.000, K2 VẪN 0 — KHÔNG dòng nào được lưu (nguyên tử).

## F. Tháng khác (gm) — 22:18–22:21 — Đạt

- F1 (2027-01): KHÔNG có cột "Dự báo cuối tháng"; thực tế 0; khối lập sửa được. K1 = 1.000.000, K2 = 2.000.000 → Lưu (không thấy thông báo — D-01) → tổng 3.000.000 / 0 / −3.000.000 / 0%; tải lại giữ nguyên.
- F2: "Sao chép từ tháng trước" lần 1 → "Đã sao chép 0 khoản mục." (N = 0, đúng kỳ vọng — tháng 12 chỉ có K1/K2 và cả hai đã có ở 01/2027); K1 vẫn 1.000.000, K2 vẫn 2.000.000 (không bị ghi đè). Lần 2 → cũng "Đã sao chép 0 khoản mục."
- F3 (2026-11): khối "Lập ngân sách — 2026-11" chỉ có dòng "Tháng đã qua bị khóa, không sửa ngân sách được." — không ô nhập, KHÔNG nút Lưu/Sao chép/Thêm. Thực tế tháng 11: tổng 2.965.000 đ = EC-T047 210.000 ("Chưa có ngân sách") + dòng "Chưa phân khoản mục" 2.755.000 ("Chưa có ngân sách"); ngân sách 0. Không có cột dự báo.
- F4 (2028-02 = M+14): mở bình thường, không lỗi; khối lập VẪN sửa được (có nút Lưu/Sao chép). Đặt EC-T047 = 100000 → Lưu → lỗi nguyên văn (chữ đỏ dưới form) "Dữ liệu không hợp lệ. Hãy kiểm tra lại các trường đã nhập." — không lưu (tổng vẫn 0). Giới hạn 12 tháng được chặn ở lúc lưu, nhưng thông báo chung chung, không nói rõ lý do (xem O-4).
- URL tay: `?month=abc`, `?month=2026-13`, `?month=` (trống) → đều về tháng hiện tại 2026-12, không trang lỗi.

## G. Chỉ xem và phân quyền ghi — 22:21–22:25 — Đạt trừ G3

- G1 (owner, tháng 12): K1 50.000 / 100.000 / 50.000 / 200% / dự báo 1.550.000 / "Vượt ngân sách"; K2 0 / 5.000 / 5.000 / "—" / 77.500 / "Vượt ngân sách"; 4 thẻ 50.000 / 105.000 / 55.000 / 210% — KHỚP toàn bộ với gm. KHÔNG khối "Lập ngân sách", KHÔNG nút Lưu/Sao chép/Thêm (tìm chuỗi "Lập ngân sách"/"Lưu ngân sách" = 0 kết quả).
- G2 (cost_controller): CÓ khối lập. K2 0 → 7000 → Lưu (không thấy "Đã lưu ngân sách." — D-01) → K2: 7.000 / 5.000 / −2.000 / 71,4% / 77.500 / "Trong ngân sách" + "Dự báo vượt"; 4 thẻ 57.000 / 105.000 / 48.000 / 184,2%. GM xác nhận K2 = 7.000 sau tải lại. Khôi phục: cost_controller K2 → 0 → Lưu (không thấy thông báo); GM xác nhận K2 = 0, các số về đúng trạng thái ban đầu.
- G3: **Không kiểm được** — không có tài khoản đa khách sạn để thử sửa chéo.

## H. Tác dụng phụ và bố cục + dọn cuối ca (gm) — 22:25–22:28 — Đạt

- H1: KHO-T047 NVL0388 = 40 kg, NVL0561 = 198 cái (chỉ giảm đúng 1 kg / 1 cái do 2 phiếu phần C). Trang tồn kho ghi "Bạn chưa được cấp quyền xem giá trị tồn — chỉ hiện số lượng." Tổng 47 tồn kho. Công nợ: "Còn phải trả: 1.750.000 đ", "Quá hạn: 0 đ" — không đổi do chức năng ngân sách. Cảnh báo: "Cảnh báo chưa xử lý (14)", mới nhất LINEN_LOSS 09:43 02/12 (LND-TEST47-LE-2612-0004, Vàng) — không có cảnh báo ngân sách (đúng thiết kế: tính năng không có cảnh báo tự động). Không bấm "Đánh dấu đã xử lý".
- H2 (1919×998): bảng đủ 7 cột, KHÔNG cuộn ngang, ô nhập/nút dùng được, bố cục không vỡ. Tab "Ngân sách" chữ tím đậm + gạch chân tím; "Lịch thanh toán"/"Công nợ" không tô sáng nhầm. **390px: Không kiểm được** (trình duyệt không thu hẹp được cửa sổ).
- H3: màu nhãn (chữ đọc rõ trên nền): tháng 12 "Vượt ngân sách" nền hồng nhạt/chữ đỏ đậm; tháng 01/2027 "Trong ngân sách" nền xanh lá nhạt/chữ xanh lá đậm; tháng 11 "Chưa có ngân sách" nền xám nhạt/chữ xám đậm. Thử tạm K1 tháng 12 = 125000 → 80% "Gần hết (từ 80%)" nền vàng nhạt/chữ nâu vàng đậm + CÓ nhãn "Dự báo vượt" (cùng màu vàng, cùng ô tình trạng) → đã khôi phục ngay K1 về 50000, 4 thẻ về 50.000 / 105.000 / 55.000 / 210%.
- Dọn cuối ca (gm): mỗi tháng xóa trống cả hai ô K1+K2 rồi Lưu một lần. Tháng 12 sau tải lại: Tổng ngân sách 0 / Tổng thực tế 105.000 / Chênh lệch — / Đã dùng —; K1 —/100.000/"Chưa có ngân sách", K2 —/5.000/"Chưa có ngân sách". Tháng 01/2027: 0/0/—/—; bảng biến mất, "Tháng này chưa có ngân sách và chưa có chi phí nào." Không xóa gì khác.

## Lỗi mới (Chuyển Claude Code)

- **A-01 (P3, quyền/UI):** uat.purchaser có mục "Tài chính" ở sidebar dù không có quyền nào trong khu Tài chính; mở vào chỉ thấy lỗi quyền. Kỳ vọng: không có mục này (như front_desk/chef/storekeeper/receiver/hk_supervisor/engineer).
- **D-01 (P3, UI):** không có thông báo "Đã lưu ngân sách." sau bất kỳ lần lưu ngân sách thành công nào (9 lần trong ca); dữ liệu vẫn lưu thật. Các thông báo khác trên cùng trang ("Chưa thay đổi gì để lưu.", "Đã sao chép 0 khoản mục.", lỗi nhập sai) đều hiện bình thường.

## Cần Duy quyết

1. **SoD phiếu xuất mục đích:** thủ kho vừa tạo vừa ghi sổ cả 2 phiếu PIS-...-0006/0007, hệ thống không chặn, không gợi ý người khác ghi sổ. Đây là đúng thiết kế hay thiếu SoD? (Đề bài chỉ nói "làm đúng luồng người tạo/người ghi sổ theo quy tắc (SoD)" mà không mô tả cụ thể cho phiếu xuất mục đích.)
2. **Chỉ có 2 khoản mục chi phí** (EC-T047, GUEST_SUPPLIES) nên không kiểm được D1-K3 (ngân sách 500.000 cho khoản mục chưa có chi phí) và D5 (xóa ngân sách K3). Có cần thêm khoản mục thứ ba để kiểm, hay chấp nhận?
3. **D-01 có cần sửa gấp không** (chỉ thiếu thông báo xác nhận sau khi lưu; dữ liệu lưu đúng).

## Quan sát (không phải lỗi)

- O-1: "Đã dùng" cắt ".0" khi tròn — thẻ tổng hiển thị "51%" (không phải "51,0%"), dòng K1 "50%" trong khi K2 "83,3%". Giá trị đúng, chỉ khác định dạng.
- O-2: khi chuyển sang tháng 2026-11, màn hình thoáng hiện nội dung tháng 2026-12 trong khi URL đã là `?month=2026-11`, sau ~2 giây tự cập nhật đúng (kiểu stale như COMP-01).
- O-3: sau mỗi lần bấm "Lưu ngân sách", bảng cập nhật chậm ~2–3 giây (lúc đầu vẫn số cũ, ô xám trong lúc lưu) — cần chờ trước khi đọc.
- O-4: lỗi giới hạn 12 tháng ở F4 là thông báo chung "Dữ liệu không hợp lệ…" — không nói rõ lý do là quá 12 tháng.
- O-5: dòng "Chưa phân khoản mục" hoạt động đúng khi có chi phí không phân khoản mục (tháng 11: 2.755.000 đ).
- O-6: sau lần 404 đầu tiên ở phần A, một phần tử alert tên "Không tìm thấy trang" còn xuất hiện trong cây phần tử của các trang sau (không nhìn thấy trên ảnh chụp) — "Không chắc" là vùng thông báo ẩn hay còn sót.
- O-7: sau đăng nhập ở phần E, trang "/" trắng ("Đang tải dữ liệu...") không đổi — phải tải lại 1 lần mới vào được tổng quan TEST47 (giống O-1 của Q310).
- O-8: form tạo phiếu xuất mục đích thứ hai tự giữ lại dữ liệu phiếu K1 — phải sửa tay từng trường sang K2.
- O-9: cột chênh lệch hiển thị không có dấu + ("50.000 đ" thay vì "+50.000 đ") — chỉ khác cách hiển thị, giá trị khớp.
- O-10: ô chọn tháng không gõ trực tiếp được (not_editable), nút bộ chọn tháng bị che — đổi tháng bằng phím mũi tên rồi bấm "Xem".
- O-11: cột chênh lệch ở thẻ tổng tháng 12 sau dọn hiển thị "—" khi tổng ngân sách = 0 (không phải số 0) — khớp với hành vi khi cả hai tổng đều 0 ở phần B.

## Dữ liệu giả lập (để Duy gom vào đợt dọn UAT)

- Phiếu xuất mục đích (ĐÃ GHI SỔ, không xóa được): PIS-TEST47-LE-2612-0006 (NVL0388 1 kg, EC-T047, 100.000 đ) và PIS-TEST47-LE-2612-0007 (NVL0561 1 cái, GUEST_SUPPLIES, 5.000 đ), cùng kho chính T047, ngày 2026-12-02, ghi chú "[GIẢ LẬP-Muse] xuat muc dich K1/K2", tạo + ghi sổ bởi uat.storekeeper.
- Tồn kho giảm do 2 phiếu trên: NVL0388 41 → 40 kg, NVL0561 199 → 198 cái (kho chính T047).
- Ngân sách đã dọn sạch: tháng 2026-12 và 2027-01 đều không còn ngân sách nào (K1/K2 đã xóa trống ô + Lưu); thực tế tháng 12 còn 105.000 đ (không xóa được). Tháng 2028-02: không có gì được lưu (chỉ có ô form chưa lưu 100000 lúc rời trang — trạng thái form, không phải dữ liệu).
- Thực tế tháng 11/2026 (2.965.000 đ, gồm "Chưa phân khoản mục" 2.755.000 đ) là dữ liệu có sẵn từ trước ca này, không phải do ca này tạo.

## Ghi chú phương pháp

- Không có lần đọc nào bị mâu thuẫn trong ca này (không cần đọc trọng tài như Q326 G3/Q328). Các số liệu quan trọng (thực tế, dự báo, 4 thẻ tổng, chênh lệch) đều được đối chiếu chéo giữa trang Ngân sách và RPT_OPEX, và giữa gm/owner/cost_controller.
- 390px không kiểm được (trình duyệt cloud không thu hẹp cửa sổ) — giống mọi ca trước.
