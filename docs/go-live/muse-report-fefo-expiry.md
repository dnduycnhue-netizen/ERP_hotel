# Báo cáo kiểm thử Q326 — Hạn dùng (FEFO)

- Ngày kiểm: Thứ Tư 02/12/2026 (T). T−2 = 30/11/2026; T+5 = 07/12/2026; T+60 = 31/01/2027.
- Nhánh báo cáo: `feat/muse-fefo-expiry`, tạo từ origin/main `604d587` (chứa Q326, merge `e9cf416`). Trong lúc kiểm, origin/main đã lên `81382dd` (Q328) và production đã phục vụ code mới — hành vi `?warehouse=abc` ở C6 phản ánh bản fix Q328 (xem O-11).
- Môi trường: Production https://erp-hotelhoian.vercel.app, khách sạn TEST47 (`b0000000-0000-4000-8000-000000000002`). Chỉ kiểm trên TEST47.
- Phương pháp: trình duyệt cloud (Environment 1), đăng nhập tay từng tài khoản UAT, đọc nguyên văn màn hình. Mật khẩu test dùng chung theo hướng dẫn của Duy; không ghi vào báo cáo.
- Kết quả chung: **B, A1–A3, C, D, E, F, G đều Đạt**, trừ 2 lỗi mới FE-01, FE-02 (P3, UI — Chuyển Claude Code) và 3 điểm "Cần Duy quyết". Không có lỗi P1/P2.

## 1. Bảng kết quả theo bước

### Phần B — Trang Hạn dùng khi chưa có lô (storekeeper, 16:32–16:33)

| Bước | Kết quả | Bằng chứng |
|---|---|---|
| B1 | Đạt | Tiêu đề "Hạn dùng (FEFO)"; mô tả "Lô đã hết hạn và sắp hết hạn theo kho. FEFO: hết hạn trước, xuất trước. Chỉ xem, không đổi tồn kho; lô đã hết hạn xử lý bằng phiếu hủy."; thẻ đếm 0/0; trạng thái trống "Chưa có dữ liệu" + "Không có lô nào đã hết hạn hoặc sắp hết hạn trong khoảng này."; "Trong vòng" mặc định "30 ngày tới" (đủ 5 lựa chọn 7/14/30/60/90); bộ lọc Kho mặc định "Tất cả kho" (23 kho); **KHÔNG có** form "Gợi ý xuất theo FEFO". |

### Phần A1 — Tạo mặt hàng quản lý theo lô (16:34–16:36)

| Bước | Kết quả | Bằng chứng |
|---|---|---|
| A1 (1) | Đạt (âm tính) | Tài khoản `uat.master_data@erp.internal` đăng nhập **thất bại**: "Email hoặc mật khẩu không chính xác." — tài khoản này **không tồn tại** (xem O-1). |
| A1 (2) | Đạt (âm tính) | uat.gm mở /master/items: **không có nút tạo** (khớp Q322). |
| A1 (3) | Đạt | uat.chief_accountant tạo mặt hàng: mã **SUA-FEFO**, tên "[GIẢ LẬP-Muse] Sữa FEFO", nhóm "TP - Thực phẩm tươi sống & khô", ĐVT "kg (Kilôgam)", trạng thái "Đang dùng", **"Theo dõi theo lô" đã tick** (xác nhận bằng cách mở lại form sửa — checkbox được chọn). Tổng danh mục 674 → 675. Không có toast xác nhận khi lưu (mẫu đã biết, O-3). |

### Phần A2 — Yêu cầu mua → đơn mua chợ (16:37–16:52)

