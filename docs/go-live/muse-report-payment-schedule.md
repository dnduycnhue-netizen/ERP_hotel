# Báo cáo kiểm chức năng Lịch thanh toán (Q318)

- **Main:** ff325cf (kiểm bằng git fetch trước ca; "Q318: sinh lai database.types sau khi ap migration 607" ← c7bbff1 Merge feat/q318-payment-schedule ← 3df42a3 Q318: lich thanh toan (chi doc): migration, RPC, pgTAP 14/14, tab Tai chinh)
- **Site:** https://erp-hotelhoian.vercel.app — chỉ TEST47 (b0000000-0000-4000-8000-000000000002)
- **Thời gian:** 01/12/2026, 16:21–16:32 (giờ Asia/Ho_Chi_Minh), hôm nay = 01/12/2026. 4 task trình duyệt tuần tự, cloud Environment 1.
- **Tài khoản:** uat.* (hạn 13/12/2026). Mật khẩu/PIN do Duy cung cấp, không ghi vào file/log/ảnh.
- **Màn chỉ đọc:** không tạo đề nghị thanh toán, không duyệt hóa đơn, không đánh dấu đã chi. Phần E (tùy chọn, duyệt HĐ 0000461) **KHÔNG làm** — Duy chưa xác nhận trong chat.
- **Dữ liệu nền (Claude Code kiểm 01/12/2026):** công nợ mở chỉ có SUP0004 "Công ty TNHH Thịt Mẫu Sạch Quảng Nam": 850.000 đ (HĐ 0000457) + 900.000 đ (HĐ 0000458), cả hai hạn 14/12/2026. Đề nghị PAY-TEST47-LE-2611-0002 (SUP0004, 900.000 đ, hạn 14/12/2026, "Đã duyệt", chưa chi); PAY-…-0001 (SUP0001) đã chi. Chưa có lịch hợp đồng dịch vụ. HĐ 0000460, 0000461, 0000462, 0000124 "Đã khớp" nhưng chưa duyệt nên chưa vào công nợ.

## 1. Bảng A1–A4, B1–B7, C1–C5, D1

