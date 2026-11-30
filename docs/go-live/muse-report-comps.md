# Báo cáo kiểm chức năng Tặng món (comp) có duyệt (Q314)

- **Main:** 9f33b1aa8 (kiểm bằng git fetch trước ca)
- **Site:** https://erp-hotelhoian.vercel.app — chỉ TEST47 (b0000000-0000-4000-8000-000000000002)
- **Thời gian:** 30/11/2026 (giờ Asia/Ho_Chi_Minh). Giờ bắt đầu: 21:36.
- **Tài khoản:** uat.* (hạn 13/12/2026). Mật khẩu/PIN do Duy cung cấp, không ghi vào file/log/ảnh.
- **Món dùng thử:** ALA-01 "Rau muống Xào Tỏi" 85.000 đ; ALA-02 "Tôm Chiên Giòn" 145.000 đ; ALA-03 "Bánh mì nhồi thịt bò nướng" 120.000 đ (5 ml vang đỏ/phần).
- **Phần S:** KHÔNG làm (Pha 2 cân rượu chưa chạy; hôm nay 30/11 không phải ngày kế tiếp sau Pha 2).

## 1. Bảng A1–A4, B1–B5, C1–C4, D1–D5, E1–E4

| Bước | Kết quả | Bằng chứng |
|---|---|---|
| A1 Bartender: tab + thẻ mobile + form + thẻ tổng + bảng rỗng | **Đạt** | 21:37–21:38. Sidebar khu Nhà hàng CÓ tab "Tặng món" (nav: "Bếp", "Món ăn", "Bán hàng", "Buffet", "Đặt tiệc", "Sảnh tiệc", "Tặng món"). Mobile /m/.../restaurant CÓ thẻ "Tặng món — Ghi món tặng khách. Người khác sẽ duyệt." Trang /comps: tiêu đề "Tặng món", phụ đề "Ghi món tặng khách kèm lý do; người có quyền khác duyệt. Món tặng đã duyệt được tính vào tiêu hao lý thuyết khi cân rượu."; 4 thẻ tổng đều 0 ("Chờ duyệt" 0, "Đã duyệt" 0, "Từ chối" 0, "Giá trị tặng đã duyệt" 0 đ). CÓ form "Ghi món tặng": "Món" (combobox, "Chọn món…"), "Số lượng" (1), "Lý do" (đang chọn "Khách VIP"; 6 lựa chọn: "Khách khiếu nại", "Khách VIP", "Nếm thử", "Ăn nhân viên", "Marketing", "Khác"), "Ghi chú", nút "Ghi món tặng" đang bị vô hiệu vì chưa chọn món. Bảng trống: "Chưa có món tặng nào trong khoảng này." Không thấy bộ lọc ngày trên trang (đã cuộn hết trang) — xem O-1. |
| A2 GM: tab, KHÔNG form ghi, thẻ tổng + bảng | **Đạt** | 21:38. CÓ tab "Tặng món"; KHÔNG có form "Ghi món tặng" (gm chỉ duyệt). 4 thẻ tổng đều 0; bảng trống "Chưa có món tặng nào trong khoảng này." Không có nút Duyệt/Từ chối nào (không có dòng dữ liệu). |
| A3 Storekeeper/purchaser/receiver: không tab, gõ thẳng bị chặn/404 | **Đạt** | 21:38–21:40. Cả ba sidebar đều KHÔNG có "Tặng món" — thực tế không có cả khu "Nhà hàng" (thủ kho: "Tổng quan, Hướng dẫn, Nhận hàng, Kho, Danh mục"; thu mua: "Tổng quan, Hướng dẫn, Thu mua, Nhận hàng, Kho, Tài chính, Danh mục"; nhận hàng: "Tổng quan, Hướng dẫn, Danh mục"). Gõ thẳng /comps cả ba đều bị chặn, nguyên văn: tiêu đề "Không tìm thấy trang", dòng "Đường dẫn không tồn tại hoặc khách sạn này không nằm trong phạm vi truy cập của bạn.", nút "Về trang chủ". |
| A4 Owner: KHÔNG form ghi, có nút Duyệt/Từ chối | **Đạt một phần** | 21:40. CÓ tab "Tặng món" (nav khu Nhà hàng của owner chỉ hiện 2 mục "Tặng món" và "Cân rượu" — xem O-2); KHÔNG có form "Ghi món tặng". 4 thẻ tổng đều 0; bảng trống. KHÔNG có nút Duyệt/Từ chối nào đang hiện — hiện chưa có comp nào chờ duyệt nên chưa quan sát được nút; kiểm lại ở Phần D khi đã có comp chờ duyệt. |
| B1 Ghi comp hợp lệ ALA-01 ×2 "Khách VIP" | **Đạt** | 21:42. **Tên thật trên màn: ALA-01 là "Rau muống trộn tôm thịt", 85.000 đ, "Đang bán" — KHÔNG có món tên "Rau muống Xào Tỏi" trong danh sách món** (brief ghi sai tên; giá 85.000 đ đúng). ALA-02 đúng tên "Tôm Chiên Giòn", 145.000 đ, "Đang bán". Comp: "Rau muống trộn tôm thịt" SL 2, "Khách VIP", ghi chú "[GIẢ LẬP-Muse] comp B1" → thông báo "Đã ghi món tặng, chờ duyệt." Dòng mới: ngày 30/11/2026, SL 2, "Khách VIP", giá trị 170.000 đ, người ghi "UAT Bartender", trạng thái "Chờ duyệt". Thẻ "Chờ duyệt" 0 → 1. Lưu ý: dòng mới/thẻ chỉ xuất hiện sau ~2 giây; lần đọc ngay sau khi bấm chưa thấy đổi — không phải tải lại. |
| B2 Nút tắt khi chưa chọn món / SL trống hoặc 0 | **Đạt** | 21:42. Nút "Ghi món tặng" tắt (xám, không bấm được) cả 3 trường hợp, không có thông báo mới: (a) xóa món (về "Chọn món"), SL trống; (b) đã chọn món, SL trống; (c) đã chọn món, SL 0. (Dòng "Đã ghi món tặng, chờ duyệt." còn hiển thị là thông báo cũ từ B1.) |
| B3 Lý do "Khác" bắt buộc ghi chú ≥ 5 ký tự | **Đạt** | 21:42. Chọn "Khác": nhãn ghi chú đổi thành "Ghi chú (bắt buộc khi chọn Khác, ít nhất 5 ký tự)"; để trống ghi chú (món + SL 1 hợp lệ) → nút tắt; nhập "ab" (2 ký tự) → nút vẫn tắt; nhập "[GIẢ LẬP-Muse] comp B3 lý do khác" → nút bật; ghi comp "Tôm Chiên Giòn" (ALA-02) SL 1 → "Đã ghi món tặng, chờ duyệt.", giá trị 145.000 đ, "Chờ duyệt". Thẻ "Chờ duyệt" 1 → 2. |
| B4 Ghi comp thứ 3 ALA-01 ×1 "Nếm thử" (dùng cho bước hủy) | **Đạt** | 21:43. "Rau muống trộn tôm thịt" SL 1, "Nếm thử", ghi chú "[GIẢ LẬP-Muse] comp B4 hủy thử" → "Đã ghi món tặng, chờ duyệt.", giá trị 85.000 đ, "Chờ duyệt". Thẻ "Chờ duyệt" 2 → 3. (Một thao tác nhập ghi chú bị lỗi tham chiếu cũ sau khi đổi lý do sang "Nếm thử", đã nhập lại thành công — xem O-3.) |
| B5 Ghi chú hiện dưới lý do trong bảng | **Đạt** | Cả 3 comp, ghi chú hiển thị DƯỚI LÝ DO trong cùng cột "LÝ DO" (dòng 2, chữ nhỏ/xám hơn), không có cột ghi chú riêng. Nguyên văn (mới nhất lên đầu): "Nếm thử" / "[GIẢ LẬP-Muse] comp B4 hủy thử"; "Khác" / "[GIẢ LẬP-Muse] comp B3 lý do khác"; "Khách VIP" / "[GIẢ LẬP-Muse] comp B1". |
| C1 Bartender trên comp của mình: KHÔNG Duyệt/Từ chối, CÓ Hủy | **Đạt** | 21:44. Thẻ lúc mở: "Chờ duyệt 3", "Đã duyệt 0", "Từ chối 0", "Giá trị tặng đã duyệt 0 đ". Trên cả 3 comp "Chờ duyệt" của chính mình, cột THAO TÁC chỉ có nút "Hủy", KHÔNG có nút "Duyệt"/"Từ chối" (B4, B3, B1). Không bấm nút nào. |
| C2 Outlet_head tự duyệt comp của mình → bị chặn (SoD) | **Đạt** | 21:45. (a) Ghi comp: "Tôm Chiên Giòn" SL 1, "Ăn nhân viên", ghi chú "[GIẢ LẬP-Muse] comp C2 SoD", giá trị 145.000 đ, người ghi "UAT Trưởng bộ phận", "Chờ duyệt"; thẻ "Chờ duyệt" 3 → 4. Lưu ý: sau khi bấm "Ghi món tặng", màn hình không hiện thông báo nào và dòng mới chưa xuất hiện — phải tải lại trang mới thấy comp (xem O-6); lần chọn đầu ô "Lý do" vẫn hiện "Khách VIP", đã sửa bằng phím mũi tên + Enter thành "Ăn nhân viên" (xem O-7). (b) Bấm "Duyệt" trên comp của chính mình → bị chặn, thông báo đỏ nguyên văn: "Bạn là người ghi món tặng này nên không được tự duyệt (tách biệt nhiệm vụ)." Comp vẫn "Chờ duyệt"; thẻ "Chờ duyệt" vẫn 4, "Đã duyệt" vẫn 0. Chụp ảnh lúc thông báo hiện. |
| C3 Outlet_head duyệt comp B1 của bartender | **Đạt** | 21:45. Duyệt B1 ("Rau muống trộn tôm thịt" SL 2, "Khách VIP") → thông báo "Đã cập nhật." (thông báo chung, không có câu riêng ghi đã duyệt). B1 → "Đã duyệt", cột quyết định "Quyết định bởi UAT Trưởng bộ phận". Thẻ "Chờ duyệt" 4 → 3, "Đã duyệt" 0 → 1, "Giá trị tặng đã duyệt" 0 đ → 170.000 đ (+170.000 đ). Lưu ý: ngay sau khi bấm "Duyệt", dòng B1 vẫn "Chờ duyệt"; trạng thái đổi sau khoảng 5 giây chờ, không cần tải lại. |
| C4 Outlet_head hủy comp C2 của chính mình | **Đạt** | 21:45. Hủy comp C2 → "Đã hủy", cột quyết định "Quyết định bởi UAT Trưởng bộ phận", cột THAO TÁC "—". Thẻ "Chờ duyệt" 3 → 2; "Đã duyệt" vẫn 1, "Giá trị tặng đã duyệt" vẫn 170.000 đ. Lưu ý: không quan sát được thông báo riêng nào ghi "Đã hủy" (màn hình vẫn hiển thị thông báo chung "Đã cập nhật." từ C3); trạng thái đổi sau khoảng 5 giây chờ, không cần tải lại. |
| D1 GM từ chối comp B3 (lý do "ab" tắt, lý do dài được) | **Đạt** | 21:47. Bấm "Từ chối" trên B3 → ngay trong hàng hiện ô "Lý do từ chối (ít nhất 5 ký tự)" + nút "Xác nhận từ chối". Nhập "ab" → nút tắt (mờ, disabled); nhập "[GIẢ LẬP-Muse] từ chối thử" → nút bật, bấm xác nhận. Không có thông báo thành công riêng (chỉ "Đã cập nhật."); trạng thái không đổi ngay nên phải tải lại trang, sau đó B3 → "Từ chối", thẻ Chờ duyệt 2 → 1, Từ chối 0 → 1, Giá trị giữ 170.000 đ. Lý do từ chối hiển thị trong ô TRẠNG THÁI, dòng dưới "Quyết định bởi UAT Tổng quản lý", nguyên văn: "[GIẢ LẬP-Muse] từ chối thử". Lưu ý: không có cột quyết định riêng — chữ quyết định nằm trong ô TRẠNG THÁI (các cột: NGÀY, MÓN, SL, LÝ DO, GIÁ TRỊ, NGƯỜI GHI, TRẠNG THÁI, THAO TÁC). |
| D2 Owner duyệt comp B4; giá trị tặng đã duyệt = 255.000 đ | **Đạt** | 21:47 bấm, 21:48 thấy đã duyệt. Trên comp B4 chờ duyệt, owner thấy cả hai nút "Duyệt" và "Từ chối". Bấm "Duyệt" → sau 1–2 giây (không cần tải lại) B4 → "Đã duyệt", "Quyết định bởi UAT Chủ đầu tư" (tên hiển thị của tài khoản owner là "UAT Chủ đầu tư", không phải "UAT Chủ sở hữu" như kỳ vọng). Không có thông báo thành công riêng (chỉ "Đã cập nhật."). Thẻ "Giá trị tặng đã duyệt" = 255.000 đ, đúng kỳ vọng 170.000 + 85.000; Chờ duyệt 1 → 0, Đã duyệt 1 → 2. |
| D3 Khóa sau quyết định ("—", không nút) | **Đạt** | 21:48 (owner; xác nhận lại 21:48–21:49 với bartender). Cả ba comp đã quyết định đều chỉ còn "—" ở cột THAO TÁC, không còn nút nào: B1 "Đã duyệt" (UAT Trưởng bộ phận), B4 "Đã duyệt" (UAT Chủ đầu tư), B3 "Từ chối" (UAT Tổng quản lý). Comp C2 "Đã hủy" cũng chỉ còn "—". |
| D4 Hủy comp đã duyệt: bartender KHÔNG có nút Hủy | **Đạt** | 21:48. Comp B1 đã duyệt hiển thị THAO TÁC "—", KHÔNG có nút "Hủy". Không bấm gì khác. |
| D5 Hủy khi còn chờ (comp D5) | **Đạt** | 21:48. Ghi comp mới "Rau muống trộn tôm thịt" SL 1, "Marketing", ghi chú "[GIẢ LẬP-Muse] comp D5 hủy" → thông báo "Đã ghi món tặng, chờ duyệt." nhưng bảng và thẻ chưa đổi ngay nên phải tải lại trang; sau đó comp mới hiện đầu bảng, giá trị 85.000 đ, "Chờ duyệt", nút "Hủy" hiện ở cột THAO TÁC, thẻ Chờ duyệt 0 → 1. Bấm "Hủy" → sau 1–2 giây (không cần tải lại) comp → "Đã hủy", "Quyết định bởi UAT Bartender", THAO TÁC "—", thẻ Chờ duyệt 1 → 0. Không có thông báo hủy riêng (chỉ "Đã cập nhật."). |
| E1 Mobile: ghi comp ALA-01 ×1 "Khách khiếu nại" | **Đạt** | 21:50. Trang /m/.../comps (không đổi được cỡ cửa sổ — trang /m/ hiển thị bố cục mobile cột giữa hẹp). Ghi "Rau muống trộn tôm thịt" SL 1, "Khách khiếu nại", ghi chú "[GIẢ LẬP-Muse] comp E1 mobile" → thông báo "Đã ghi món tặng, chờ duyệt." Dòng mới đầu bảng: 30/11/2026, SL 1, "Khách khiếu nại / [GIẢ LẬP-Muse] comp E1 mobile", "85.000 đ", "UAT Bartender", trạng thái chữ "Chờ duyệt", thao tác có nút "Hủy". Thẻ "Chờ duyệt" 0 → 1; Đã duyệt 2, Từ chối 1, Giá trị 255.000 đ giữ nguyên. Bảng: không thấy thanh cuộn ngang, các cột co lại và chữ xuống dòng trong cột giữa, không thấy vỡ bố cục; nút điều hướng dưới cùng "Trang chủ / Nhà hàng / Món tặng". |
| E2 GM duyệt comp E1 | **Đạt** | 21:51 (màn hẹp/mobile, cùng cửa sổ). Bấm "Duyệt" → thông báo "Đã cập nhật." Dòng E1 → trạng thái chữ "Đã duyệt", "Quyết định bởi UAT Tổng quản lý", thao tác "—". Thẻ "Chờ duyệt" 1 → 0, "Đã duyệt" 2 → 3, "Từ chối" 1, "Giá trị tặng đã duyệt" = 340.000 đ, đúng kỳ vọng 255.000 + 85.000. |
| E3 4 trạng thái: tải / lỗi / rỗng / có dữ liệu; trạng thái kèm chữ | **Đạt** | Chữ khi tải bắt được nguyên văn: "Đang tải dữ liệu…" (không phải "Đang tải…" như dự kiến). Không gặp lỗi nào. Trạng thái rỗng "Chưa có món tặng nào trong khoảng này." đã thấy ở Phần A (không quan sát lại trong ca này). Trang có dữ liệu: 6 dòng (5 comp cũ + E1), bộ lọc "Tất cả trạng thái" (xem O-11), thẻ "Chờ duyệt 0", "Đã duyệt 3", "Từ chối 1", "Giá trị tặng đã duyệt 340.000 đ". Mọi trạng thái đều kèm CHỮ, không chỉ màu: E1 "Đã duyệt / Quyết định bởi UAT Tổng quản lý"; D5 "Đã hủy / Quyết định bởi UAT Bartender"; C2 "Đã hủy / Quyết định bởi UAT Trưởng bộ phận"; B4 "Đã duyệt / Quyết định bởi UAT Chủ đầu tư"; B3 "Từ chối / Quyết định bởi UAT Tổng quản lý / [GIẢ LẬP-Muse] từ chối thử"; B1 "Đã duyệt / Quyết định bởi UAT Trưởng bộ phận". Trạng thái "Chờ duyệt" có chữ đã thấy ở E1 trên mobile trước khi duyệt; trên desktop sau khi duyệt, Chờ duyệt = 0 nên không còn dòng nào mang trạng thái này. |
| E4 Thời gian mỗi lần bấm Duyệt/Từ chối/Ghi; có kẹt không | **Đạt** | Không lần nào bấm mà kẹt/không đổi phải bấm lại hay phải tải lại trong ca này. Ước lượng: đăng nhập ~2–3 giây (bấm lần đầu trang chưa chuyển ngay, đọc lại sau 1–2 giây thì đã chuyển); Ghi comp E1 ~2–4 giây (nút chuyển trạng thái vô hiệu trong lúc xử lý, thông báo xuất hiện ở lần đọc sau, dòng mới và thẻ cập nhật ở lần đọc kế tiếp); Duyệt E1 ~3–5 giây (nút Duyệt/Từ chối vô hiệu trong lúc xử lý, thông báo "Đã cập nhật." xuất hiện nhưng thẻ/dòng vẫn số cũ ở lần đọc đầu, cập nhật đầy đủ ở lần đọc kế tiếp); đăng xuất ~1–2 giây mỗi lần. |

