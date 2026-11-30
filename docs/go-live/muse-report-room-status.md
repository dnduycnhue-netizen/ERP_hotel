# Báo cáo kiểm chức năng trạng thái phòng (Q308 / M-09)

- **Thời gian:** 30/11/2026 16:50 → 17:07 (giờ Asia/Ho_Chi_Minh)
- **Phạm vi:** chỉ TEST47 (b0000000-0000-4000-8000-000000000002), site Production
  <https://erp-hotelhoian.vercel.app> (main `de5eb48` — Q308 trạng thái phòng buồng
  phòng). TUYỆT ĐỐI không đụng SONHOIAN. Tài khoản uat.* còn hạn đến 13/12/2026.
- **Luật:** chỉ giao diện web, KHÔNG CLI/RPC/SQL, KHÔNG sửa code, KHÔNG push main.
  KHÔNG đổi cấu hình/tài khoản/PIN/phân quyền. KHÔNG khóa kỳ kế toán. CHỈ dùng 5
  phòng thử nghiệm: 101, 102, 103, 104, 105 (Tầng 1). KHÔNG đổi trạng thái các
  phòng khác. CUỐI CA phải đưa 5 phòng này về "Sạch".
- **Luật chuyển (máy chủ quyết định, nút chỉ hiện bước hợp lệ):** Bẩn → Đang dọn →
  Sạch → Đã kiểm. Đang dọn → Bẩn (hủy nhận). Sạch/Đã kiểm → Bẩn. Bất kỳ → Hỏng
  (cần quyền riêng + lý do ≥ 5 ký tự). Hỏng → chỉ về Bẩn. Tách nhiệm vụ: người đã
  đặt phòng là "Sạch" KHÔNG được tự kiểm phòng đó.
- **Marker lý do báo Hỏng:** "[GIẢ LẬP-Muse] 30/11 Hỏng thử nghiệm".

## 1. Bảng P1–P13, Q1–Q5, R1–R2, S1–S4