| Bước | Kết quả | Bằng chứng |
|---|---|---|
| A1 accountant thấy tab + mở được | Đạt | Tab "Lịch thanh toán" CÓ, vị trí thứ 4, ngay sau "Công nợ". Thanh tab: Tổng quan tài chính, Hóa đơn, Công nợ, Lịch thanh toán, Tạm ứng, Đề nghị thanh toán, Bảng kê không hóa đơn, Xuất file. URL /finance/schedule. Tiêu đề "Lịch thanh toán"; mô tả: "Công nợ còn phải trả theo tuần đến hạn, phần đã có đề nghị thanh toán và khoản dịch vụ định kỳ sắp đến hạn chưa có hóa đơn. Tính đến ngày 01/12/2026." — có câu "Tính đến ngày 01/12/2026." Đủ 7 thẻ tổng (xem mục 2) |
| A2 owner thấy tab + mở được | Đạt | Giống hệt A1: tab có, vị trí thứ 4, mở được, tiêu đề/mô tả giống hệt, 7 thẻ giống hệt cả thứ tự và số tiền |
| A3 chief_accountant / gm / cost_controller / purchaser | Đạt | Cả 4 đều KHÔNG thấy tab. chief_accountant: có khu Tài chính, tab gồm Tổng quan tài chính, Hóa đơn, Công nợ, Đề nghị thanh toán, Bảng kê không hóa đơn, Xuất file — không có "Lịch thanh toán"; gõ thẳng URL: "Không thể tải dữ liệu" / "Bạn chưa được cấp quyền ap.view để thực hiện thao tác này." gm: có khu Tài chính, tab thêm "Tạm ứng" so với chief_accountant, không có "Lịch thanh toán"; gõ thẳng URL: cùng thông báo ap.view. cost_controller: KHÔNG có khu Tài chính trong menu; gõ thẳng URL: "Không tìm thấy trang" / "Đường dẫn không tồn tại hoặc khách sạn này không nằm trong phạm vi truy cập của bạn." purchaser: có khu Tài chính nhưng tab chỉ có "Tổng quan tài chính" + "Xuất file"; gõ thẳng URL: thông báo ap.view (trang Tổng quan tài chính còn hiện "Bạn chưa được cấp quyền quản lý hoặc duyệt hóa đơn.") |
| A4 storekeeper / receiver / bartender | Đạt | Cả 3 đều KHÔNG có khu Tài chính trong menu; gõ thẳng URL đều ra 404 "Không tìm thấy trang" / "Đường dẫn không tồn tại hoặc khách sạn này không nằm trong phạm vi truy cập của bạn." |
| B1 7 thẻ tổng (accountant) | Đạt | Tất cả khớp kỳ vọng (xem mục 2) |
| B2 Nhóm theo hạn | Đạt | Chỉ 2 nhóm hiển thị: "Quá hạn" 0 đ (MỞ SẴN, nội dung "Không có khoản nào.") và "Tuần 2 · 08/12/2026 – 14/12/2026" 1.750.000 đ (ban đầu ĐÓNG). "Tuần 1" KHÔNG hiển thị (0 đ) — đúng kỳ vọng "không hiện nhóm 0 đồng, trừ Quá hạn"; kỳ vọng "Tuần 1 mở sẵn nếu hiển thị" không áp dụng |
| B3 Mở nhóm "Tuần 2" | Đạt | 1 dòng: "Công ty TNHH Thịt Mẫu Sạch Quảng Nam", 1.750.000 đ, hạn sớm nhất 14/12/2026. Xem O-2 (mã SUP0004 không hiển thị) và O-5 (ảnh chụp không đính kèm) |
| B4 Đề nghị thanh toán đang chờ | Đạt | 1 dòng: PAY-TEST47-LE-2611-0002, "Công ty TNHH Thịt Mẫu Sạch Quảng Nam", 900.000 đ, hạn 14/12/2026, "Đã duyệt, chờ chi" |
| B5 Dịch vụ định kỳ sắp đến hạn | Đạt | Nguyên văn: "Không có khoản dịch vụ nào sắp đến hạn." |
| B6 Đối chiếu chéo Công nợ / Đề nghị | Đạt | (a) Trang Công nợ: "Còn phải trả: 1.750.000 đ", "Quá hạn: 0 đ". SUP0004: PHẢI TRẢ 1.750.000 đ, ĐÃ TRẢ 0 đ, CÒN NỢ 1.750.000 đ, CHƯA ĐẾN HẠN 1.750.000 đ, các cột quá hạn 0 đ. Sổ chi tiết: 2 hóa đơn SUP0004 hạn 2026-12-14 (900.000 đ + 850.000 đ = 1.750.000 đ). SUP0001: phải trả 1.000.000 đ, đã trả 1.000.000 đ, còn nợ 0 đ. KHỚP thẻ "Còn phải trả". (b) Trang Đề nghị thanh toán: PAY-TEST47-LE-2611-0002, SUP0004, 900.000 đ, hạn 2026-12-14, "ĐÃ DUYỆT" — KHỚP (trang này chỉ ghi "ĐÃ DUYỆT", không có cụm "chờ chi"). Trang này còn PAY-…-0001 (SUP0001, 1.000.000 đ, "ĐÃ THANH TOÁN") |
| B7 Định dạng | Đạt | Tiền có "đ" + dấu chấm ngăn nghìn (1.750.000 đ, 900.000 đ, 850.000 đ, 0 đ); ngày dd/mm/yyyy trên Lịch thanh toán (08/12/2026 – 14/12/2026, 14/12/2026); không có NaN/undefined/null. Xem O-3 (trang Công nợ/Đề nghị dùng yyyy-mm-dd) |
| B8 Đối chiếu bằng owner | Đạt | Owner giống hệt accountant: 7 thẻ y nguyên, 2 nhóm y nguyên, cùng 1 dòng đề nghị chờ, cùng câu dịch vụ |
| C1 Link "Tạo đề nghị thanh toán →" | Đạt | Link có ở đầu trang, nguyên văn "Tạo đề nghị thanh toán →". Bấm → sang /finance/payment-requests (khoảng 3–5 giây), tiêu đề "Đề nghị thanh toán", 2 dòng (PAY-…-0002 900.000 đ 2026-12-14 ĐÃ DUYỆT; PAY-…-0001 1.000.000 đ 2026-12-14 ĐÃ THANH TOÁN). KHÔNG tạo đề nghị. Back ~1 giây về đúng Lịch thanh toán, hiện đủ 7 thẻ + 2 nhóm |
| C2 Tab được tô khi ở trang | Đạt | Tab "Lịch thanh toán" được tô (chữ màu tím, gạch chân tím phía dưới), vị trí thứ 4 sau "Công nợ". Đủ 8 tab theo thứ tự A1 |
| C3 Cửa sổ hẹp | Không kiểm được | Không đổi được cỡ cửa sổ trên trình duyệt cloud — không kiểm được bố cục hẹp, số cột thẻ, cuộn ngang bảng |
| C4 Trạng thái tải / lỗi / rỗng | Đạt (một phần) | Chữ tải bắt được: "Đang tải dữ liệu…" — KHÔNG phải "Đang tải lịch thanh toán…" (xem O-4). Không gặp lỗi nào. Trạng thái rỗng "Hiện không có công nợ nào còn phải trả." không thấy (trang có dữ liệu) |
| C5 Thời gian mở / tải lại | Đạt | Mở trang lần đầu khoảng 1–2 giây đến khi hiện đủ 7 thẻ. Tải lại khoảng 1–2 giây, hiện đủ nội dung |
| D1 Nhãn "Tuần N" | Đạt | Chỉ 2 nhóm hiển thị, nguyên văn: "Quá hạn" 0 đ và "Tuần 2 · 08/12/2026 – 14/12/2026" 1.750.000 đ. "Tuần 1 · 01/12/2026 – 07/12/2026" và mọi tuần khác KHÔNG hiển thị. "Không chắc": nhóm tuần chỉ hiện khi có số tiền > 0 hay luôn hiện đủ các tuần — chỉ ghi điều quan sát được |