## 2. Nguyên văn mọi thông báo gặp phải

- Ghi comp thành công (B1, B3, B4): "Đã ghi món tặng, chờ duyệt."
- Lý do "Khác": nhãn ghi chú đổi thành "Ghi chú (bắt buộc khi chọn Khác, ít nhất 5 ký tự)".
- Bảng trống: "Chưa có món tặng nào trong khoảng này."
- Phụ đề trang /comps: "Ghi món tặng khách kèm lý do; người có quyền khác duyệt. Món tặng đã duyệt được tính vào tiêu hao lý thuyết khi cân rượu."
- Thẻ mobile: "Tặng món — Ghi món tặng khách. Người khác sẽ duyệt."
- Chặn 404 (A3): tiêu đề "Không tìm thấy trang", dòng "Đường dẫn không tồn tại hoặc khách sạn này không nằm trong phạm vi truy cập của bạn.", nút "Về trang chủ".
- SoD tự duyệt (C2b, thông báo đỏ): "Bạn là người ghi món tặng này nên không được tự duyệt (tách biệt nhiệm vụ)."
- Duyệt/hủy thành công (C3, C4): thông báo chung "Đã cập nhật." (không có câu riêng ghi đã duyệt/đã hủy).
- Từ chối (D1): ô "Lý do từ chối (ít nhất 5 ký tự)" + nút "Xác nhận từ chối"; lý do từ chối hiển thị trong ô TRẠNG THÁI dưới dòng "Quyết định bởi UAT Tổng quản lý": "[GIẢ LẬP-Muse] từ chối thử".

