# Báo cáo kiểm chức năng Bảo trì: Phiếu sửa chữa (Q320)

- **Main:** 4413239 (kiểm bằng git fetch trước ca; "Q320: sinh lai database.types sau khi ap migration 609" ← afa811a Merge feat/q320-maintenance-tickets ← 4561513 Q320: bao tri - phieu sua chua: migration, RPC, pgTAP 27/27, giao dien, SoD dong phieu)
- **Site:** https://erp-hotelhoian.vercel.app — chỉ TEST47 (b0000000-0000-4000-8000-000000000002)
- **Thời gian:** 01/12/2026, 17:21–17:56 (giờ Asia/Ho_Chi_Minh). 7 task trình duyệt tuần tự, cloud Environment 1.
- **Tài khoản:** uat.* (hạn 13/12/2026). Mật khẩu/PIN do Duy cung cấp, không ghi vào file/log/ảnh.
- **Lưu ý đã biết từ đầu ca và áp dụng xuyên suốt:** các nút thao tác ("Nhận việc", "Hoàn thành", "Đóng phiếu", "Mở lại", "Giao việc", "Hủy phiếu") chỉ xuất hiện ở cột "Thao tác" trên trang DANH SÁCH; trang chi tiết không có nút nào (xem MNT-01). Mọi thao tác trong ca làm ở trang danh sách, trừ khi ghi rõ khác.
- **Không đổi trạng thái phòng nào trong ca.**

## 1. Bảng A1–A4, B1–B6, C1–C5, D1–D4, E1–E4, F1–F5

