# Báo cáo kiểm K6-01 — Chọn mẫu vai trò sau khi tick tay (Q307)

- **Thời gian:** 30/11/2026 16:07 → 16:23 (giờ Asia/Ho_Chi_Minh)
- **Phạm vi:** chỉ form tạo tài khoản `/admin/users/new`, site Production
  <https://erp-hotelhoian.vercel.app> (main `bf1a016` — Q307 chọn mẫu vai trò sau
  khi tick tay luôn cộng thêm). KHÔNG đụng khách sạn Son Hoi An Boutique Hotel & Spa.
- **Luật:** TUYỆT ĐỐI KHÔNG bấm nút "Tạo tài khoản" (hoặc nút lưu/gửi tương đương).
  KHÔNG nhập họ tên/email/mật khẩu. Chỉ thao tác trên ô chọn MẪU VAI TRÒ và các ô
  tích vai trò, rồi rời trang. KHÔNG đổi cấu hình/tài khoản/PIN/phân quyền; KHÔNG
  sửa code; KHÔNG CLI/SQL. Chỉ dùng phiên admin Duy đã đăng nhập, không đăng nhập
  tài khoản uat.* trong ca này. Sau MỖI thao tác chờ 1–2 giây rồi mới đọc các ô
  đang tích (tránh đọc trạng thái cũ).
- **Mục đích:** kiểm bản sửa Q307. Lỗi cũ (K6-01): sau khi người dùng đã tick tay
  một vai trò, lần chọn mẫu đầu tiên CỘNG THÊM đúng, nhưng lần chọn mẫu thứ hai
  lại THAY THẾ hết và làm mất vai trò đã tick tay. Quy tắc phải là: chưa tick tay
  lần nào → chọn mẫu THAY vai trò của mẫu trước (đã đạt ở K6.2/K6.5/K6.6); đã tick
  tay ít nhất một lần → MỌI lần chọn mẫu sau đó đều CỘNG THÊM, không xóa gì đã tích.
- **Mẫu có trong ô chọn:** Người tạo mua hàng; Người duyệt + nhận hàng; Lễ tân;
  Thủ kho; Buồng phòng; Tùy chọn. (Mẫu "Người tạo mua hàng" tương ứng Thu mua.)

## 1. Bảng các bước

| Bước | Kết quả | Bằng chứng |
| --- | ---- | ---- |
| 1.1 F5 — trạng thái ban đầu | **Đạt** | Mẫu "Người tạo mua hàng", chỉ "Thu mua — purchaser" tích. |
| 1.2 Chọn mẫu "Thủ kho" | **Đạt** | Mẫu "Thủ kho", chỉ "Thủ kho — storekeeper" tích. |
| 1.3 Tick tay "Nhận hàng ca sáng — receiver" | **Đạt** | Mẫu tự chuyển "Tùy chọn", tích {storekeeper, receiver}. |
| 1.4 Chọn mẫu "Người tạo mua hàng" | **Đạt** | Mẫu "Người tạo mua hàng", tích {receiver, storekeeper, purchaser} (cộng thêm). |
| 1.5 Chọn lại mẫu "Thủ kho" (QUYẾT ĐỊNH) | **Đạt** | Mẫu "Thủ kho", vẫn tích đủ {receiver, storekeeper, purchaser} — KHÔNG mất receiver. Lỗi cũ không tái hiện. Ảnh chụp 1.5 (agent chụp trong phiên trình duyệt, ảnh i12/i13: mẫu "Thủ kho", ô "Nhận hàng ca sáng — receiver" đang tích). |
| 1.6 Chọn thêm mẫu "Lễ tân" | **Đạt** | Mẫu "Lễ tân", tích {front_desk, receiver, storekeeper, purchaser} — thêm "Lễ tân — front_desk", các ô cũ vẫn còn. |
| 1.7 Chọn mẫu "Buồng phòng" | **Đạt** | Mẫu "Buồng phòng", tích {front_desk, receiver, hk_attendant, storekeeper, purchaser} — tích thêm đúng 1 vai trò của mẫu Buồng phòng là "Nhân viên buồng — hk_attendant"; ô "Quản lý buồng — sm_housekeeping" KHÔNG tích; các ô cũ vẫn còn. |
| 2.1 F5. Chọn mẫu "Thủ kho" | **Đạt** | Mẫu "Thủ kho", chỉ "Thủ kho — storekeeper" tích. |
| 2.2 Tick tay rồi bỏ tích "Nhận hàng ca sáng — receiver" | **Đạt** | Mẫu "Tùy chọn", chỉ "Thủ kho — storekeeper" tích (đúng kỳ vọng {storekeeper}, mẫu "Tùy chọn"). |
| 2.3 Chọn mẫu "Người tạo mua hàng" | **Đạt** | Mẫu "Người tạo mua hàng", tích {storekeeper, purchaser} — CỘNG THÊM (đã từng chạm tay), không chỉ còn {purchaser}. |
| 3.1 F5. Chọn mẫu "Thủ kho" | **Đạt** | Mẫu "Thủ kho", chỉ "Thủ kho — storekeeper" tích. |
| 3.2 Chọn mẫu "Lễ tân" | **Đạt** | Mẫu "Lễ tân", chỉ "Lễ tân — front_desk" tích ("Thủ kho" bị thay, không cộng) — không hồi quy. |
| 3.3 Chọn mẫu "Người tạo mua hàng" | **Đạt** | Mẫu "Người tạo mua hàng", chỉ "Thu mua — purchaser" tích — không hồi quy. |
| 4.1 F5. Tick tay "Kỹ thuật — engineer", chọn mẫu "Tùy chọn" | **Đạt** | Sau tick tay: mẫu tự chuyển "Tùy chọn", tích {engineer, purchaser}. Chọn mẫu "Tùy chọn" (ô chọn đã sẵn ở "Tùy chọn"): vẫn tích {engineer, purchaser}, không đổi gì. |
| 5.1 Rời trang không lưu, xác nhận không có tài khoản mới | **Đạt** | /admin/users hiển thị "Hiển thị 1–25 trên 25 tài khoản", tổng số vẫn 25 như kỳ vọng; không có tài khoản mới. Dòng đầu: Dương Ngọc Duy (dnduy@hueic.edu.vn, admin); dòng cuối hiển thị: UAT Trưởng bộ phận (UAT-OUTLET_HEAD). Lưu ý: không chắc thứ tự danh sách có phải thứ tự tạo mới nhất không (trên màn không ghi tiêu chí sắp xếp) — chỉ ghi đúng dòng đầu/dòng cuối quan sát được. |
| 5.2 Đăng xuất tài khoản quản trị | **Đạt** | Đã bấm "Đăng xuất"; trang về /login, ô "Email tài khoản"/"Mật khẩu" trống. |

