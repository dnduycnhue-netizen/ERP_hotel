# Báo cáo kiểm thử Q328 — Phân phòng buồng phòng + đối soát

- Main: `81382dd` ("Merge feat/q328-hk-assignments: Q328 phan phong buong phong", chứa migration 616 + types d11f288).
- Ngày nghiệp vụ T: **thứ Tư 02/12/2026**. Khách sạn: **TEST47** (`b0000000-0000-4000-8000-000000000002`), site https://erp-hotelhoian.vercel.app.
- Chạy: 02/12/2026, 17:10–17:45 giờ VN. Trình duyệt cloud, Environment 1, tuần tự 1 task; đăng nhập gõ tay (uat.* / mật khẩu test chung).
- Nhánh báo cáo: `feat/muse-hk-assignments`. Log làm việc: `~/workspace/hk-assignments/log.md`.

## Kết quả tổng

| Phần | Kết quả |
|---|---|
| A — Quyền và menu (13 tài khoản) | **Đạt** (13/13 khớp kỳ vọng) |
| B — Phân phòng | **Đạt trừ B8** (B1–B7 đạt; B8: `?date=2026-13-45` ra trang lỗi thay vì về hôm nay → HK-03) |
| C — Tạo hoạt động dọn phòng | **Đạt** |
| D — Đối soát | **Đạt trừ D1/D5** (cột "Phải dọn lại" lệch cả hai hàng → HK-01; "Phút/phòng" lệch trong sai số đo, xem O-2) |
| E — Bảo mật / an toàn | **Đạt** (E1, E2, E3) |
| F — Bố cục + dọn cuối ca | **Đạt** (F1, F2; dọn xong cả 2 ngày) |

**Lỗi mới: 3** — HK-01 (P2, logic đối soát), HK-02 (P2, UI — form cũ khi đổi ngày, tái hiện 3 lần, đã gây tạo phân phòng ngày mai ngoài ý muốn), HK-03 (P3, UI — URL ngày sai định dạng). Cả 3 **Chuyển Claude Code**. Không có mục nào "Cần Duy quyết".

## Bối cảnh đã dùng

- 5 phòng thử: **R1 = 101, R2 = 102, R3 = 103, R4 = 104, R5 = 105**. Ban đầu cả 5 "Sạch".
- Người: **A = UAT Nhân viên buồng** (`uat.hk_attendant@erp.internal`), **S = UAT Giám sát buồng** (`uat.hk_supervisor@erp.internal`).
- Phân phòng ngày 02/12: 101, 102, 103 → A; 104 → S; 105 chưa giao ai.
- Lịch bấm nút (phần C, giờ:phút): A — 101 "Nhận dọn" 17:25 → "Dọn xong" 17:27 (2 phút); A — 102 "Nhận dọn" 17:28 → "Dọn xong" 17:29 (1 phút); A — 104 "Nhận dọn" 17:29 → "Dọn xong" 17:30 (1 phút); S — 105 "Nhận dọn" 17:31 → "Dọn xong" 17:32 (1 phút); S — 101 "Đã kiểm" 17:32; lễ tân — 102 "Đánh dấu bẩn" 17:33.
- Trạng thái cuối 5 phòng (không đổi từ 17:35 đến hết ca): **101 Đã kiểm, 102 Bẩn, 103 Bẩn, 104 Sạch, 105 Sạch**.
- Tính tay Phút/phòng: A = (2+1+1)/3 ≈ **1,3**; S = 1/1 = **1,0**.

## Phần A — Quyền và menu (17:10–17:17) — Đạt

| Tài khoản | Kết quả |
|---|---|
| hk_supervisor ("UAT Giám sát buồng"), hk_attendant ("UAT Nhân viên buồng"), gm ("UAT Tổng quản lý") | Trang đầy đủ: bảng chọn nhân viên 30 phòng (cột Phòng, Tầng, Trạng thái, Nhân viên), nút "Lưu phân phòng", bảng "Đối soát theo nhân viên — 2026-12-02" ("Chưa có dữ liệu") |
| owner ("UAT Chủ đầu tư"), internal_audit ("UAT Kiểm soát nội bộ"), cost_controller ("UAT Cost Controller") | Chỉ đối soát: ô ngày + bảng đối soát, KHÔNG bảng chọn, KHÔNG nút lưu |
| front_desk, engineer, storekeeper, receiver, purchaser, accountant, chef | 404 nguyên văn: "Không tìm thấy trang" / "Đường dẫn không tồn tại hoặc khách sạn này không nằm trong phạm vi truy cập của bạn." + nút "Về trang chủ"; KHÔNG hiện chữ "hk.assign" |