| Bước | Kết quả | Bằng chứng |
|---|---|---|
| A1 hk_attendant: sidebar + form + bộ lọc + điện thoại | Đạt | Sidebar CÓ "Bảo trì" (nhóm NGHIỆP VỤ). Tiêu đề "Bảo trì"; mô tả: "Báo sự cố sửa chữa ở phòng hoặc khu vực, kỹ thuật nhận việc và xử lý, người khác xác nhận đóng phiếu". Form "Báo sự cố": Tiêu đề, Mô tả (không bắt buộc), Vị trí (Phòng/Khu vực), Ưu tiên (Thấp/Bình thường/Cao/Khẩn), Phòng (101–110, 201–214, 301–306), nút "Gửi báo sự cố" đang disabled khi form trống. Danh sách rỗng: "Chưa có phiếu sửa chữa nào." Bộ lọc đủ 6 mục: Tất cả, Mới, Đang xử lý, Chờ xác nhận, Đã đóng, Đã hủy. Điện thoại /m/.../maintenance: tiêu đề "Báo sự cố sửa chữa", thanh dưới "Màn hình hiện trường" CÓ "Bảo trì" (đang chọn), cùng form/bộ lọc, danh sách rỗng |
| A2 owner / cost_controller / internal_audit: chỉ xem | Đạt | Cả 3 đều CÓ "Bảo trì" trong sidebar, mở được trang, danh sách rỗng, bộ lọc đủ 6 mục. KHÔNG có form/nút "Báo sự cố". KHÔNG có nút thao tác nào trên danh sách |
| A3 storekeeper / purchaser / receiver / bartender: không có chức năng | Đạt | Cả 4 đều KHÔNG có "Bảo trì" trong sidebar; gõ thẳng URL đều ra 404, nguyên văn: "Không tìm thấy trang" / "Đường dẫn không tồn tại hoặc khách sạn này không nằm trong phạm vi truy cập của bạn." + nút "Về trang chủ" |
| A4 engineer: Bảo trì + Điện – nước + form | Đạt | Sidebar CÓ cả "Bảo trì" và "Điện – nước" (nhóm NGHIỆP VỤ). Form "Báo sự cố" đầy đủ như hk_attendant; danh sách rỗng; bộ lọc đủ 6 mục |
| B1 Báo T1 (hk_attendant, P.102, Cao) | Đạt | Nút "Gửi báo sự cố" TẮT trước khi chọn vị trí. Sau khi nhập đủ (tiêu đề + mô tả + P.102) nút BẬT ("Không chắc" trường nào là điều kiện đủ vì nhập cùng một lượt). Toast: "Đã gửi báo sự cố." Dòng mới đầu bảng: MNT-TEST47-LE-2612-0001, "P.102" kèm "Sạch", "[GIẢ LẬP-Muse] Máy lạnh phòng 102 không mát", "Cao", "Mới", người nhận "—", thao tác "Hủy phiếu". Form tự reset sau khi gửi (ưu tiên giữ "Cao", nút lại TẮT) |
| B2 Vị trí = Khu vực: trống / 1 ký tự / "Sảnh" | Đạt (sau kiểm lại) | Lần đầu "Không chắc": tiêu đề trống suốt B2 nên nút TẮT cả 3 lần (trống/"a"/"Sảnh"). Kiểm lại ở Phần C với tiêu đề đã có: khu vực "a" (1 ký tự) → nút TẮT; "Sảnh" → nút BẬT. Kết luận: ô khu vực yêu cầu tối thiểu 2 ký tự. Không gửi sự cố thừa |
| B3 Báo T2–T5 | Đạt | T2 = MNT-TEST47-LE-2612-0002 (Sảnh lễ tân, Khẩn, front_desk, mô tả "Nước rò ra sàn"); T3 = MNT-TEST47-LE-2612-0003 (Phòng máy, Bình thường, engineer); T4 = MNT-TEST47-LE-2612-0004 (P.103, Thấp, hk_supervisor); T5 = MNT-TEST47-LE-2612-0005 (Kho tổng, Thấp, gm). Mỗi lần gửi đều toast "Đã gửi báo sự cố." T4: bảng cần ~5 giây mới hiện dòng mới (không phải tải lại) |
| B4 Chi tiết T1 | Đạt | URL /engineering/maintenance/bb41bb14-c9da-472a-828e-8a18849ed71e. Tiêu đề: "MNT-TEST47-LE-2612-0001 · [GIẢ LẬP-Muse] Máy lạnh phòng 102 không mát"; dòng phụ "P.102 · Cao · Mới". Mô tả: "Nóng suốt đêm". Người báo: "UAT Nhân viên buồng". Lúc báo: "17:28:41 1/12/2026". Người nhận: "—". Người hoàn thành: "—". Trạng thái phòng: "Sạch". Lịch sử 1 dòng: "17:28:41 1/12/2026 · Mới · UAT Nhân viên buồng" |
| B5 Cảnh báo khẩn (T2) | Đạt | Có cảnh báo mới, dòng đầu bảng /alerts: "Sự cố sửa chữa khẩn: [GIẢ LẬP-Muse] Vòi nước sảnh rò", mã MAINTENANCE_URGENT, mức Vàng, giờ "17:29 01-12", cột "Đã gửi" ghi "Chưa gửi". Chuông gm: 12 ("Cảnh báo chưa xử lý (12)"); bảng 14 dòng, 12 dòng còn nút "Đánh dấu đã xử lý". KHÔNG bấm "Đánh dấu đã xử lý". T1/T3/T4/T5 KHÔNG sinh cảnh báo (đọc toàn bộ 14 dòng; còn lại chỉ có SPIRIT_VARIANCE 15:06 01-12, MINIBAR_CHECK_REQUESTED, PERMISSION_CRITICAL_CHANGED Đỏ 12-11) |
| B6 Phòng 102/103 vẫn "Sạch" | Đạt | Trang "Trạng thái phòng": P.102 "Sạch" (Standard (Demo), cập nhật bởi UAT Nhân viên buồng lúc 17:05 30-11); P.103 "Sạch" (Standard (Demo), cập nhật bởi UAT Giám sát buồng lúc 16:56 30-11). Bộ lọc: "Tất cả (30)", "Bẩn (0)", "Đang dọn (0)", "Sạch (30)", "Đã kiểm (0)", "Hỏng (0)" |
| C1 Nhận việc T1 (engineer) | Đạt (danh sách) / Không đạt (chi tiết) | Engineer mở CHI TIẾT T1 lúc "Mới" → KHÔNG có nút "Nhận việc" (kiểm 2 lần + tải lại). hk_attendant mở chi tiết → cũng không có (đúng kỳ vọng KHÔNG). Engineer bấm "Nhận việc" ở DANH SÁCH (cột Thao tác) 17:37:46 → "Đã cập nhật phiếu.", "Đang xử lý", người nhận "UAT Kỹ thuật", nút còn lại "Hoàn thành" (không còn "Nhận việc"). Xem MNT-01 |
| C2 Hoàn thành T1 lần 1 (engineer) | Đạt | "Hoàn thành" → ô "Ghi chú kết quả (ít nhất 5 ký tự)"; "ab" → nút "Xác nhận" TẮT; "[GIẢ LẬP-Muse] Đã nạp gas và vệ sinh máy lạnh" → "Chờ xác nhận". Engineer KHÔNG có nút nào trên T1 lúc này (đúng kỳ vọng) |
| C3 Mở lại T1 (hk_attendant, người báo) | Đạt (danh sách) / Không đạt (chi tiết) | CHI TIẾT T1 lúc "Chờ xác nhận" → KHÔNG có "Đóng phiếu"/"Mở lại". DANH SÁCH có CẢ HAI nút. "Mở lại": "ab" → Xác nhận TẮT; "[GIẢ LẬP-Muse] Vẫn chưa mát, nhờ kiểm tra lại" → về "Đang xử lý". Xem MNT-01 |
| C4 Hoàn thành lần 2 + Đóng T1 | Đạt | Engineer "Hoàn thành" lần 2 "[GIẢ LẬP-Muse] Đã thay tụ máy nén" → "Chờ xác nhận". hk_attendant "Đóng phiếu": ô "Ghi chú (không bắt buộc)", nút "Xác nhận" BẬT khi để trống → đóng với ghi chú trống → "Đã đóng", cột "Thao tác" trống (không nút) |
| C5 Lịch sử T1 (6 sự kiện) | Đạt | Đủ 6 dòng nguyên văn (xem mục 2). Kết quả hiện ghi chú cuối: "[GIẢ LẬP-Muse] Đã thay tụ máy nén". Chi tiết cuối: "P.102 · Cao · Đã đóng", Người nhận + Người hoàn thành "UAT Kỹ thuật", Trạng thái phòng "Sạch" |
| D0 Trạng thái T2/T3 trước khi làm | Đạt | Cả hai "Mới", người nhận "—", nút "Nhận việc", "Hủy phiếu" (engineer xem). Làm tiếp |
| D1 SoD: engineer tự đóng T3 sau khi tự hoàn thành | Đạt | Nhận việc → "Đang xử lý"; Hoàn thành "[GIẢ LẬP-Muse] Đã siết lại bóng đèn" → "Chờ xác nhận", nút còn lại "Đóng phiếu", "Mở lại". Bấm "Đóng phiếu" → BỊ CHẶN, nguyên văn: "Bạn là người đã đánh dấu hoàn thành phiếu này nên không được tự đóng (tách biệt nhiệm vụ)." Trạng thái giữ "Chờ xác nhận". Form đóng vẫn mở sau khi bị chặn (bấm "Bỏ qua" để đóng form) |
| D2 GM đóng T3 | Đạt | GM "Đóng phiếu" T3 → "Đã đóng", cột "Thao tác" trống |
| D3 GM giao T2 → engineer hoàn thành → GM đóng | Đạt | GM "Giao việc" T2: ô "Giao cho" có các lựa chọn "Giao cho" (mặc định), "test 01", "UAT Kỹ thuật". CÓ UAT Kỹ thuật + test 01; KHÔNG có hk_attendant/front_desk ("UAT Nhân viên buồng"/"UAT Lễ tân"). Giao UAT Kỹ thuật → "Đang xử lý", người nhận "UAT Kỹ thuật"; GM thấy nút "Giao việc", "Hoàn thành", "Hủy phiếu" trên T2. Engineer "Hoàn thành" "[GIẢ LẬP-Muse] Đã thay gioăng vòi" → "Chờ xác nhận" (engineer không còn nút). GM "Đóng phiếu" → "Đã đóng" |
| D4 GM có nút "Hoàn thành" trên phiếu Đang xử lý của người khác | Đạt (qua quan sát D3) | Lúc D4 không còn phiếu "Đang xử lý" để quan sát (bộ lọc trống). Nhưng trong D3, khi T2 "Đang xử lý" và giao cho UAT Kỹ thuật, GM thấy nút "Hoàn thành" trên dòng T2 (không bấm) — đúng kỳ vọng GM có quyền quản lý |
| E1 Người báo hủy T4 khi còn "Mới" | Đạt | hk_supervisor thấy nút "Hủy phiếu" trên T4. Form mở trong cột Thao tác, ô "Lý do hủy (ít nhất 5 ký tự)"; "ab" → Xác nhận TẮT; "[GIẢ LẬP-Muse] Đã tự siết lại tay nắm" → "Đã hủy", toast "Đã cập nhật phiếu." Chi tiết T4 hiện "Lý do hủy: [GIẢ LẬP-Muse] Đã tự siết lại tay nắm". Lịch sử: "17:47:15 1/12/2026 · Mới → Đã hủy · UAT Giám sát buồng · [GIẢ LẬP-Muse] Đã tự siết lại tay nắm" |
| E2 GM hủy T5 khi đang xử lý | Đạt | Engineer nhận T5 → "Đang xử lý", người nhận "UAT Kỹ thuật". GM "Hủy phiếu" T5 "[GIẢ LẬP-Muse] Hủy thử khi đang xử lý" → "Đã hủy", người nhận vẫn "UAT Kỹ thuật" |
| E3 Người báo không hủy được phiếu đã có người nhận (T6) | Đạt | T6 = MNT-TEST47-LE-2612-0006 (Khu vực "Bếp", Thấp, hk_attendant). Engineer nhận → "Đang xử lý". Người báo hk_attendant xem T6: KHÔNG có nút "Hủy phiếu" (cột Thao tác trống). GM hủy T6 "[GIẢ LẬP-Muse] Hủy T6 sau khi kiểm" → "Đã hủy" |
| E4 Phiếu đã đóng/hủy: cột thao tác | Đạt | Cả 6 phiếu (T1–T3 "Đã đóng", T4–T6 "Đã hủy") đều có cột "Thao tác" trống, không nút. Lưu ý: ô không hiển thị ký tự "—" mà để trống hẳn; "—" chỉ xuất hiện ở cột "Người nhận" của T4 |
| F1 Owner: danh sách + bộ lọc | Đạt | Đủ 6 phiếu. "Tất cả": 6; "Đã đóng": 3 (0001, 0002, 0003); "Đã hủy": 3 (0004, 0005, 0006); "Mới"/"Đang xử lý"/"Chờ xác nhận": 0 dòng, hiện "Chưa có phiếu sửa chữa nào." |
| F2 Owner mở chi tiết T1 | Đạt (sau kiểm chứng lại) | Mở được, KHÔNG có nút thao tác, chỉ có liên kết "← Về danh sách". Nội dung thật đã kiểm chứng lại (xem O-8): tiêu đề "MNT-TEST47-LE-2612-0001 · [GIẢ LẬP-Muse] Máy lạnh phòng 102 không mát", "P.102 · Cao · Đã đóng", mô tả "Nóng suốt đêm", Người báo "UAT Nhân viên buồng", Lúc báo "17:28:41 1/12/2026", Người nhận + Người hoàn thành "UAT Kỹ thuật", Trạng thái phòng "Sạch", "Kết quả: [GIẢ LẬP-Muse] Đã thay tụ máy nén", mục "Lịch sử" 6 dòng như C5 |
| F3 Điện thoại: báo T7, engineer thấy "Nhận việc", GM hủy dọn | Đạt | hk_attendant trên /m/.../maintenance: thanh dưới CÓ "Bảo trì". Báo T7 = MNT-TEST47-LE-2612-0007 (P.104, Thấp, "[GIẢ LẬP-Muse] Vòi sen phòng 104 yếu"), toast "Đã gửi báo sự cố.", hiển thị "P.104 Sạch", "Thấp", "Mới", người nhận "—". Engineer trên điện thoại thấy nút "Nhận việc" trên T7 (KHÔNG bấm). GM hủy T7 "[GIẢ LẬP-Muse] Hủy phiếu điện thoại sau khi kiểm" → "Đã hủy". Cuối ca: 7 phiếu (T1–T3 "Đã đóng", T4–T7 "Đã hủy"). Xem O-4 (bố cục bảng điện thoại) |
| F4 Đủ 4 trạng thái màn hình | Đạt | Chữ tải bắt được: "Đang tải dữ liệu…" (danh sách) và "Đang tải…" (chi tiết) — khác một chút so với kỳ vọng "Đang tải…". Khi gửi/hủy hiện "Đang xử lý…". Lỗi: không gặp lỗi nào. Rỗng: "Chưa có phiếu sửa chữa nào." (Phần A + các bộ lọc 0 dòng). Có dữ liệu: bảng 6–7 phiếu. Trạng thái và ưu tiên LUÔN kèm chữ ("Mới", "Đã đóng", "Đã hủy"; "Thấp", "Bình thường", "Cao", "Khẩn") |
| F5 Thời gian thao tác | Đạt | Gửi báo sự cố trên điện thoại ~1–2 giây; hủy phiếu trên điện thoại ~1–2 giây; đăng nhập ~1–2 giây mỗi lần. "Nhận việc"/"Hoàn thành"/"Đóng" không thực hiện trong Phần F nên không có số liệu riêng ở phần này (đã có ở Phần C/D: mỗi thao tác ~1–2 giây sau khi bấm, không lần nào phải tải lại để thấy trạng thái mới — trừ 1 lần đăng nhập GM ở Phần E phải tải lại, xem O-7). Sau mỗi lần bấm "Đăng xuất" màn cần thêm 1–2 giây mới chuyển sang trang đăng nhập |