## 2. Bảng thẻ tổng — số thực thấy vs kỳ vọng (01/12/2026)

| Thẻ | Kỳ vọng | Thực thấy (accountant) | Thực thấy (owner) | Kết quả |
|---|---|---|---|---|
| Còn phải trả | 1.750.000 đ | 1.750.000 đ | 1.750.000 đ | Đạt |
| Quá hạn | 0 đ | 0 đ | 0 đ | Đạt |
| Đến hạn 7 ngày | 0 đ | 0 đ | 0 đ | Đạt |
| Đến hạn 30 ngày | 1.750.000 đ | 1.750.000 đ | 1.750.000 đ | Đạt |
| Đã có đề nghị | 900.000 đ | 900.000 đ | 900.000 đ | Đạt |
| Chưa có đề nghị | 850.000 đ | 850.000 đ | 850.000 đ | Đạt |
| Dịch vụ sắp đến hạn (chưa hóa đơn) | 0 đ | 0 đ | 0 đ | Đạt |

## 3. Bảng quyền xem

| Tài khoản | Thấy khu Tài chính | Thấy tab "Lịch thanh toán" | Mở được trang | Nguyên văn khi gõ thẳng URL |
|---|---|---|---|---|
| uat.accountant | Có | CÓ (vị trí 4, sau "Công nợ") | CÓ | — |
| uat.owner | Có | CÓ (vị trí 4, sau "Công nợ") | CÓ | — |
| uat.chief_accountant | Có | KHÔNG | KHÔNG | "Không thể tải dữ liệu" / "Bạn chưa được cấp quyền ap.view để thực hiện thao tác này." |
| uat.gm | Có | KHÔNG | KHÔNG | "Không thể tải dữ liệu" / "Bạn chưa được cấp quyền ap.view để thực hiện thao tác này." |
| uat.cost_controller | KHÔNG | KHÔNG | KHÔNG | "Không tìm thấy trang" / "Đường dẫn không tồn tại hoặc khách sạn này không nằm trong phạm vi truy cập của bạn." |
| uat.purchaser | Có (chỉ 2 tab) | KHÔNG | KHÔNG | "Không thể tải dữ liệu" / "Bạn chưa được cấp quyền ap.view để thực hiện thao tác này." |
| uat.storekeeper | KHÔNG | KHÔNG | KHÔNG | "Không tìm thấy trang" / "Đường dẫn không tồn tại hoặc khách sạn này không nằm trong phạm vi truy cập của bạn." |
| uat.receiver | KHÔNG | KHÔNG | KHÔNG | "Không tìm thấy trang" / "Đường dẫn không tồn tại hoặc khách sạn này không nằm trong phạm vi truy cập của bạn." |
| uat.bartender | KHÔNG | KHÔNG | KHÔNG | "Không tìm thấy trang" / "Đường dẫn không tồn tại hoặc khách sạn này không nằm trong phạm vi truy cập của bạn." |

Hai dạng chặn: tài khoản có khu Tài chính nhưng thiếu ap.view → thông báo thiếu quyền ap.view; tài khoản không có khu Tài chính → trang 404 "Không tìm thấy trang".