| Bước | Kết quả | Bằng chứng |
|---|---|---|
| A2 PR | Đạt | Purchaser tạo **PR-TEST47-LE-2612-0015** (SUA-FEFO 29 kg, ngày cần 02/12/2026) → "Đã gửi duyệt."; gm duyệt bước "Quản lý" 16:39:49 (toast duyệt không quan sát được — "Không chắc"). |
| A2 PO | Đạt | Purchaser tạo **PO-TEST47-LE-2612-0014** từ PR: NCC T047, kênh "Mua chợ". Hộp thoại ghi chú: "Giá dòng đơn mua tự lấy theo thứ tự: hợp đồng khung → giá trần → giá tay (nhập ở bản nháp)." Chọn "Mua chợ" hiện cảnh báo "Có mặt hàng không được mua chợ theo danh mục. Chọn kênh mua chợ có thể bị chặn." (xem O-5). Bản nháp: "NHÁP", tổng 0 đ, dòng 29 kg × 0 đ "Giá tay". |
| A2 chặn gửi | Đạt (hành vi hệ thống) | Gửi duyệt bị chặn: "Đơn mua chợ còn dòng chưa có giá. Hãy nhập tổng tiền ước tính trước khi gửi duyệt."; nhập ước tính 0 → "Nhập số tiền lớn hơn 0." Agent không tự bịa giá. **Duy chốt 16:47: lấy 10.000đ/kg (29 kg = 290.000đ ước tính).** |
| A2 gửi + duyệt | Đạt | Nhập "Tổng ước tính" 290000 → "Đã lưu tổng ước tính." ("Tổng ước tính: 290.000 đ", tổng tiền vẫn 0 đ) → "Gửi duyệt" → "Đã gửi duyệt.", CHỜ DUYỆT, **2 bước** ("1 Quản lý — Chờ duyệt", "2 Tổng quản lý — Chờ duyệt"). GM duyệt bước 1 "Quản lý" 16:51:56 và bước 2 "Tổng quản lý" 16:52:03 (dòng giá tay thêm 1 bước quản lý). Chi tiết cuối: **PO-TEST47-LE-2612-0014 ĐÃ DUYỆT**, tổng 0 đ, ước tính 290.000 đ, NCC T047, Mua chợ, dòng 29 kg × 0 đ, đã nhận 0. Hộp duyệt cần tải lại mới cập nhật sau duyệt bước 2 (danh sách không tự mới — mẫu COMP-01, O-8). |

### Phần A3 — Nhận hàng 3 lô (16:52–17:01)

| Bước | Kết quả | Bằng chứng |
|---|---|---|
| A3 bước 0 | **Không kiểm được** | Purchaser mở chi tiết PO đã duyệt: **KHÔNG có nút "Gửi cho nhà cung cấp"** — chỉ có "Hủy đơn". Kiểm 4 lần (chi tiết, danh sách "Mua chợ", tải lại chi tiết, tìm chữ "Gửi" trên trang = 0 kết quả). PO vẫn "ĐÃ DUYỆT", không thông báo gửi. Xem FE-02. |
| A3 bước 1 | Đạt | Receiver (mobile /m/…/receive): PO-0014 trong "5 phiếu chờ nhận" ("PO-TEST47-LE-2612-0014 · NCC T047 · 1 dòng · Ngày hẹn giao: 02/12/2026 · Mua chợ"). Hộp "Mở phiếu nhận hàng" mặc định kho "Kho chính T047 (KHO-T047)" — đúng kho cả 3 phiếu. |
| A3 bước 2 | Đạt | Form mỗi phiếu chỉ cho 1 dòng (1 dòng PO) → **3 phiếu riêng**: **GRN-TEST47-LE-2612-0026** (FEFO-A, gross 4 / bì 0 / net 4 kg, hạn 30/11/2026); **GRN-TEST47-LE-2612-0027** (FEFO-B, gross 5 / bì 0 / net 5 kg, hạn 07/12/2026); **GRN-TEST47-LE-2612-0028** (FEFO-C, gross 20 / bì 0 / net 20 kg, hạn 31/01/2027). Ô hạn dùng dd/mm/yyyy (bấm từng đoạn ngày/tháng/năm rồi gõ; gõ trực tiếp bị từ chối "not_editable"). Ngày quá khứ 30/11/2026 của lô A **được chấp nhận, không lỗi** — không phải đổi sang 02/12. Lô A và B bị yêu cầu "Cần cân lại—Cân lại lần 2. Số lượng lệch quá dung sai so với đơn mua. Hãy cân lại để xác nhận số thực nhận." (nhận từng phần lệch so với PO) → cân lại lần 2 đúng số ("Lần cân: 2"); lô C khớp số còn lại → 1 lần cân. |
| A3 bước 3 | Đạt | Miễn ảnh 2 cấp (dòng + phiếu), lý do "[GIẢ LẬP-Muse] không có camera" (cả 2 cấp đều bắt buộc lý do). Ghi sổ bằng PIN receiver. Toast "Đã ghi sổ phiếu nhận hàng thành công." ×3. Sau phiếu 3, PO biến khỏi danh sách chờ nhận (đã nhận đủ 29/29 kg), còn "4 phiếu chờ nhận". |
| A3 bước 4 | Đạt | Storekeeper /inventory/stock lọc "SUA-FEFO": "1 tồn kho" — Kho chính T047, SUA-FEFO, **SỐ LÔ 3, TỒN KHO 29** — đúng kỳ vọng. |