## 2. Nguyên văn mọi thông báo

- "Đã gửi báo sự cố." (B1, B3, E3, F3 — mỗi lần báo phiếu)
- "Đã cập nhật phiếu." (mọi thao tác Nhận việc / Hoàn thành / Mở lại / Đóng phiếu / Hủy phiếu / Giao việc — C1–C4, D1–D3, E1–E3, F3)
- "Bạn là người đã đánh dấu hoàn thành phiếu này nên không được tự đóng (tách biệt nhiệm vụ)." (D1 — SoD chặn engineer tự đóng T3)
- "Không tìm thấy trang" / "Đường dẫn không tồn tại hoặc khách sạn này không nằm trong phạm vi truy cập của bạn." (A3 — gõ thẳng URL với tài khoản không có chức năng)
- "Chưa có phiếu sửa chữa nào." (A1 danh sách rỗng; các bộ lọc 0 dòng ở F1)
- "Đang tải dữ liệu…" (danh sách); "Đang tải…" (chi tiết); "Đang xử lý…" (khi gửi/hủy)
- "Sự cố sửa chữa khẩn: [GIẢ LẬP-Muse] Vòi nước sảnh rò" (B5 — tiêu đề cảnh báo MAINTENANCE_URGENT, mức Vàng)
- Nhãn form: "Ghi chú kết quả (ít nhất 5 ký tự)" (Hoàn thành); "Lý do mở lại (ít nhất 5 ký tự)" (Mở lại); "Lý do hủy (ít nhất 5 ký tự)" (Hủy phiếu); "Ghi chú (không bắt buộc)" (Đóng phiếu)