| Bước | Kết quả | Bằng chứng |
| --- | ---- | ---- |
| P1. Menu + trang bảng phòng (hk_attendant) | **Đạt** | Sidebar có "Trạng thái phòng" (nhóm "BUỒNG PHÒNG & LỄ TÂN"). Tiêu đề "Trạng thái phòng", mô tả "Theo dõi và cập nhật trạng thái dọn dẹp của từng phòng." Lọc: "Tất cả (30)", "Bẩn (0)", "Đang dọn (0)", "Sạch (30)", "Đã kiểm (0)", "Hỏng (0)". Nhóm Tầng 1/2/3 + ô chọn tầng "Tất cả các tầng". Tầng 1 có 10 phòng; 101 Deluxe, 102 Standard, 103 Deluxe, 104 Standard, 105 Deluxe, mỗi ô có số phòng, loại phòng, nhãn "Sạch". |
| P2. Phòng 101 "Sạch": nút hiện (hk_attendant) | **Không đạt** (xem RS-01) | Phòng 101 hiện 4 nút: "Đánh dấu bẩn", "Đã kiểm", "Báo hỏng", "Lịch sử" — trái kỳ vọng (chỉ "Đánh dấu bẩn" + "Lịch sử"; KHÔNG "Báo hỏng", KHÔNG "Đã kiểm"). |
| P3. 101 "Đánh dấu bẩn" | **Đạt** | Thông báo "Đã cập nhật trạng thái phòng." → "Bẩn"; lọc "Bẩn (1)", "Sạch (29)". Nút hiện: "Nhận dọn", "Báo hỏng", "Lịch sử". Dòng cập nhật: "Cập nhật bởi UAT Nhân viên buồng lúc 16:53 30-11". ~2 giây. |
| P4. 101 "Nhận dọn" → "Dọn xong"; 102 về "Bẩn" | **Đạt** | 101: "Nhận dọn" → "Đang dọn" (nút "Dọn xong", "Đánh dấu bẩn", "Báo hỏng", "Lịch sử"), "Dọn xong" → "Sạch" ("Cập nhật bởi UAT Nhân viên buồng lúc 16:54 30-11"). 102: "Đánh dấu bẩn" → "Bẩn", "Nhận dọn" → "Đang dọn", "Đánh dấu bẩn" từ "Đang dọn" → "Bẩn" đúng kỳ vọng. 102 để ở "Bẩn". Mỗi lần ~2 giây. |
| P5. 101 "Sạch" do chính mình đặt: không nút "Đã kiểm" | **Không đạt** (xem RS-01) | Phòng 101 "Sạch" (do hk_attendant đặt ở P4) vẫn hiện nút "Đã kiểm" (cùng "Đánh dấu bẩn", "Báo hỏng", "Lịch sử"). Không bấm nút này (không thuộc bước được giao). |
| P6. hk_supervisor kiểm 101 "Sạch" → "Đã kiểm" | **Đạt** | Nút hiện đúng kỳ vọng: "Đánh dấu bẩn", "Đã kiểm", "Báo hỏng", "Lịch sử". Bấm "Đã kiểm" → "Đã cập nhật trạng thái phòng.", 101 thành "Đã kiểm", "Cập nhật bởi UAT Giám sát buồng lúc 16:56 30-11"; nút còn lại "Đánh dấu bẩn", "Báo hỏng", "Lịch sử". Bộ đếm Sạch (28), Đã kiểm (1). ~2 giây. |
| P7. SoD: hk_supervisor tự dọn 103 rồi tự kiểm | **Đạt** | 103: "Đánh dấu bẩn" → "Bẩn" → "Nhận dọn" → "Đang dọn" → "Dọn xong" → "Sạch" ("Cập nhật bởi UAT Giám sát buồng lúc 16:56 30-11"). Bấm "Đã kiểm" → BỊ CHẶN, banner đỏ nguyên văn: "Bạn là người đã đặt phòng này là Sạch nên không được tự kiểm (tách biệt nhiệm vụ)." 103 vẫn "Sạch", bộ đếm không đổi. Ảnh chụp i16 lúc thông báo hiện. |
| P8. hk_attendant: 103 "Sạch" do supervisor đặt, không nút "Đã kiểm" | **Không đạt** (xem RS-01) | Phòng 103 "Sạch" ("Cập nhật bởi UAT Giám sát buồng lúc 16:56 30-11") vẫn hiện nút "Đã kiểm" cho hk_attendant (cùng "Đánh dấu bẩn", "Báo hỏng", "Lịch sử"). Chỉ ghi, không bấm. |
| P9. hk_supervisor báo Hỏng 104 | **Đạt** | Hộp thoại "Báo hỏng — 104", ô "Lý do phòng hỏng (ít nhất 5 ký tự)", nút "Hủy"/"Xác nhận" (chưa nhập thì "Xác nhận" tắt). Nhập "ab" → chữ đỏ "Lý do ít nhất 5 ký tự.", "Xác nhận" vẫn tắt. Nhập "[GIẢ LẬP-Muse] 30/11 Hỏng thử nghiệm" → "Đã cập nhật trạng thái phòng.", 104 → "Hỏng", lý do hiện trên ô phòng "Lý do: [GIẢ LẬP-Muse] 30/11 Hỏng thử nghiệm", "Hỏng (1)", "Sạch (27)". Nút phòng Hỏng chỉ "Đánh dấu bẩn" + "Lịch sử". Lưu ý: ngay sau khi nhập đủ lý do, cây truy cập vẫn ghi "Xác nhận" là [disabled] nhưng lần bấm vẫn có hiệu lực (trạng thái đổi sau ~1–2 giây) — có thể là đọc trạng thái cũ, không kết luận lỗi. |
| P10. Gỡ Hỏng 104 về "Bẩn" | **Đạt** | "Đánh dấu bẩn" → "Đã cập nhật trạng thái phòng.", 104 → "Bẩn", lý do Hỏng biến mất khỏi ô phòng; "Bẩn (2)", "Hỏng (0)". Nút 104 lúc này: "Nhận dọn", "Báo hỏng", "Lịch sử". |
| P11. Lịch sử 101 và 104 | **Đạt** | Hộp "Lịch sử đổi trạng thái", tải ~1–2 giây, mới nhất trước, giờ đúng giờ Việt Nam, tên người đổi đúng. 101 (4 dòng): "16:56 30-11 · Sạch → Đã kiểm · UAT Giám sát buồng"; "16:54 30-11 · Đang dọn → Sạch · UAT Nhân viên buồng"; "16:54 30-11 · Bẩn → Đang dọn · UAT Nhân viên buồng"; "16:53 30-11 · Sạch → Bẩn · UAT Nhân viên buồng". 104 (2 dòng): "16:58 30-11 · Hỏng → Bẩn · UAT Giám sát buồng"; "16:58 30-11 · Sạch → Hỏng · UAT Giám sát buồng · [GIẢ LẬP-Muse] 30/11 Hỏng thử nghiệm". |
| P12. Lọc trạng thái + tầng | **Đạt** | "Bẩn" hiện đúng 2 phòng (102, 104) khớp "Bẩn (2)"; "Hỏng" 0 phòng khớp "Hỏng (0)"; "Sạch" 27 phòng (Tầng 1: 103, 105–110; Tầng 2: 201–214; Tầng 3: 301–306) khớp "Sạch (27)". Chọn "Tầng 1" (đang lọc "Sạch"): đúng 7 phòng Sạch tầng 1 (103, 105–110). "Tất cả (30)" + "Tất cả tầng": đủ 30 phòng (10 + 14 + 6). |
| P13. Không có nút chuyển không hợp lệ | **Đạt** | Không nút "Sạch → Đang dọn" ("Nhận dọn" chỉ xuất hiện ở phòng "Bẩn"); không nút "Hỏng → Sạch" (104 "Hỏng" chỉ có "Đánh dấu bẩn" + "Lịch sử"). Phòng "Đã kiểm" (101) chỉ có "Đánh dấu bẩn", "Báo hỏng", "Lịch sử". |
| Q1. Lễ tân (front_desk) | **Đạt** | Sidebar CÓ "Trạng thái phòng". Phòng "Sạch" (103, 105): chỉ "Đánh dấu bẩn" + "Lịch sử". Phòng "Bẩn" (102, 104): chỉ "Lịch sử", không "Nhận dọn"/"Đã kiểm"/"Báo hỏng". Phòng 101 "Đã kiểm": "Đánh dấu bẩn" + "Lịch sử". Bấm "Đánh dấu bẩn" 105 → "Bẩn", "Cập nhật bởi UAT Lễ tân lúc 17:01 30-11"; Bẩn (3), Sạch (26). |
| Q2. uat.gm: báo/gỡ Hỏng 105 | **Đạt** | Sidebar CÓ mục. Phòng "Sạch" (103): chỉ "Báo hỏng" + "Lịch sử"; không "Nhận dọn"/"Đã kiểm" (mọi phòng 101–105 đều chỉ có "Báo hỏng" + "Lịch sử"). 105 "Bẩn" → "Báo hỏng" (lý do marker) → "Hỏng", hiện "Lý do: [GIẢ LẬP-Muse] 30/11 Hỏng thử nghiệm", "Cập nhật bởi UAT Tổng quản lý lúc 17:01 30-11"; Hỏng (1), Bẩn (2). Rồi "Đánh dấu bẩn" → "Bẩn"; Hỏng (0), Bẩn (3). Lưu ý: ngay sau khi nhập lý do, nút "Xác nhận" vẫn hiện mờ nhưng thao tác đã được ghi nhận (trạng thái đổi sau khi đọc lại) — cùng họ quan sát như P9, không bấm lại. |
| Q3. uat.owner: chỉ xem | **Đạt** | Mở được trang; mọi phòng (101–105 và toàn bộ 30 phòng) chỉ có nút "Lịch sử", không nút đổi trạng thái nào. |
| Q4. storekeeper, bartender, purchaser: không có mục, gõ thẳng URL | **Đạt** | Cả ba đều KHÔNG có mục "Trạng thái phòng" trong sidebar. Gõ thẳng URL đều ra trang 404 trong ứng dụng, nguyên văn: tiêu đề "Không tìm thấy trang", "Đường dẫn không tồn tại hoặc khách sạn này không nằm trong phạm vi truy cập của bạn.", nút "Về trang chủ". |
| Q5. uat.engineer | **Đạt** | Đăng nhập được. Sidebar CÓ mục (nhóm "BUỒNG PHÒNG & LỄ TÂN"). Mọi phòng không Hỏng đều có "Báo hỏng" + "Lịch sử" (101 "Đã kiểm", 102 "Bẩn", 103 "Sạch", 104 "Bẩn", 105 "Bẩn"). |
| R1. Điện thoại /m/<TEST47>/rooms (hk_attendant): 102 Bẩn → Dọn xong | **Đạt** | Trang điện thoại hiện đủ 30 phòng (Tầng 1: 101–105); nút "Nhận dọn"/"Dọn xong"/"Đánh dấu bẩn"/"Báo hỏng" to, bấm được. Lọc hoạt động: "Bẩn (3)" chỉ hiện 102, 104, 105; "Đang dọn (1)" chỉ hiện 102; "Sạch (27)" hiện danh sách Sạch gồm 102 (sau khi 102 đã Sạch). 102: "Bẩn" → "Nhận dọn" → "Đang dọn" → "Dọn xong" → "Sạch" ("Cập nhật bởi UAT Nhân viên buồng lúc 17:05 30-11"), thông báo "Đã cập nhật trạng thái phòng." mỗi lần. Không đổi được cỡ cửa sổ trình duyệt (kiểm trên cửa sổ hiện tại 1920×999). |
| R2. Điện thoại /m/<TEST47>/rooms (storekeeper): bị chặn | **Đạt** | Bị chặn đúng kỳ vọng, nguyên văn: tiêu đề "Phòng", "Không thể tải dữ liệu", "Bạn chưa được cấp quyền room.status.view để thực hiện thao tác này." Không hiện danh sách phòng; thanh điều hướng dưới chỉ còn "Nhận hàng" và "Kiểm kê" (không có mục Phòng). |
| S1. Chữ khi tải / lỗi / rỗng | **Đạt một phần** | Không bắt được chữ "Đang tải trạng thái phòng…" trong các lần quan sát; lúc chờ chỉ thấy các nút bị vô hiệu hóa (mờ). Không gặp lỗi, không gặp trạng thái rỗng (có 30 phòng). |
| S2. Trạng thái luôn có CHỮ (không chỉ màu) | **Đạt** | Mỗi ô phòng có nhãn chữ ("Sạch", "Bẩn", "Đang dọn"); bộ lọc cũng có chữ + số đếm. |
| S3. Thời gian phản hồi mỗi lần bấm nút đổi trạng thái | **Đạt** | 6 lần bấm ở P3–P4 đều ~2 giây (1–3 giây): đọc ngay sau khi bấm (<1 giây) trạng thái chưa đổi, nút mờ (disabled); đọc lại sau ~2 giây thì đã đổi. Không lần nào bấm mà trạng thái không đổi hẳn; không lần nào phải tải lại trang. |
| S4. Trạng thái cũ (bảng chưa làm mới) | **Đạt** | Không gặp trạng thái cũ trong cả buổi (mọi lần đọc lại sau 1–2 giây đều đã đổi; không lần nào phải tải lại trang). |