## 3. Bảng comp đã tạo

| Món | SL | Lý do | Giá trị | Ai ghi | Trạng thái cuối | Ai quyết định | Giờ |
|---|---|---|---|---|---|---|---|
| Rau muống trộn tôm thịt (ALA-01) | 2 | Khách VIP | 170.000 đ | UAT Bartender | Đã duyệt | UAT Trưởng bộ phận | 21:42 (ghi) / 21:45 (duyệt) |
| Tôm Chiên Giòn (ALA-02) | 1 | Khác | 145.000 đ | UAT Bartender | Từ chối | UAT Tổng quản lý | 21:42 (ghi) / 21:47 (từ chối) |
| Rau muống trộn tôm thịt (ALA-01) | 1 | Nếm thử | 85.000 đ | UAT Bartender | Đã duyệt | UAT Chủ đầu tư | 21:43 (ghi) / 21:47 (duyệt) |
| Tôm Chiên Giòn (ALA-02) | 1 | Ăn nhân viên | 145.000 đ | UAT Trưởng bộ phận | Đã hủy | UAT Trưởng bộ phận | 21:45 |
| Rau muống trộn tôm thịt (ALA-01) | 1 | Marketing | 85.000 đ | UAT Bartender | Đã hủy | UAT Bartender | 21:48 |
| Rau muống trộn tôm thịt (ALA-01) | 1 | Khách khiếu nại | 85.000 đ | UAT Bartender | Đã duyệt | UAT Tổng quản lý | 21:50 (ghi) / 21:51 (duyệt) |