### Lịch sử T1 — nguyên văn 6 dòng (C5)

1. "17:28:41 1/12/2026 · Mới · UAT Nhân viên buồng"
2. "17:37:46 1/12/2026 · Mới → Đang xử lý · UAT Kỹ thuật"
3. "17:38:17 1/12/2026 · Đang xử lý → Chờ xác nhận · UAT Kỹ thuật · [GIẢ LẬP-Muse] Đã nạp gas và vệ sinh máy lạnh"
4. "17:39:15 1/12/2026 · Chờ xác nhận → Đang xử lý · UAT Nhân viên buồng · [GIẢ LẬP-Muse] Vẫn chưa mát, nhờ kiểm tra lại"
5. "17:39:55 1/12/2026 · Đang xử lý → Chờ xác nhận · UAT Kỹ thuật · [GIẢ LẬP-Muse] Đã thay tụ máy nén"
6. "17:40:31 1/12/2026 · Chờ xác nhận → Đã đóng · UAT Nhân viên buồng"

## 3. Bảng phiếu đã tạo

| Mã MNT | Tiêu đề | Vị trí | Ưu tiên | Ai báo | Trạng thái cuối | Ai nhận | Ai hoàn thành | Ai đóng/hủy | Giờ |
|---|---|---|---|---|---|---|---|---|---|
| MNT-TEST47-LE-2612-0001 (T1) | [GIẢ LẬP-Muse] Máy lạnh phòng 102 không mát | P.102 | Cao | hk_attendant (UAT Nhân viên buồng) | Đã đóng | UAT Kỹ thuật | UAT Kỹ thuật | Đóng: hk_attendant | Báo 17:28:41; đóng 17:40:31 |
| MNT-TEST47-LE-2612-0002 (T2) | [GIẢ LẬP-Muse] Vòi nước sảnh rò | Sảnh lễ tân | Khẩn | front_desk (uat.front_desk; tên hiển thị không ghi lại trong ca) | Đã đóng | UAT Kỹ thuật (GM giao) | UAT Kỹ thuật | Đóng: gm (UAT Tổng quản lý) | Báo 17:29; đóng 17:45 |
| MNT-TEST47-LE-2612-0003 (T3) | [GIẢ LẬP-Muse] Đèn phòng máy chập chờn | Phòng máy | Bình thường | engineer (UAT Kỹ thuật) | Đã đóng | UAT Kỹ thuật (tự nhận) | UAT Kỹ thuật | Đóng: gm (engineer tự đóng bị SoD chặn) | Báo 17:30; đóng 17:42–17:43 |
| MNT-TEST47-LE-2612-0004 (T4) | [GIẢ LẬP-Muse] Tay nắm cửa phòng 103 lỏng | P.103 | Thấp | hk_supervisor (UAT Giám sát buồng) | Đã hủy | — | — | Hủy: hk_supervisor | Báo 17:31; hủy 17:47:15 |
| MNT-TEST47-LE-2612-0005 (T5) | [GIẢ LẬP-Muse] Cửa kho kẹt | Kho tổng | Thấp | gm (UAT Tổng quản lý) | Đã hủy | UAT Kỹ thuật | — | Hủy: gm | Báo 17:32; hủy 17:48 |
| MNT-TEST47-LE-2612-0006 (T6) | [GIẢ LẬP-Muse] Quạt hút bếp ồn | Bếp | Thấp | hk_attendant (UAT Nhân viên buồng) | Đã hủy | UAT Kỹ thuật | — | Hủy: gm | Báo 17:48; hủy 17:51 |
| MNT-TEST47-LE-2612-0007 (T7) | [GIẢ LẬP-Muse] Vòi sen phòng 104 yếu | P.104 | Thấp | hk_attendant (điện thoại) | Đã hủy | — | — | Hủy: gm | Báo 17:53; hủy 17:55 |