## 2. Bảng nút theo vai trò × trạng thái

Chỉ ô nào đã quan sát được.

| Vai trò | Sạch | Bẩn | Đang dọn | Đã kiểm | Hỏng |
| --- | ---- | ---- | ---- | ---- | ---- |
| hk_attendant | Đánh dấu bẩn, Đã kiểm, Báo hỏng, Lịch sử (P2/P5) | Nhận dọn, Báo hỏng, Lịch sử (P3/P4) | Dọn xong, Đánh dấu bẩn, Báo hỏng, Lịch sử (P4) | Chưa kiểm | Chưa kiểm |
| hk_supervisor | Đánh dấu bẩn, Đã kiểm, Báo hỏng, Lịch sử (P6) | Nhận dọn, Báo hỏng, Lịch sử (P10, sau khi 104 về Bẩn) | Chưa kiểm | Đánh dấu bẩn, Báo hỏng, Lịch sử (P6, sau khi thành "Đã kiểm") | Đánh dấu bẩn, Lịch sử (P9) |
| front_desk | Đánh dấu bẩn, Lịch sử (Q1) | Lịch sử (Q1) | Chưa kiểm | Đánh dấu bẩn, Lịch sử (Q1, phòng 101 "Đã kiểm") | Chưa kiểm |
| gm | Báo hỏng, Lịch sử (Q2) | Báo hỏng, Lịch sử (Q2, mọi phòng 101–105) | Chưa kiểm | Báo hỏng, Lịch sử (Q2) | Đánh dấu bẩn, Lịch sử (Q2, sau khi 105 về Bẩn; lúc Hỏng chỉ ghi nhận qua P9 với supervisor) |
| owner | Lịch sử (Q3) | Lịch sử (Q3) | Lịch sử (Q3) | Lịch sử (Q3) | Lịch sử (Q3) |