- hk_attendant có quyền gán qua nhóm buồng phòng (đúng như đề bài lưu ý — không phải lỗi mới).
- Menu Buồng phòng của internal_audit/cost_controller có 3 mục (Đồ vải giặt, Phân phòng, Minibar — Buồng phòng), không chỉ mỗi "Phân phòng" như đề bài phỏng đoán.
- Nhóm Buồng phòng: hk_supervisor/hk_attendant = Đồ vải giặt, Phân phòng, Minibar — Buồng phòng, Trạng thái phòng, Tiêu chuẩn phòng, Ca xe đẩy; gm thêm Minibar — Lễ tân, Số liệu PMS ngày; owner = Đồ vải giặt, Phân phòng, Minibar — Buồng phòng, Trạng thái phòng; front_desk = Minibar — Lễ tân, Số liệu PMS ngày, Trạng thái phòng; engineer chỉ Trạng thái phòng; accountant chỉ Số liệu PMS ngày; storekeeper/receiver/purchaser/chef không có nhóm Buồng phòng.
- Quan sát: một toast "Không tìm thấy trang" từ các lần kiểm 404 còn kẹt trong khung nội dung qua các lần đăng nhập sau (từ front_desk trở đi) — không ảnh hưởng kết quả.

## Phần B — Phân phòng (17:18–17:24) — Đạt trừ B8

| Bước | Kết quả |
|---|---|
| B1 | Đạt. 30 phòng (101–110, 201–214, 301–306), lúc đầu tất cả "Sạch"; mọi ô chọn mặc định "Chưa giao". Dropdown nhân viên đúng 4 lựa chọn, nguyên văn: "Chưa giao", "Test Housekeeping", "UAT Giám sát buồng", "UAT Nhân viên buồng" (không có lễ tân/kế toán/thủ kho). Bảng đối soát lúc đầu: "Chưa có dữ liệu", "Ngày này chưa có phòng được giao hay phòng nào được dọn.", "Phòng được dọn nhưng không ai được giao: 0", "Phòng giao cho người này nhưng người khác dọn: 0". |
| B2 | Đạt. Lễ tân "Đánh dấu bẩn" cả 5 phòng 101–105 (toast "Đã cập nhật trạng thái phòng." mỗi lần); bộ đếm: Bẩn 5, Đang dọn 0, Sạch 25, Đã kiểm 0, Hỏng 0; mỗi phòng "Cập nhật bởi UAT Lễ tân lúc 17:19 02-12". |
| B3 | Đạt. Giao 101, 102, 103 → A; 104 → S; 105 "Chưa giao"; lưu → "Đã lưu phân phòng."; tải lại giữ nguyên. **Nhưng bảng đối soát sau lưu đã lệch: S "Phải dọn lại" = 1, A "Phải dọn lại" = 3 — ngay sau khi giao, chưa ai dọn phòng (xem HK-01).** Các ô khác: S Được giao 1 / Chưa dọn 1; A Được giao 3 / Chưa dọn 3; Phút/phòng "—" cả hai. |
| B4 | Đạt. Lưu không thay đổi gì → "Chưa thay đổi gì để lưu." |
| B5 | Đạt. 103 → S → lưu (S Được giao 2, A Được giao 2); 103 → A → lưu (S 1, A 3); 103 → "Chưa giao" → lưu (S 1, A 2); cuối 103 → A → lưu (S 1, A 3). Tải lại đều giữ đúng. |
| B6 | Đạt (có 2 hiện tượng, xem HK-02 và O-3). Ngày mai 03/12: ô chọn dùng được. Khi mở ngày mai, form hiển thị sẵn giống phân phòng hôm nay (101=A, 102=A, 103=A, 104=S, 105="Chưa giao") dù bảng đối soát ghi "Chưa có dữ liệu". Lưu ngày mai → "Đã lưu phân phòng."; tải lại: R1 = A ngày mai (đối soát 03/12: S Được giao 1, A Được giao 3; "Phải dọn lại" = 0 cả hai). Dọn ngày mai: 101 → "Chưa giao" + lưu → 03/12 còn S Được giao 1, A Được giao 2 (102, 103 = A; 104 = S — **vẫn giao cho ngày mai, chưa dọn**). Mở lại hôm nay: sau tải lại, phân phòng hôm nay không đổi. |
| B7 | Đạt. 01/12/2026: tiêu đề "Phân phòng — 2026-12-01", "Ngày này chỉ xem, không phân phòng được.", 30 ô chọn đều bị tắt (hiện "Chưa giao"), KHÔNG nút "Lưu phân phòng", bảng đối soát "Chưa có dữ liệu". 04/12/2026 (T+2) tương tự. Cột "Trạng thái" ở ngày chỉ xem vẫn hiện trạng thái hiện tại (101–105 "Bẩn"). |
| B8 | **Đạt một phần → HK-03.** `?date=abc` → về hôm nay (tiêu đề "Phân phòng — 2026-12-02", URL vẫn giữ `?date=abc`, không lỗi); `?date=` (trống) → về hôm nay tương tự. **`?date=2026-13-45` → KHÔNG về hôm nay: trang lỗi "Không thể tải dữ liệu" / "Đã xảy ra lỗi. Vui lòng thử lại; nếu lỗi tiếp diễn, hãy liên hệ quản trị viên." (vẫn còn sau khi chờ thêm 2 giây).** |