## 4. Bảng nút theo vai trò × trạng thái phiếu

Nút ghi ở đây là nút thấy trên trang DANH SÁCH (cột "Thao tác"). Trang chi tiết KHÔNG có nút thao tác nào ở bất kỳ vai trò/trạng thái nào (xem MNT-01).

| Vai trò | Mới | Đang xử lý | Chờ xác nhận | Đã đóng | Đã hủy |
|---|---|---|---|---|---|
| hk_attendant — phiếu của mình | "Hủy phiếu" (B1, E1) | Không nút nào (E3: T6 đã có người nhận → cột Thao tác trống) | "Đóng phiếu", "Mở lại" (C3) | Không nút (E4) | Không nút (E4) |
| hk_attendant — phiếu người khác | Không kiểm | Không kiểm | Không kiểm | Không kiểm | Không kiểm |
| engineer — phiếu của mình (tự báo) | "Nhận việc", "Hủy phiếu" (D0: T3) | "Hoàn thành" (D1) | "Đóng phiếu", "Mở lại" (D1; "Đóng phiếu" bị SoD chặn khi bấm) | Không nút (E4) | Không nút (E4) |
| engineer — phiếu người khác | "Nhận việc", "Hủy phiếu" (D0: T2 của front_desk — xem O-9) | "Hoàn thành" (C1, C2, D3) | Không nút nào (C2: T1 sau khi engineer hoàn thành; D3: T2 sau khi engineer hoàn thành) | Không nút (E4) | Không nút (E4) |
| gm — phiếu của mình | "Hủy phiếu" (E2: T5 do gm báo; nút "Nhận việc" không ghi lại) | "Hủy phiếu" (E2: T5 đang xử lý; nút "Hoàn thành" không ghi lại ở phiếu của mình) | Không kiểm (không có phiếu Chờ xác nhận nào của gm) | Không nút (E4) | Không nút (E4) |
| gm — phiếu người khác | "Giao việc" (D3: T2), "Hủy phiếu" (E3: T6) | "Giao việc", "Hoàn thành", "Hủy phiếu" (D3: T2) | "Đóng phiếu" (D2: T3; D3: T2; "Mở lại" không ghi lại) | Không nút (E4) | Không nút (E4) |
| owner / cost_controller / internal_audit (chỉ xem) | Không nút (A2: danh sách rỗng; F2: chi tiết T1 không nút; nút trên dòng danh sách không ghi lại trong ca) | Không kiểm | Không kiểm | Không nút trên chi tiết (F2) | Không kiểm |