## 3. Nguyên văn mọi thông báo lỗi/chặn

- SoD (P7, hk_supervisor tự kiểm phòng 103 do chính mình đặt Sạch), banner đỏ phía trên danh sách phòng: "Bạn là người đã đặt phòng này là Sạch nên không được tự kiểm (tách biệt nhiệm vụ)."
- Thông báo thành công (mọi lần đổi trạng thái): "Đã cập nhật trạng thái phòng."

## 4. Lịch sử mẫu của 101 và 104 (3–4 dòng)

Phòng 101 (4 dòng, mới nhất trước):
- "16:56 30-11 · Sạch → Đã kiểm · UAT Giám sát buồng"
- "16:54 30-11 · Đang dọn → Sạch · UAT Nhân viên buồng"
- "16:54 30-11 · Bẩn → Đang dọn · UAT Nhân viên buồng"
- "16:53 30-11 · Sạch → Bẩn · UAT Nhân viên buồng"

Phòng 104 (2 dòng, mới nhất trước):
- "16:58 30-11 · Hỏng → Bẩn · UAT Giám sát buồng"
- "16:58 30-11 · Sạch → Hỏng · UAT Giám sát buồng · [GIẢ LẬP-Muse] 30/11 Hỏng thử nghiệm"

## 5. Lỗi mới (nếu có)