## Phần C — Tạo hoạt động dọn phòng (17:25–17:35) — Đạt

| Bước | Kết quả |
|---|---|
| C1 | Đạt. Khối "Phòng được giao hôm nay" của A (điện thoại `/m/.../rooms`) liệt kê đúng 3 phòng: "101 · Bẩn", "102 · Bẩn", "103 · Bẩn" — không thừa, không thiếu. A: 101 "Nhận dọn" 17:25 → "Dọn xong" 17:27 (Sạch); 102 "Nhận dọn" 17:28 → "Dọn xong" 17:29 (Sạch); 104 (giao cho S) "Nhận dọn" 17:29 → "Dọn xong" 17:30 (Sạch) — **không chặn, không cảnh báo**. 103 để nguyên "Bẩn". Sau mỗi lần bấm, các nút tạm disabled trong lúc xử lý rồi hiện "Đã cập nhật trạng thái phòng." |
| C2 | Đạt. S (điện thoại): 105 (chưa giao) "Nhận dọn" 17:31 → "Dọn xong" 17:32 (Sạch) — không chặn. 104 S không dọn (A đã dọn). S "Đã kiểm" 101 lúc 17:32 → "Đã kiểm" — **không bị chặn SoD** (người kiểm khác người dọn). |
| C3 | Đạt. Lễ tân (văn phòng, đường dẫn `/b000.../housekeeping/rooms` — `/housekeeping/rooms` ở cấp gốc 404 như thiết kế) "Đánh dấu bẩn" 102 lúc 17:33 → 102 lại "Bẩn". |
| C4 | Đạt. Khối của S (điện thoại) chỉ liệt kê 1 phòng: "104 · Sạch". Điện thoại lễ tân KHÔNG có khối (trang bắt đầu bằng "Trạng thái phòng", bộ đếm Bẩn 2, Sạch 27, Đã kiểm 1; mỗi thẻ phòng chỉ có nút "Đánh dấu bẩn" và "Lịch sử"). |

## Phần D — Đối soát (17:35–17:39) — Đạt trừ D1/D5

D1 — Bảng "Đối soát theo nhân viên — 2026-12-02" (tài khoản S), nguyên văn:

| Nhân viên | Được giao | Dọn xong | Chưa dọn | Đã kiểm | Phải dọn lại | Dọn phòng không được giao | Phút / phòng |
|---|---|---|---|---|---|---|---|
| UAT Giám sát buồng (UAT-HK_SUPERVISOR) | 1 | 0 | 1 | 0 | **1** (kỳ vọng 0) | 1 | **1,2** (tính tay ≈1,0) |
| UAT Nhân viên buồng (UAT-HK_ATTENDANT) | 3 | 2 | 1 | 1 | **3** (kỳ vọng 1) | 1 | **1,5** (tính tay ≈1,3) |

- Chân trang: "Phòng được dọn nhưng không ai được giao: 1", "Phòng giao cho người này nhưng người khác dọn: 1" — đúng kỳ vọng. Ghi chú trên màn: "Phút / phòng tính từ lúc bấm Đang dọn đến Sạch của cùng người; phòng không có mốc bắt đầu không tính". Chỉ có 2 hàng; "Test Housekeeping" chỉ có trong dropdown chọn nhân viên.
- **"Phải dọn lại" ngày 02/12 bằng đúng số "Được giao" ở cả hai hàng (A 3/3, S 1/1)** — xem HK-01.
- D2: không bước nào lệch khỏi kế hoạch, không phải tính lại kỳ vọng do lệch bước.
- D3 — Đạt. 01/12: "Chưa có dữ liệu" / "Ngày này chưa có phòng được giao hay phòng nào được dọn." / chân trang 0/0; cột "Trạng thái" vẫn hiện trạng thái hiện tại (101 Đã kiểm, 102 Bẩn, 103 Bẩn, 104 Sạch, 105 Sạch). 03/12: 101 Chưa giao, 102 A, 103 A, 104 S, 105 Chưa giao; đối soát S Được giao 1, A Được giao 2, các cột khác 0, Phút/phòng "—", chân trang 0/0. Về lại 02/12: đối soát không đổi. **Tái hiện lỗi form cũ (HK-02): ngay sau khi bấm "Hôm nay", ô chọn phòng 101 hiển thị "Chưa giao" (sai — đã lưu là A); chỉ sau khi tải lại trang mới hiển thị đúng.** Nút "Hôm nay" bấm lần đầu không chuyển ngay (chờ ~2 giây URL mới đổi sang `?date=2026-12-02`); ô ngày không điền trực tiếp được (đổi bằng phím mũi tên).
- D4 — Đạt. Owner: trang chỉ có ô ngày + nút "Xem" + bảng đối soát (KHÔNG bảng chọn, KHÔNG nút lưu); số liệu giống hệt D1 (đối chiếu A "Được giao" = 3, S "Phút / phòng" = 1,2).
- D5 — Đạt trừ HK-01. GM có cả bảng chọn + nút lưu + đối soát. Giao R5 (105) → A, lưu → "Đã lưu phân phòng." (lúc lưu các ô chọn + nút Lưu tạm khóa ~2 giây). Đối soát sau: S không đổi; A: Được giao 4, Dọn xong 2, Chưa dọn 2, Đã kiểm 1, **Phải dọn lại 4** (kỳ vọng 1 — tăng theo Được giao 3→4), Không được giao 1, Phút/phòng 1,5; chân trang "không ai được giao: 0", "người khác dọn: 2" — đúng kỳ vọng. Dọn cuối bước: R5 → "Chưa giao" + lưu → đối soát về lại như D1; phân phòng 02/12 trả về trạng thái gốc.

## Phần E — Bảo mật / an toàn (17:40–17:42) — Đạt

| Bước | Kết quả |
|---|---|
| E1 | Đạt. Khối của A (điện thoại) chỉ liệt kê đúng 3 phòng của A: "101 · Đã kiểm", "102 · Bẩn", "103 · Bẩn" — không 104 (giao S), không 105 (chưa giao). |
| E2 | Đạt. A bấm "Đã kiểm" ở 104 (Sạch, chính A dọn 17:30) → sau ~2 giây thông báo đỏ nguyên văn: **"Bạn là người đã đặt phòng này là Sạch nên không được tự kiểm (tách biệt nhiệm vụ)."** 104 vẫn "Sạch", bộ đếm không đổi. SoD kiểm phòng (Q308) vẫn giữ. |
| E3 | Đạt. `/alerts` vẫn "Cảnh báo chưa xử lý (14)", chuông 14; mới nhất vẫn LINEN_LOSS 09:43 02/12 (lô C, Vàng), kế đó LINEN_LOSS 09:41 (lô B, Đỏ), MAINTENANCE_URGENT 17:29 01/12 (đã gửi 08:00 02/12). **Không có cảnh báo nào liên quan đến phân phòng/đối soát**, không cảnh báo mới nào khác. Lưu ý: `/alerts` không có id khách sạn → 404 "Không tìm thấy trang hoặc bạn không có quyền truy cập." — phải mở `/b000.../alerts` (đúng thiết kế). |