## 5. Cảnh báo khẩn B5

- Tiêu đề nguyên văn: "Sự cố sửa chữa khẩn: [GIẢ LẬP-Muse] Vòi nước sảnh rò"
- Mã: MAINTENANCE_URGENT; mức: Vàng; giờ: 17:29 01-12; cột "Đã gửi": "Chưa gửi"
- Chuông (gm): 12 ("Cảnh báo chưa xử lý (12)"); bảng 14 dòng, 12 dòng còn nút "Đánh dấu đã xử lý"
- T1/T3/T4/T5 KHÔNG sinh cảnh báo
- Chuông khác nhau theo vai trò (chỉ ghi quan sát): hk_attendant 2, engineer 1, hk_supervisor 2, gm 12; front_desk không thấy biểu tượng chuông ở đầu trang

## 6. Trạng thái phòng 102/103 trước và sau (B6)

- Trước ca (theo Q308, 30/11): cả 30 phòng "Sạch"
- Sau khi báo sự cố (17:33, 01/12): P.102 "Sạch" (Standard (Demo), cập nhật bởi UAT Nhân viên buồng lúc 17:05 30-11); P.103 "Sạch" (Standard (Demo), cập nhật bởi UAT Giám sát buồng lúc 16:56 30-11). Bộ lọc: "Sạch (30)", "Hỏng (0)"
- Kết luận: báo sự cố KHÔNG tự đổi trạng thái phòng — đúng kỳ vọng