## 2. Bảng "các ô vai trò đang tích" sau từng bước

| Bước | Mẫu đang chọn | Các ô đang tích |
| --- | ---- | ---- |
| 1.1 | Người tạo mua hàng | Thu mua — purchaser |
| 1.2 | Thủ kho | Thủ kho — storekeeper |
| 1.3 | Tùy chọn (tự chuyển) | Thủ kho — storekeeper; Nhận hàng ca sáng — receiver |
| 1.4 | Người tạo mua hàng | Nhận hàng ca sáng — receiver; Thủ kho — storekeeper; Thu mua — purchaser |
| 1.5 | Thủ kho | Nhận hàng ca sáng — receiver; Thủ kho — storekeeper; Thu mua — purchaser |
| 1.6 | Lễ tân | Lễ tân — front_desk; Nhận hàng ca sáng — receiver; Thủ kho — storekeeper; Thu mua — purchaser |
| 1.7 | Buồng phòng | Lễ tân — front_desk; Nhận hàng ca sáng — receiver; Nhân viên buồng — hk_attendant; Thủ kho — storekeeper; Thu mua — purchaser |
| 2.1 | Thủ kho | Thủ kho — storekeeper |
| 2.2 | Tùy chọn | Thủ kho — storekeeper |
| 2.3 | Người tạo mua hàng | Thủ kho — storekeeper; Thu mua — purchaser |
| 3.1 | Thủ kho | Thủ kho — storekeeper |
| 3.2 | Lễ tân | Lễ tân — front_desk |
| 3.3 | Người tạo mua hàng | Thu mua — purchaser |
| 4.1 | Tùy chọn | Kỹ thuật — engineer; Thu mua — purchaser |

## 3. Kết luận

**K6-01 ĐÃ SỬA** — bước 1.5 giữ đủ {receiver, storekeeper, purchaser} (lỗi cũ chỉ còn {storekeeper} không tái hiện), và kịch bản 3 vẫn thay đúng khi chưa tick tay. Kịch bản 2 và 4 đều đúng kỳ vọng (bỏ tích tay rồi chọn mẫu vẫn cộng thêm; chọn "Tùy chọn" không đổi gì) nên không có hành vi nào cần Duy xác nhận thêm.

## 4. Lỗi mới (nếu có)

Không có.

Ghi chú: mã main `bf1a016` không hiển thị trên màn hình nên agent không đối chiếu được trực tiếp — main đã được tau xác nhận bằng git fetch trước khi chạy (origin/main `bf1a016` "Merge fix/q307-create-user-preset-merge: Q307 K6-01 chon mau sau khi tick tay").

## 5. Xác nhận không tạo dữ liệu nào

Không tạo tài khoản mới: không bấm "Tạo tài khoản" ở bất kỳ bước nào, không nhập họ tên/email/mật khẩu thật. Danh sách /admin/users sau kiểm hiển thị "Hiển thị 1–25 trên 25 tài khoản" (tổng số vẫn 25). Không đổi cấu hình/tài khoản/PIN/phân quyền nào. Đã đăng xuất khỏi tài khoản quản trị sau kiểm.