## Phần F — Bố cục + dọn cuối ca (17:42–17:45) — Đạt

- F1 — Đạt. Cỡ cửa sổ quan sát: 1919×998 (trình duyệt cloud không đổi được về 390px — ghi rõ). Bảng 30 phòng 4 cột, không cuộn ngang, không cột bị cắt/chồng chữ; nút "Lưu phân phòng" (nền đen, cuối bảng) hiển thị bình thường; bảng đối soát không vỡ. Điện thoại `/m/.../rooms` (S): khối "Phòng được giao hôm nay" gọn trong cột hẹp căn giữa, không tràn/chồng — "104 · Sạch".
- F2 — Đạt. "Phân phòng" nằm trong nhóm "BUỒNG PHÒNG & LỄ TÂN", tô sáng nền tím đúng trang hiện tại; không tô sai "Trạng thái phòng" hay "Đồ vải giặt". Thứ tự nhóm: Đồ vải giặt, Phân phòng, Minibar — Buồng phòng, Trạng thái phòng, Tiêu chuẩn phòng, Ca xe đẩy.
- Dọn cuối ca — xong cả 3 bước (mỗi lần đổi ngày đều tải lại trang và xác nhận ô chọn đúng giá trị đã lưu trước khi sửa):
  - (1) 02/12: 101, 102, 103, 104 → "Chưa giao" + lưu ("Đã lưu phân phòng."); tải lại xác nhận cả 5 "Chưa giao". Đối soát 02/12 sau khi bỏ giao: S: 0|0|0|0|0|1|1,2; A: 0|0|0|0|0|3|1,5; chân trang "không ai được giao: 4", "người khác dọn: 0" + dòng ghi chú Phút/phòng (3 dòng tổng). **"Phải dọn lại" về 0 cả hai sau khi bỏ giao (trước đó 3/1) — xác nhận thêm HK-01: cột này phụ thuộc phân giao hiện tại.** "Dọn phòng không được giao" vẫn giữ A=3 (101, 102, 104), S=1 (105).
  - (2) 03/12: bấm "Ngày mai" — **tái hiện HK-02 lần 3, dạng mạnh hơn: URL đã là `?date=2026-12-03` nhưng tiêu đề + bảng phân phòng vẫn hiển thị giá trị ngày 02/12 (cả 5 "Chưa giao"), trong khi bảng đối soát đã là số liệu 03/12 (S Được giao 1, A Được giao 2).** Sau khi tải lại trang, form hiển thị đúng: 102=A, 103=A, 104=S, 101/105 "Chưa giao". Đặt 102, 103, 104 → "Chưa giao" + lưu ("Đã lưu phân phòng."); tải lại xác nhận cả 5 "Chưa giao" 03/12. Đối soát 03/12 sau khi bỏ giao: không còn hàng nào, "Chưa có dữ liệu" / "Ngày này chưa có phòng được giao hay phòng nào được dọn."; chân trang 0/0 + dòng ghi chú.
  - (3) Mở lại 02/12, tải lại: hôm nay vẫn "Chưa giao" hết; đối soát 02/12 giữ nguyên như bước (1).
- Trạng thái cuối (xác nhận sau tải lại cả hai ngày): 101 Đã kiểm, 102 Bẩn, 103 Bẩn, 104 Sạch, 105 Sạch; tất cả "Chưa giao" cả 02/12 lẫn 03/12.

## Lỗi mới