## 7. Lỗi mới

### Chuyển Claude Code

- **MNT-01 (P3, UI): trang chi tiết phiếu không có nút thao tác nào.** Tái hiện: tài khoản uat.engineer@erp.internal (hoặc uat.hk_attendant@erp.internal), mở chi tiết bất kỳ phiếu nào (ví dụ /engineering/maintenance/bb41bb14-c9da-472a-828e-8a18849ed71e) ở bất kỳ trạng thái nào (Mới, Đang xử lý, Chờ xác nhận) — trang chỉ có liên kết "← Về danh sách", không có nút "Nhận việc"/"Hoàn thành"/"Đóng phiếu"/"Mở lại"/"Giao việc"/"Hủy phiếu". Thực tế: mọi thao tác chỉ làm được ở cột "Thao tác" trên trang danh sách. Mong đợi: trang chi tiết có nút thao tác theo quyền (hoặc xác nhận thiết kế chỉ làm ở danh sách). Luồng nghiệp vụ vẫn chạy đúng qua danh sách nên mức P3.

### Cần Duy quyết

Chưa có.

### Ghi nhận (quan sát, chưa đủ kết luận là lỗi)

- **O-1:** điều hướng mềm chậm — bấm "Tài chính"/tab lần đầu không đổi ngay (đã thấy ở các ca trước); trong ca này: sau khi bấm "Đăng nhập" (gm, trước khi hủy T6) trang không chuyển sau 5 giây — phải tải lại; sau tải lại phiên đã đăng nhập thành công. Đăng xuất cần thêm 1–2 giây mới chuyển trang.
- **O-2:** T4 sau khi bấm gửi cần ~5 giây mới hiện dòng mới trong bảng (không phải tải lại).
- **O-3:** ô khu vực yêu cầu tối thiểu 2 ký tự mới bật nút gửi (B2 kiểm lại: "a" tắt, "Sảnh" bật). Tiêu đề cũng bắt buộc (B2 lần đầu: tiêu đề trống thì nút tắt dù khu vực đã có).
- **O-4:** bảng điện thoại (trang /m/ mở trên cửa sổ desktop, cột nội dung ~660px) chật: 7 cột, chữ cột "SỰ CỐ" ngắt dòng từng từ, cột "THAO TÁC" ban đầu bị cắt ở mép phải (chỉ thấy "T..."), phải cuộn ngang mới thấy hết; cuộn sang phải thì cột "MÃ" lại bị cắt ở mép trái. Chữ không tràn ra ngoài trang; bảng nằm trong vùng cuộn ngang. Chưa kiểm trên điện thoại thật.
- **O-5:** cột "Thao tác" của phiếu đã đóng/hủy để trống hẳn, không hiển thị ký tự "—" như kỳ vọng trong brief; "—" chỉ xuất hiện ở cột "Người nhận".
- **O-6:** chữ khi tải là "Đang tải dữ liệu…" (danh sách) và "Đang tải…" (chi tiết), không phải "Đang tải…" như kỳ vọng trong brief (chữ "Đang tải dữ liệu…" là chữ chung toàn app).
- **O-7:** sau khi bấm "Đóng phiếu" và bị SoD chặn (D1), form đóng vẫn mở — phải bấm "Bỏ qua" để đóng form.
- **O-8 (ghi nhận về phương pháp, KHÔNG phải lỗi sản phẩm):** task Phần F đọc sai toàn bộ nội dung chi tiết T1 (mô tả "Máy lạnh phòng 102 không mát, cần kiểm tra gas.", người tạo "UAT Housekeeping", ngày tạo "30/11/2025, 17:00", "Không có ghi chú nào.", "Lịch sử xử lý: Chưa có lịch sử xử lý."). Kiểm chứng lại (đọc 2 lần, đối chiếu từng ký tự): nội dung thật là mô tả "Nóng suốt đêm", Người báo "UAT Nhân viên buồng", Lúc báo "17:28:41 1/12/2026", "Kết quả: [GIẢ LẬP-Muse] Đã thay tụ máy nén", mục "Lịch sử" 6 dòng như C5. Lần đọc sai đã loại khỏi kết quả; F2 trong báo cáo này dùng nội dung đã kiểm chứng.
- **O-9:** engineer thấy nút "Hủy phiếu" trên phiếu "Mới" của người khác (T2 do front_desk báo — D0). Chưa kiểm bấm nút này có bị máy chủ chặn không (không bấm vì T2 cần dùng cho D3). Cần Claude Code kiểm tra quyền ở RPC.
- **O-10:** danh sách giao việc (D3) có "test 01" (tài khoản TEST01) bên cạnh "UAT Kỹ thuật"; không có hk_attendant/front_desk. Brief chỉ kỳ vọng có UAT Kỹ thuật và không có hk_attendant/front_desk — ghi nhận, không kết luận.
- **O-11:** lần tải danh sách đầu tiên lúc 17:34 (Phần C) hiển thị T4 "Chờ xác nhận" và T3 "Đã đóng", nhưng từ 17:36 trở đi mọi phiếu đều "Mới" (trừ T1 sau các thao tác). "Không chắc" nguyên nhân — có thể đọc sai hoặc dữ liệu tạm. D0 (17:41) đã xác nhận T2/T3 đều "Mới" trước khi làm Phần D, và trạng thái nhất quán trong suốt Phần D.
- **O-12:** thông báo sau khi hủy phiếu chỉ là "Đã cập nhật phiếu." chung (không có thông báo riêng "đã hủy"); tương tự mọi thao tác đều dùng chung một thông báo "Đã cập nhật phiếu."
- **O-13:** trạng thái và ưu tiên trong bảng chỉ hiển thị chữ đen trên nền trắng, không quan sát thấy nền/viền badge màu rõ rệt (F4).