### Phần C — Báo cáo hạn dùng (storekeeper, 17:01–17:03)

| Bước | Kết quả | Bằng chứng |
|---|---|---|
| C1 | Đạt | Mặc định 30 ngày / Tất cả kho: thẻ "Lô đã hết hạn" = 1, "Lô sắp hết hạn" = 1; đúng 2 dòng, A trước B (hạn tăng dần), C không hiện. A: Kho chính T047 \| SUA-FEFO · [GIẢ LẬP-Muse] Sữa FEFO \| FEFO-A \| 2026-11-30 \| "Quá hạn 2 ngày" \| 4 kg \| "Đã hết hạn" (đỏ, KHÔNG "Xuất trước"). B: … \| FEFO-B \| 2026-12-07 \| "5 ngày" \| 5 kg \| "Sắp hết hạn" (vàng) + nhãn "Xuất trước" (xám). Cột: Kho, Mặt hàng, Lô, Hạn dùng, Còn lại, Tồn, Tình trạng. |
| C2 | Đạt | 90 ngày → thêm C: 2027-01-31 \| "60 ngày" \| 20 kg \| "Sắp hết hạn" (vàng, KHÔNG "Xuất trước"); thẻ sắp hết hạn = 2, đã hết hạn vẫn 1; B vẫn là dòng duy nhất "Xuất trước". |
| C3 | Đạt | 7 ngày → vẫn A+B (B còn 5 ngày), thẻ 1/1; 14 ngày → như vậy. |
| C4 | Đạt | Kho "Kho bếp (Demo)" → bảng rỗng, thẻ 0/0, "Chưa có dữ liệu" / "Không có lô nào đã hết hạn hoặc sắp hết hạn trong khoảng này."; "Kho chính T047" → lại 2 dòng; "Tất cả kho" → 2 dòng. Lưu ý: kỳ giữ "14 ngày tới" từ C3 (không tự về 30 ngày). |
| C5 | Đạt | A 4 kg, B 5 kg, C 20 kg — đúng số lượng. Định dạng số lẻ kiểu Việt: **Không chắc** (cả 3 đều số nguyên, không có số lẻ để kiểm dấu phẩy). |
| C6 | Đạt | `?days=abc` / `?days=999` / `?days=0` → đều rơi về "30 ngày tới", 2 dòng, thẻ 1/1, không lỗi. `?warehouse=abc` → **không có trang lỗi chung**: kho tự về "Tất cả kho", 30 ngày, 2 dòng, thẻ 1/1, không thông báo lỗi — mã kho không hợp lệ bị bỏ qua lặng lẽ. Đây là bản fix Q328 ("sửa Hạn dùng ?warehouse sai định dạng", commit `da4d18b`) đã có trên main — điểm theo dõi của đề bài đã được xử lý êm. |