### HK-01 (P2, logic đối soát — Chuyển Claude Code)
**"Phải dọn lại" đếm mọi phòng được giao có chuyển Sạch/Đã kiểm → Bẩn trong ngày, kể cả chuyển xảy ra TRƯỚC khi giao/trước khi dọn — nên ngày nào cũng bằng số "Được giao".**
- Bằng chứng: (1) B3, ngay sau khi giao, chưa ai dọn: A = 3, S = 1. (2) D1: A = 3 (kỳ vọng 1 — chỉ R2), S = 1 (kỳ vọng 0). (3) D5 giao thêm R5 → A: 3 → 4 (R5 cũng bị đánh bẩn 17:19 trước khi giao). (4) F: bỏ giao hết → 0/0. (5) Ngày 03/12 chưa có chuyển đổi nào: 0 dù có phòng được giao.
- Hệ quả: phòng 101 (Đã kiểm, sạch) và 104 (Sạch) vẫn bị đếm là "phải dọn lại"; cột không phân biệt được phòng thật sự cần dọn lại (chỉ R2: dọn xong rồi lại bẩn). Theo định nghĩa trong đề bài ("phòng được giao đi Sạch/Đã kiểm → Bẩn trong ngày"), kỳ vọng D1 là A=1, S=0 — hành vi thực khác định nghĩa kỳ vọng. Hướng sửa gợi ý: chỉ đếm chuyển Sạch/Đã kiểm → Bẩn xảy ra SAU lần "Dọn xong" gần nhất của phòng đó trong ngày (và trong lúc phòng đang được giao cho người đó).

### HK-02 (P2, UI — Chuyển Claude Code)
**Form phân phòng không làm mới khi đổi ngày: hiển thị giá trị của ngày cũ, trong khi bảng đối soát đã là số liệu ngày mới. Lưu lúc form đang hiển thị giá trị cũ có nguy cơ ghi đè sai phân phòng của ngày đích.**
- Bằng chứng (3 lần): (1) B6: bấm "Hôm nay" từ 03/12 về 02/12, ô 101 hiện "Chưa giao" trong khi đối soát vẫn ghi A "Được giao 3"; chỉ sau tải lại mới hiện đúng A. (2) D3: tái hiện y hệt (phải tải lại trang). (3) F: bấm "Ngày mai", URL đã `?date=2026-12-03` nhưng tiêu đề + bảng phân phòng vẫn hiển thị giá trị ngày 02/12 (cả 5 "Chưa giao") trong khi đối soát đã là số 03/12 (S 1, A 2); tải lại mới đúng.
- **Đã gây hậu quả thật trong ca kiểm:** ở B6, form ngày mai hiển thị sẵn phân phòng hôm nay (101=A, 102=A, 103=A, 104=S) và thao tác lưu theo kịch bản đã lưu các giá trị đó thành phân phòng ngày 03/12; chỉ R1 được dọn về "Chưa giao", còn 102/103 (A) và 104 (S) vẫn giao cho ngày mai — phải dọn lại ở phần F. (Dù là dữ liệu giả lập trên TEST47, cơ chế ghi đè là thật: lưu form cũ = ghi giá trị ngày khác sang ngày đích.)

### HK-03 (P3, UI — Chuyển Claude Code)
**`?date=2026-13-45` (ngày không hợp lệ) ra trang lỗi thay vì rơi về hôm nay.** Trang lỗi nguyên văn: "Không thể tải dữ liệu" / "Đã xảy ra lỗi. Vui lòng thử lại; nếu lỗi tiếp diễn, hãy liên hệ quản trị viên." (vẫn còn sau khi chờ thêm 2 giây). Trong khi `?date=abc` và `?date=` (trống) đều rơi về hôm nay êm. (Tiền lệ Q326: `?days=abc/999/0` và `?warehouse=abc` đều rơi về mặc định êm.)

## Quan sát (không phải lỗi)