### Chuyển Claude Code

- **RS-01 (P2, UI/quyền): hk_attendant thấy nút "Đã kiểm" và "Báo hỏng" trên phòng "Sạch" — trái ma trận quyền trong brief (hk_attendant: xem + dọn; KHÔNG kiểm, KHÔNG báo Hỏng).**
  - Tài khoản: uat.hk_attendant@erp.internal. URL: https://erp-hotelhoian.vercel.app/b0000000-0000-4000-8000-000000000002/housekeeping/rooms. Main de5eb48.
  - Tái hiện: đăng nhập hk_attendant, mở trang Trạng thái phòng, nhìn phòng 101 đang "Sạch" → hiện 4 nút "Đánh dấu bẩn", "Đã kiểm", "Báo hỏng", "Lịch sử". Nút "Báo hỏng" cũng hiện trên phòng "Bẩn" và "Đang dọn" (P3/P4).
  - Thực tế: nút "Đã kiểm"/"Báo hỏng" hiển thị. Mong đợi: chỉ "Đánh dấu bẩn" + "Lịch sử" trên phòng "Sạch".
  - Chưa kiểm: bấm các nút này có bị máy chủ chặn không (không thuộc bước được giao nên không bấm). Nếu RPC chặn thì chỉ là lỗi hiển thị; nếu không chặn thì là lỗi quyền thật. Cần Claude Code đối chiếu code/RPC.

### Cần Duy quyết

Chưa có.

### Quan sát chung

Ở một số lần, bấm mục "Trạng thái phòng" trên sidebar không chuyển trang ngay (GM, Owner, Engineer) nên agent mở trang bằng URL trực tiếp; mục sidebar vẫn được quan sát thấy có mặt trước đó. Từ tài khoản Owner trở đi cửa sổ trình duyệt thu hẹp nên sidebar thu gọn thành nút "Menu" (mở sidebar bằng nút này để kiểm tra). Cùng họ với hiện tượng bấm sidebar 2 lần ở ca đo thời gian 30/11. Lưu ý nhỏ: ngay sau khi nhập đủ lý do Hỏng, cây truy cập vẫn ghi nút "Xác nhận" là [disabled] nhưng lần bấm vẫn có hiệu lực (P9, Q2) — có thể là đọc trạng thái cũ, không kết luận lỗi.

## 6. Trạng thái cuối của 5 phòng 101–105 và danh sách thao tác tạo dữ liệu

Trạng thái cuối ca (đọc lại trên trang desktop lúc 17:07): **101 "Sạch", 102 "Sạch", 103 "Sạch", 104 "Sạch", 105 "Sạch"**. Bộ đếm: "Tất cả (30)", "Bẩn (0)", "Đang dọn (0)", "Sạch (30)", "Đã kiểm (0)", "Hỏng (0)". Đã dọn lại xong, đã đăng xuất.

Thao tác đã làm (P1–R2, toàn ca): 101 Sạch→Bẩn→Đang dọn→Sạch (hk_attendant, 16:53–16:54) →Đã kiểm (hk_supervisor, 16:56) →Bẩn→Đang dọn→Sạch (hk_attendant, 17:07); 102 Sạch→Bẩn→Đang dọn→Bẩn (hk_attendant, 16:54) →Đang dọn→Sạch (hk_attendant, điện thoại, 17:05); 103 Sạch→Bẩn→Đang dọn→Sạch (hk_supervisor, 16:56; lần bấm "Đã kiểm" sau đó bị chặn SoD, không đổi trạng thái); 104 Sạch→Hỏng→Bẩn (hk_supervisor, 16:58; lý do Hỏng "[GIẢ LẬP-Muse] 30/11 Hỏng thử nghiệm") →Đang dọn→Sạch (hk_attendant, 17:07); 105 Sạch→Bẩn (front_desk, 17:01) →Hỏng→Bẩn (gm, 17:01; lý do Hỏng "[GIẢ LẬP-Muse] 30/11 Hỏng thử nghiệm") →Đang dọn→Sạch (hk_attendant, 17:07).