### Phần D — Gợi ý xuất FEFO (storekeeper, 17:03–17:05)

| Bước | Kết quả | Bằng chứng |
|---|---|---|
| D1 | Đạt | SL 8 → "Lấy theo thứ tự": 1) "Lô FEFO-B — lấy 5 (có 5) — 2026-12-07"; 2) "Lô FEFO-C — lấy 3 (có 20) — 2027-01-31"; "Có 4 đã hết hạn, không được gợi ý xuất."; KHÔNG lô A, KHÔNG dòng "Thiếu". |
| D2 | Đạt | SL 100 → B 5, C 20; "Thiếu 75 so với số cần xuất (chưa tính lô đã hết hạn)."; vẫn dòng hết hạn 4. |
| D3 | Đạt | SL 2 → chỉ B lấy 2 (có 5); không dòng Thiếu, không lô C. |
| D4 | Đạt trừ "0" | "2,5" → chấp nhận dấu phẩy, B lấy 2,5. "-1" → "Số lượng phải là số dương (tối đa 4 chữ số thập phân).". "abc" → cùng thông báo. Để trống → nút "Gợi ý" bị tắt. "1,23456" → bị chặn, cùng thông báo, không tự cắt/làm tròn. **"0" → KHÔNG hiện thông báo cụ thể, chỉ hiện "Dữ liệu không hợp lệ. Hãy kiểm tra lại các trường đã nhập."** (kiểm lại 2 lần, giống nhau). Xem FE-01. |
| D5 | Đạt | Tồn SUA-FEFO không đổi (3 lô / 29 kg) — gợi ý không trừ kho. Cảnh báo: /alerts của storekeeper hiện "Bạn chưa được cấp quyền nhận cảnh báo nào." nên không xác minh được số đếm qua /alerts; trước D, ô "Cảnh báo" trên bảng điều khiển Kho ghi "0 / 0 cần xử lý / Chưa có cảnh báo nào cần xử lý."; sau D không mở lại được bảng đó. Phần cảnh báo được xác minh bằng gm ở G2. |

### Phần E — Phân quyền (12 tài khoản, 16:41–16:48)

| Tài khoản | Tab "Hạn dùng" + trang | Kết quả |
|---|---|---|
| storekeeper | Có tab (sau "Tồn kho", trước "Phiếu nhận") + mở trang | Đạt |
| purchaser | Có tab + mở trang | Đạt |
| gm | Có tab + mở trang | Đạt |
| owner | Có tab + mở trang | Đạt |
| chef | Có tab + mở trang | Đạt — **cần đối chiếu thiết kế** (xem "Cần Duy quyết") |
| front_desk | Có tab + mở trang | Đạt — **cần đối chiếu thiết kế** |
| receiver | Không có menu Kho; URL trực tiếp → 404 "Không tìm thấy trang" / "Đường dẫn không tồn tại hoặc khách sạn này không nằm trong phạm vi truy cập của bạn." (không hiện chữ "stock.view_qty") | Đạt |
| accountant | Không có menu Kho; URL trực tiếp → 404 như trên | Đạt |
| chief_accountant | Không có menu Kho; URL trực tiếp → 404 như trên | Đạt |
| cost_controller | Không có menu Kho; URL trực tiếp → 404 như trên | Đạt |
| internal_audit | Không có menu Kho; URL trực tiếp → 404 như trên | Đạt |
| hk_attendant | Không có menu Kho; URL trực tiếp → 404 như trên | Đạt |

Kết luận E: 6 tài khoản thấy trang, 6 tài khoản 404. Trang chỉ hiển thị với người có `stock.view_qty` (suy ra từ mẫu chặn; thông báo 404 không nêu tên quyền).

### Phần F — Điện thoại và bố cục (storekeeper, 17:06–17:07)