- **O-1 — "Test Housekeeping" trong dropdown nhân viên.** Ngoài 2 tài khoản buồng phòng UAT, dropdown còn có "Test Housekeeping" (tên lạ, không rõ là ai — giống "test 01" trong bộ chọn giao việc bảo trì ở Q320). Người này có quyền `room.status.update` nên xuất hiện trong danh sách gán. Ghi nhận để Duy biết; không kết luận là lỗi.
- **O-2 — "Phút/phòng" hệ thống 1,5 (A) / 1,2 (S) so với tính tay 1,3 / 1,0.** Chênh lệch nằm trong sai số đo: giờ bấm chỉ ghi đến phút (mỗi khoảng có thể dài hơn hiệu giờ:phút tới ~1 phút), nên 1,5/1,2 vẫn khả thi nếu tính theo giây. **Không kết luận là lỗi.** Ghi chú trên màn: "Phút / phòng tính từ lúc bấm Đang dọn đến Sạch của cùng người; phòng không có mốc bắt đầu không tính".
- **O-3 — Form ngày mai hiển thị sẵn phân phòng hôm nay (B6).** Đây là biểu hiện của HK-02 (form không làm mới khi đổi ngày), không phải tính năng sao chép riêng — xem HK-02.
- **O-4 — Nút "Hôm nay"/"Ngày mai" chuyển chậm** (~2 giây URL mới đổi). Ô ngày không điền trực tiếp được (đổi bằng phím mũi tên).
- **O-5 — Bấm "Đăng xuất" trong menu phải bấm 2 lần** mới đăng xuất được (lần 1 menu vẫn mở) — gặp ở phần C.
- **O-6 — Dưới bảng đối soát có 3 dòng** (2 dòng chân trang + dòng ghi chú "Phút / phòng tính từ…"), không phải 2 dòng như đề bài mô tả.
- **O-7 — Thao tác:** chọn "Chưa giao" bằng cách bấm trực tiếp mục trong ô chọn / chọn theo giá trị rỗng đều không thực hiện được trên trình duyệt cloud — phải dùng phím mũi tên lên + Enter (đã xác nhận bằng chữ [selected] trên màn). Một lần bấm "Hôm nay" trúng nhầm ô chọn phòng 106 do tham chiếu cũ, không đổi dữ liệu (106 vẫn "Chưa giao"); đã sửa bằng cách mở lại địa chỉ gốc + tải lại trang.
- **O-8 — Bố cục 390px không kiểm được** (trình duyệt cloud không đổi cỡ cửa sổ); F1 chỉ kiểm ở 1919×998 + trang điện thoại `/m/.../rooms`.
- **O-9 — Toast "Không tìm thấy trang" kẹt** qua các lần đăng nhập sau các lần kiểm 404 ở phần A (xem phần A).

## Dữ liệu giả lập / dọn dẹp

- Phân phòng: đã **bỏ giao hết** 5 phòng 101–105 cả ngày 02/12 lẫn 03/12 (đã xác nhận sau tải lại trang). Không còn phân phòng nào tồn tại sau ca kiểm.
- Trạng thái phòng (lịch sử trạng thái không xóa được — liệt kê để Duy dọn trong đợt UAT): **101 Đã kiểm** (S kiểm 17:32), **102 Bẩn** (lễ tân đánh bẩn 17:33), **103 Bẩn** (lễ tân đánh bẩn 17:19), **104 Sạch** (A dọn 17:30), **105 Sạch** (S dọn 17:32). Các phòng khác vẫn "Sạch" (bộ đếm cuối: Bẩn 2, Sạch 27, Đã kiểm 1).
- Không tạo/sửa chứng từ nào khác; không đổi tồn kho; không đánh dấu xử lý cảnh báo nào (alerts vẫn 14 chưa xử lý, mới nhất LINEN_LOSS 09:43 02/12).
- Không có tài khoản mới, không đổi quyền, không đổi cấu hình.

## Ghi chú phương pháp

- Không có lần đọc nào bị bác bỏ trong ca này: số liệu "Phải dọn lại" lệch được đối chiếu chéo ở B3 → D1 → D5 → F (4 lần đọc độc lập, khớp nhau); hiện tượng form cũ tái hiện 3 lần (B6, D3, F) với cùng biểu hiện.
- Các số "Phút/phòng" tính tay chỉ có độ chính xác đến phút (giờ bấm ghi theo phút hiển thị trên màn); chênh lệch 0,2 so với hệ thống được ghi là "Không chắc" nguyên nhân, không kết luận lỗi (xem O-2).