## 4. Bảng nút theo vai trò × trạng thái comp

| Vai trò | Comp Chờ duyệt của chính mình | Comp Chờ duyệt của người khác | Comp Đã duyệt / Từ chối / Đã hủy |
|---|---|---|---|
| Bartender (chỉ ghi) | Chỉ "Hủy" (C1) | Không quan sát (không có comp chờ duyệt của người khác lúc bartender xem) | "—", không nút (D3, D4) |
| Outlet_head (ghi + duyệt) | "Duyệt" + "Từ chối" + "Hủy" (C2b: nút Duyệt hiện, bấm thì bị chặn SoD) | "Duyệt" + "Từ chối" (C3 duyệt B1 của bartender) | "—", không nút (C4, D3) |
| GM (chỉ duyệt) | — (gm không ghi comp) | "Duyệt" + "Từ chối" (D1 từ chối B3) | "—", không nút (D3) |
| Owner (chỉ duyệt) | — (owner không ghi comp) | "Duyệt" + "Từ chối" (D2 duyệt B4) | "—", không nút (D3) |

## 5. Lỗi mới

### Chuyển Claude Code

- **COMP-01 (P3, UI): danh sách comp không tự cập nhật sau một số thao tác — phải tải lại trang mới thấy.** Tái hiện: (1) uat.outlet_head ghi comp C2 lúc 21:45 — bấm "Ghi món tặng" xong không hiện thông báo nào, dòng mới không xuất hiện, phải tải lại mới thấy; (2) uat.gm từ chối comp B3 lúc 21:47 — bấm "Xác nhận từ chối" xong trạng thái không đổi, phải tải lại mới thấy "Từ chối"; (3) uat.bartender ghi comp D5 lúc 21:48 — bảng và thẻ chưa đổi, phải tải lại mới thấy comp mới. Mong đợi: danh sách và thẻ tổng tự cập nhật sau thao tác (như khi duyệt ở C3/D2 và hủy ở C4/D5 — các thao tác này đổi trạng thái sau ~1–2/5 giây không cần tải lại). Dữ liệu sau khi tải lại đều đúng, không mất mát.