| Bước | Kết quả | Bằng chứng |
|---|---|---|
| F1 | Đạt ở khổ quan sát được; **khổ 390px thật Không kiểm được** | Trình duyệt cloud không đổi được cỡ màn hình về 390px. Ở khung 1919×998: bảng 7 cột đủ chiều ngang, KHÔNG cuộn ngang, không cắt/chồng chữ; bộ lọc + nút "Xem" gọn 1 dòng; form FEFO dùng được (nhập 2 → nút chuyển xám sang đen, bấm → kết quả sau 1–2 giây: B lấy 2). Tồn A 4/B 5 nguyên sau thao tác. |
| F2 | Đạt | Thứ tự tab khu Kho: "Phiếu lĩnh, Điều chuyển, Xuất mục đích, Hủy hàng, Kiểm kê, Tồn kho, **Hạn dùng**, Phiếu nhận" — "Hạn dùng" ngay sau "Tồn kho", trước "Phiếu nhận". Tab đang chọn: chữ tím + gạch dưới tím; không tab nào tô nhầm. Bấm sang "Tồn kho" rồi quay lại: tab đổi đúng theo trang cả 2 chiều (chuyển trang chậm 1–2 giây, đọc lại thì đúng). Kết quả gợi ý FEFO vẫn còn sau khi quay lại. |

### Phần G — Không có tác dụng phụ (gm, 17:07–17:09)

| Bước | Kết quả | Bằng chứng |
|---|---|---|
| G1 | Đạt | /inventory/stock: KHO-T047 NVL0388 41 kg, NVL0152 10 kg, NVL0561 199 cái, NVL0021 18 kg, NVL0240 8 kg; Kho bếp NVL0561 6 cái, NVL0388 3 kg — **không đổi**. SUA-FEFO 29 kg, 3 lô, Kho chính T047. Trang ghi "47 tồn kho". |
| G2 | Đạt | /alerts: "Cảnh báo chưa xử lý (14)", chuông 14; mới nhất LINEN_LOSS 09:43 02-12 "Đồ vải giặt về thiếu 5.00%: LND-TEST47-LE-2612-0004" (Vàng, Chưa gửi). Tổng 16 dòng: LINEN_LOSS 2, MAINTENANCE_URGENT 1, SPIRIT_VARIANCE 1, MINIBAR 3, PERMISSION_CRITICAL_CHANGED 9. **KHÔNG có cảnh báo mới nào liên quan hạn dùng/FEFO.** Không bấm "Đánh dấu đã xử lý". |
| G3 | Đạt | Đọc kiểm chứng nút "Xử lý hết hạn" (xem ghi chú phương pháp). |

## 2. Lỗi mới — Chuyển Claude Code

### FE-01 (P3, UI) — Nhập số lượng 0 vào form gợi ý chỉ hiện thông báo chung
- Nhập "0" vào "Số lượng cần xuất" rồi bấm "Gợi ý": hiện "Dữ liệu không hợp lệ. Hãy kiểm tra lại các trường đã nhập." — không phải thông báo cụ thể "Số lượng phải là số dương (tối đa 4 chữ số thập phân)." như các trường hợp "-1", "abc", "1,23456" (đều hiện thông báo cụ thể). Đã kiểm lại 2 lần, kết quả giống nhau. Không có danh sách gợi ý trong cả 4 trường hợp. Lỗi nhỏ, chỉ không nhất quán thông báo.

### FE-02 (P3, UI) — Không tìm thấy nút "Gửi cho nhà cung cấp" trên chi tiết PO đã duyệt
- Tài khoản purchaser mở chi tiết PO-TEST47-LE-2612-0014 (trạng thái "ĐÃ DUYỆT"): chỉ có nút "Hủy đơn", không có nút "Gửi cho nhà cung cấp". Kiểm 4 lần (chi tiết, danh sách "Mua chợ", tải lại chi tiết, tìm chữ "Gửi" trên trang = 0 kết quả). Hướng dẫn trong hệ thống vẫn ghi bước "Gửi nhà cung cấp" ở màn hình "Đơn mua".
- **Luồng nhận hàng không bị chặn**: PO vẫn hiện trong danh sách chờ nhận trên mobile và đã nhận đủ 29/29 kg qua 3 GRN. Cần Claude Code đối chiếu: nút gửi nằm ở chỗ khác, chỉ hiện với trạng thái/vai trò khác, hay PO chợ bỏ qua bước gửi theo thiết kế — và cập nhật hướng dẫn trong hệ thống cho khớp.