## 4. Đối chiếu chéo B6 — Lịch thanh toán vs Công nợ vs Đề nghị thanh toán

| Hạng mục | Lịch thanh toán | Công nợ (/finance/payables) | Đề nghị thanh toán (/finance/payment-requests) | Kết quả |
|---|---|---|---|---|
| Còn phải trả (SUP0004) | 1.750.000 đ | PHẢI TRẢ 1.750.000 đ, ĐÃ TRẢ 0 đ, CÒN NỢ 1.750.000 đ; sổ chi tiết 900.000 đ + 850.000 đ, hạn 2026-12-14 | — | KHỚP |
| Đề nghị PAY-TEST47-LE-2611-0002 | 900.000 đ, hạn 14/12/2026, "Đã duyệt, chờ chi" | — | 900.000 đ, hạn 2026-12-14, "ĐÃ DUYỆT" | KHỚP (số tiền, NCC, hạn; trạng thái ghi khác chữ: trang Đề nghị chỉ ghi "ĐÃ DUYỆT", không có cụm "chờ chi") |
| Tổng còn phải trả | 1.750.000 đ | "Còn phải trả: 1.750.000 đ", "Quá hạn: 0 đ" | — | KHỚP |

## 5. Lỗi mới

### Chuyển Claude Code

Chưa có — không phát hiện lỗi chức năng nào. Mọi số liệu đều khớp kỳ vọng và khớp chéo giữa 3 trang.

### Cần Duy quyết

- **Q318-01 (Cần Duy quyết): kế toán trưởng không thấy tab Lịch thanh toán.** uat.chief_accountant — người duyệt thanh toán — không có quyền ap.view nên không thấy tab "Lịch thanh toán" và gõ thẳng URL bị chặn ("Bạn chưa được cấp quyền ap.view để thực hiện thao tác này."). Đây đúng với thiết kế quyền hiện tại (tab chỉ hiện cho ap.view), nhưng Duy cần quyết: có cấp ap.view cho kế toán trưởng (và/hoặc GM) để họ xem được lịch thanh toán hay không. Nếu Duy quyết cấp, cần kiểm lại sau khi cấp.

### Ghi nhận (quan sát, chưa đủ kết luận là lỗi)

- **O-1:** điều hướng mềm chậm — bấm "Tài chính" lần đầu màn không đổi ngay, sau ~5 giây mới tự chuyển (lặp lại giống hệt ở cả accountant và owner, A1); bấm tab "Công nợ" lần đầu không chuyển, bấm lần 2 mới sang (B6); bấm link "Tạo đề nghị thanh toán →" mất 3–5 giây mới sang trang (C1). Kiểu chậm này đã thấy ở các ca trước (sidebar/tab thường cần 2 lần bấm).
- **O-2:** bảng nhóm "Tuần 2" chỉ hiện tên NCC "Công ty TNHH Thịt Mẫu Sạch Quảng Nam", KHÔNG hiện mã "SUP0004" (mã chỉ thấy ở trang Công nợ).
- **O-3:** trang Công nợ và trang Đề nghị thanh toán dùng định dạng ngày yyyy-mm-dd (2026-12-14), khác dd/mm/yyyy của trang Lịch thanh toán (14/12/2026).
- **O-4:** chữ khi tải là "Đang tải dữ liệu…" (chữ chung toàn app), không phải "Đang tải lịch thanh toán…" như kỳ vọng trong brief.
- **O-5:** B3 — agent báo đã chụp ảnh màn hình nhóm "Tuần 2" nhưng ảnh không đính kèm trong handoff; báo cáo này không có file ảnh.
- **O-6:** chỉ nhóm "Quá hạn" và các tuần có số tiền > 0 mới hiển thị; "Tuần 1 · 01/12/2026 – 07/12/2026" (0 đ) không hiển thị. "Không chắc" đây có phải quy tắc thiết kế hay không — chỉ ghi điều quan sát được.
- **O-7:** trạng thái đề nghị ghi khác chữ giữa 2 trang: Lịch thanh toán "Đã duyệt, chờ chi", trang Đề nghị thanh toán "ĐÃ DUYỆT" (cùng một đề nghị PAY-TEST47-LE-2611-0002).

## 6. Dữ liệu tạo/đổi

Không có — màn chỉ đọc, không tạo đề nghị, không duyệt hóa đơn, không đánh dấu đã chi. Phần E không làm (Duy chưa xác nhận).