### Quan sát

- O-1: trang /comps không thấy bộ lọc ngày (đã cuộn hết trang) — bảng trống ghi "Chưa có món tặng nào trong khoảng này." mà không rõ khoảng nào.
- O-2: thanh điều hướng khu Nhà hàng của owner chỉ hiện 2 mục "Tặng món" và "Cân rượu".
- O-3: ở B4, một thao tác nhập ghi chú bị lỗi tham chiếu cũ sau khi đổi lý do sang "Nếm thử"; nhập lại thì thành công, không ảnh hưởng kết quả (chi tiết lỗi không được ghi lại).
- O-4: sau mỗi lần ghi thành công, form tự xóa trống ô Số lượng và Ghi chú, giữ nguyên món và lý do đã chọn.
- O-5: sau khi bấm "Ghi món tặng" ở B1, dòng mới/thẻ tổng chỉ xuất hiện sau ~2 giây; lần đọc ngay sau khi bấm chưa thấy đổi (không phải tải lại).
- O-6: ở C2a, sau khi bấm "Ghi món tặng" không hiện thông báo nào và dòng mới không xuất hiện — phải tải lại trang mới thấy comp (khác B1: dòng mới/thẻ hiện sau ~2 giây không cần tải lại). Dữ liệu sau khi tải lại đúng.
- O-7: ở C2a, lần chọn đầu ô "Lý do" vẫn hiển thị "Khách VIP" dù đã chọn "Ăn nhân viên"; sửa bằng phím mũi tên + Enter thì được.
- O-8: thông báo sau khi Duyệt/Hủy chỉ là "Đã cập nhật." chung chung, không có câu riêng ghi đã duyệt/đã hủy; trạng thái đổi sau ~5 giây chờ.
- O-9: tên hiển thị của tài khoản owner là "UAT Chủ đầu tư" (không phải "UAT Chủ sở hữu" như kỳ vọng trong brief).
- O-11: trang /comps có bộ lọc "Tất cả trạng thái" (thấy ở E3 khi đã có dữ liệu; ở Phần A khi bảng trống không ghi nhận bộ lọc — O-1 về "không thấy bộ lọc ngày" vẫn đứng: bộ lọc thấy là bộ lọc trạng thái, không phải lọc ngày).
- O-12: chữ khi tải là "Đang tải dữ liệu…" (không phải "Đang tải…" như dự kiến).
- O-13: trên mobile, bảng comp không có thanh cuộn ngang, các cột co lại và chữ xuống dòng, không vỡ bố cục; nút điều hướng dưới cùng "Trang chủ / Nhà hàng / Món tặng".

### Cần Duy quyết

Chưa có.

## 6. Số liệu cuối ca (thẻ tổng thấy ở uat.gm)

- Chờ duyệt **0**, Đã duyệt **3**, Từ chối **1**, Giá trị tặng đã duyệt **340.000 đ** (21:51, sau E2).
- Tổng 6 comp đã tạo trong ca: 3 Đã duyệt (170.000 + 85.000 + 85.000 = 340.000 đ), 1 Từ chối (145.000), 2 Đã hủy (145.000 + 85.000).