## 3. Cần Duy quyết

1. **Chef và front_desk thấy trang Hạn dùng.** Cả hai đều có tab + mở được trang (Phần E). Nếu `stock.view_qty` không được cấp cho sm_kitchen / sm_frontdesk theo thiết kế thì đây là lỗi phân quyền; nếu có cấp thì đúng. Đề nghị Duy đối chiếu thiết kế phân quyền (cùng câu hỏi như R4-N3 / cost_controller vẫn chưa có `stock.view_qty`).
2. **PO chợ có được gửi duyệt với tổng ước tính 0 không?** Hệ thống chặn gửi duyệt PO chợ khi tổng tiền dòng = 0 và bắt nhập "Tổng ước tính" > 0 ("Nhập số tiền lớn hơn 0."). Đề bài kỳ vọng PO chợ "miễn giá". Duy đã chốt lấy 10.000đ/kg (290.000đ) cho ca kiểm này, nhưng quy tắc đứng là gì — giữ nguyên yêu cầu ước tính > 0, hay cho phép PO chợ gửi duyệt với ước tính 0?
3. **Cảnh báo "Có mặt hàng không được mua chợ theo danh mục" có đúng không?** Cảnh báo này hiện khi chọn kênh "Mua chợ" cho SUA-FEFO, dù form mặt hàng của SUA-FEFO đã tick cả hai kênh "Hợp đồng" và "Chợ". Cảnh báo không chặn (vẫn tạo và duyệt được PO), nhưng nội dung mâu thuẫn với dữ liệu kênh mua của mặt hàng.

## 4. Quan sát

- O-1: Tài khoản `uat.master_data@erp.internal` **không tồn tại** (đăng nhập báo "Email hoặc mật khẩu không chính xác."). Việc tạo mặt hàng phải làm bằng uat.chief_accountant.
- O-2: GM không có nút tạo mặt hàng trên /master/items (khớp Q322).
- O-3: Lưu mặt hàng không có toast xác nhận (mẫu đã biết); thành công chứng minh bằng tổng danh mục 674 → 675 và mở lại form sửa.
- O-4: Danh sách /master/items **không có cột quản lý theo lô** — chỉ kiểm được qua form sửa.
- O-5: Cảnh báo kênh "Mua chợ" (xem mục 3, điểm 3).
- O-6: PO có dòng giá tay có **2 bước duyệt** (Quản lý + Tổng quản lý) — đúng quy tắc giá tay.
- O-7: Sau đăng nhập, trang chủ hiện "Đang tải dữ liệu…" rồi trống ~5 giây, cần tải lại (mẫu đã biết từ Q310).
- O-8: Hộp duyệt cần tải lại mới cập nhật sau duyệt bước 2 (danh sách không tự mới — cùng họ COMP-01).
- O-9: Form nhận hàng mỗi phiếu chỉ cho 1 dòng (1 dòng PO) → 3 lô phải nhận bằng 3 GRN riêng. Nhận từng phần lệch so với PO kích hoạt bắt buộc cân lại lần 2 ("Cần cân lại—Cân lại lần 2. Số lượng lệch quá dung sai so với đơn mua.").
- O-10: Ngày hạn dùng trong quá khứ (30/11/2026) được chấp nhận khi nhận hàng, không lỗi.
- O-11: `?warehouse=abc` được xử lý êm (về "Tất cả kho") — điểm theo dõi của đề bài đã được fix Q328 xử lý; **không phải lỗi mới**.
- O-12: Định dạng số lẻ kiểu Việt chưa kiểm được (cả 3 lô đều số nguyên).
- O-13: Bộ lọc "Trong vòng" giữ nguyên giá trị đã chọn khi đổi kho (giữ "14 ngày tới" từ C3, không tự về 30 ngày).
- O-14: Storekeeper **không có quyền xem /alerts** ("Bạn chưa được cấp quyền nhận cảnh báo nào.") — phần kiểm cảnh báo của D5 được xác minh bằng gm ở G2.
- O-15: Khổ 390px thật không kiểm được (trình duyệt cloud không đổi được cỡ màn hình).
- O-16: Sau mỗi lần điền số lượng gợi ý, danh sách gợi ý cũ bị xóa, nút "Gợi ý" mờ trong giây lát, kết quả hiện sau 1–5 giây. Thông báo lỗi đỏ từ trường hợp "abc" vẫn còn hiển thị sau khi xóa trống ô.
- O-17: Sau một số lần đăng nhập ở Phần E, trang chủ thoáng hiện toast "Hạn dùng (FEFO)" hoặc "Không tìm thấy trang" — "Không chắc" ý nghĩa, không ảnh hưởng kết quả.
- O-18: Trang tồn kho ghi tổng "47 tồn kho" (đã gồm dòng SUA-FEFO mới).

## 5. Ghi chú phương pháp (không phải lỗi sản phẩm)

- **Nút "Xử lý hết hạn" — lần đọc ở Phần D là đọc nhầm.** Phần D báo "Nút 'Xử lý hết hạn' hiển thị bị tắt (mờ)". Phần F tìm chữ "Xử lý" toàn trang thì không thấy nút này. Phần G3 (đọc kiểm chứng, gm) tìm trong trang cụm chính xác "Xử lý hết hạn" = 0 kết quả; "Xử lý" chỉ xuất hiện ở mô tả trang ("lô đã hết hạn xử lý bằng phiếu hủy.") và trong dropdown kho ("Kho cách ly chờ xử lý"); liệt kê toàn trang từ trên xuống dưới cho thấy nút bị tắt duy nhất là "Gợi ý" (do ô số lượng trống). Kết luận: **không có nút "Xử lý hết hạn" trên trang** — lần đọc ở D đã nhầm nút "Gợi ý" đang tắt thành nút này. Ghi vào đây để lần kiểm sau không lặp lại.

## 6. Dữ liệu giả lập đã tạo (để Duy dọn trước go-live thật)

- Mặt hàng **SUA-FEFO** "[GIẢ LẬP-Muse] Sữa FEFO" (kg, quản lý theo lô, Đang dùng) — tổng danh mục nay 675.
- **PR-TEST47-LE-2612-0015** (SUA-FEFO 29 kg, ngày cần 02/12/2026) — ĐÃ DUYỆT.
- **PO-TEST47-LE-2612-0014** (NCC T047, Mua chợ, dòng 29 kg × 0 đ, Tổng ước tính 290.000 đ) — ĐÃ DUYỆT.
- **GRN-TEST47-LE-2612-0026** (lô FEFO-A, 4 kg, hạn 30/11/2026), **GRN-TEST47-LE-2612-0027** (lô FEFO-B, 5 kg, hạn 07/12/2026), **GRN-TEST47-LE-2612-0028** (lô FEFO-C, 20 kg, hạn 31/01/2027) — cả 3 đã ghi sổ, kho Kho chính T047.
- Tồn SUA-FEFO: **29 kg / 3 lô** ở Kho chính T047. **Lô FEFO-A (4 kg) đã hết hạn từ 30/11/2026** — để Duy tự hủy bằng phiếu hủy của mình; tau không tự hủy hay chuyển kho lô này.
- Không có cảnh báo mới nào được tạo bởi ca kiểm này; không có chứng từ nào khác được tạo bởi trang Hạn dùng (trang chỉ đọc + gợi ý, không trừ kho).
