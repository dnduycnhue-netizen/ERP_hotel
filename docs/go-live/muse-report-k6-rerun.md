# Báo cáo chạy lại K6 — Form tạo tài khoản (R-02 / Q300c)

- **Thời gian:** 30/11/2026 11:05 → 11:08 (giờ Asia/Ho_Chi_Minh)
- **Phạm vi:** chỉ form tạo tài khoản `/admin/users/new`, site Production
  <https://erp-hotelhoian.vercel.app> (main `49623fc` — Q306 menu Kho/Thu mua đi
  thẳng điểm đáp). Tuyệt đối không đụng khách sạn Son Hoi An Boutique Hotel & Spa.
- **Luật:** TUYỆT ĐỐI KHÔNG bấm nút "Tạo tài khoản" (hoặc nút lưu/gửi tương đương).
  KHÔNG nhập họ tên/email/mật khẩu thật. Chỉ thao tác trên ô chọn MẪU VAI TRÒ và
  các ô tích vai trò, rồi rời trang. KHÔNG đổi cấu hình/tài khoản/PIN/phân quyền;
  KHÔNG sửa code; KHÔNG CLI/SQL. Chỉ dùng phiên admin Duy đã đăng nhập, không đăng
  nhập tài khoản uat.* trong ca này.
- **Mục đích:** kiểm bản sửa Q300c — chọn một mẫu vai trò sau mẫu mặc định thì THAY
  vai trò của mẫu trước (không cộng dồn); chỉ cộng dồn khi người dùng đã tick tay.
  Trước đây chọn mẫu "Thủ kho" bị kéo theo "Thu mua — purchaser" của mẫu mặc định,
  làm vô hiệu việc tách vai trò thủ kho.

## 1. Bảng K6.1–K6.7

| Bước | Kết quả | Bằng chứng |
| --- | ---- | ---- |
| K6.1 Mở /admin/users/new — trạng thái ban đầu | **Đạt** | Mẫu đang chọn: "Người tạo mua hàng". Chỉ 1 ô tích: "Thu mua — purchaser". Đúng kỳ vọng mặc định. Ảnh chụp K6.1 (agent chụp trong phiên trình duyệt). |
| K6.2 Chọn mẫu "Thủ kho" (QUAN TRỌNG NHẤT) | **Đạt** | Mẫu đang chọn: "Thủ kho". Chỉ 1 ô tích: "Thủ kho — storekeeper". "Thu mua — purchaser" ĐÃ BỊ BỎ TÍCH; "Thủ kho — sm_storekeeper" không tích. Ảnh chụp K6.2 (agent chụp trong phiên trình duyệt). |
| K6.3 Tick tay "Nhận hàng — receiver", rồi chọn mẫu "Thu mua" | **Đạt** | Sau khi tick tay, mẫu tự chuyển thành "Tùy chọn", ô tích: "Thủ kho — storekeeper", "Nhận hàng ca sáng — receiver". Sau khi chọn mẫu "Người tạo mua hàng" (không có mẫu tên đúng "Thu mua" — xem ghi chú): ô tích 3 ô "Nhận hàng ca sáng — receiver", "Thủ kho — storekeeper", "Thu mua — purchaser". Vai trò tick tay được GIỮ, vai trò mẫu mới được CỘNG THÊM. |
| K6.4 Chọn lại mẫu "Thủ kho" sau khi đã tick tay | **Không đạt** (khác kỳ vọng — xem K6-01 ở §4) | Mẫu đang chọn: "Thủ kho". Chỉ 1 ô tích: "Thủ kho — storekeeper". "Thu mua — purchaser" KHÔNG còn tích; "Nhận hàng ca sáng — receiver" cũng KHÔNG còn tích. Lần chọn mẫu này đã THAY THẾ toàn bộ các ô tích trước đó, không giữ vai trò tick tay — khác hành vi cộng thêm ở K6.3. |
| K6.5 Tải lại trang (F5), lặp lại K6.2 | **Đạt** | Sau F5: mẫu "Người tạo mua hàng", chỉ "Thu mua — purchaser" tích. Chọn ngay mẫu "Thủ kho": chỉ "Thủ kho — storekeeper" tích; "Thu mua — purchaser" không tích. GIỐNG K6.2, lặp lại được. |
| K6.6 Chọn 1 mẫu khác ngay từ trạng thái mặc định | **Đạt** | Không có mẫu "Kế toán" nên chọn mẫu "Lễ tân". Mẫu đang chọn: "Lễ tân". Chỉ 1 ô tích: "Lễ tân — front_desk". "Thu mua — purchaser" KHÔNG còn tích; "Lễ tân — sm_frontdesk" không tích. |
| K6.7 Rời trang không lưu, xác nhận không có tài khoản mới | **Đạt** | Không bấm "Tạo tài khoản" ở bất kỳ bước nào. Danh sách /admin/users hiển thị 25 tài khoản, toàn tài khoản đã có từ trước (đầu: Dương Ngọc Duy — dnduy@hueic.edu.vn — Quản trị viên; cuối: UAT Trưởng bộ phận — uat.outlet_head@test.local — Trưởng bộ phận). Lưu ý: không đếm số lượng trước K6.1 để đối chiếu, nhưng trong quá trình kiểm không nhập tên/email/mật khẩu và không gửi form nên không thể tạo tài khoản mới. |

Ghi chú về tên mẫu: trong danh sách mẫu KHÔNG có mẫu nào tên đúng "Thu mua" hay "Kế toán". Mẫu ứng với vai trò Thu mua là "Người tạo mua hàng" (K6.3 dùng mẫu này); K6.6 dùng mẫu "Lễ tân". Các mẫu trong ô chọn: Người tạo mua hàng; Người duyệt + nhận hàng; Lễ tân; Thủ kho; Buồng phòng; Tùy chọn.

Danh sách ĐẦY ĐỦ 25 ô vai trò trong form (K6.1): Bartender — bartender; Bếp / Nhà hàng — sm_kitchen; Bếp trưởng / Bếp — chef; Buồng phòng — sm_housekeeping; Chủ đầu tư — sm_owner; Chủ đầu tư — owner; Cost Controller — cost_controller; Giám sát buồng — hk_supervisor; Kế toán — sm_accountant; Kế toán khách sạn — accountant; Kế toán trưởng chuỗi — chief_accountant; Kiểm soát nội bộ — internal_audit; Kỹ thuật — engineer; Lễ tân — sm_frontdesk; Lễ tân — front_desk; Nhận hàng ca sáng — receiver; Nhân viên buồng — hk_attendant; Quản lý — sm_manager; Quản trị hệ thống — sys_admin; Thủ kho — storekeeper; Thủ kho — sm_storekeeper; Thu mua — purchaser; Thu mua — sm_purchasing_store; Tổng quản lý — gm; Trưởng bộ phận — outlet_head.

## 2. Bảng "các ô vai trò đang tích" sau từng bước

| Bước | Mẫu đang chọn | Các ô đang tích |
| --- | ---- | ---- |
| K6.1 | Người tạo mua hàng | Thu mua — purchaser |
| K6.2 | Thủ kho | Thủ kho — storekeeper |
| K6.3 (sau tick tay) | Tùy chọn (tự chuyển) | Thủ kho — storekeeper; Nhận hàng ca sáng — receiver |
| K6.3 (sau chọn mẫu "Người tạo mua hàng") | Người tạo mua hàng | Nhận hàng ca sáng — receiver; Thủ kho — storekeeper; Thu mua — purchaser |
| K6.4 | Thủ kho | Thủ kho — storekeeper |
| K6.5 (sau F5, mặc định) | Người tạo mua hàng | Thu mua — purchaser |
| K6.5 (sau chọn "Thủ kho") | Thủ kho | Thủ kho — storekeeper |
| K6.6 (sau F5, chọn "Lễ tân") | Lễ tân | Lễ tân — front_desk |

## 3. Kết luận

**R-02 ĐÃ SỬA** — K6.2 và K6.5 đều đúng kỳ vọng: chọn mẫu "Thủ kho" ngay từ trạng thái mặc định chỉ tích "Thủ kho — storekeeper", "Thu mua — purchaser" bị bỏ tích (lặp lại được sau F5); K6.6 cũng vậy với mẫu "Lễ tân". Tuy nhiên K6.4 cho thấy một hành vi khác kỳ vọng sau khi đã tick tay (xem K6-01 ở §4) — cần Duy/Claude quyết có phải lỗi còn lại của Q300c không.

## 4. Lỗi mới (nếu có)

### Chuyển Claude Code

- **K6-01 (P2, UI): chọn mẫu vai trò sau khi đã tick tay thì THAY THẾ toàn bộ, không giữ vai trò tick tay — khác hành vi ở K6.3 và khác quy tắc Q300c ("chỉ cộng dồn khi người dùng đã tick tay").**
  - Tài khoản: dnduy@hueic.edu.vn (Quản trị viên). URL: https://erp-hotelhoian.vercel.app/admin/users/new. Main 49623fc.
  - Tái hiện: (1) Mở form (mặc định mẫu "Người tạo mua hàng", chỉ "Thu mua — purchaser" tích). (2) Chọn mẫu "Thủ kho" → chỉ "Thủ kho — storekeeper" tích. (3) Tick tay "Nhận hàng ca sáng — receiver" → mẫu tự chuyển "Tùy chọn", tích {storekeeper, receiver}. (4) Chọn mẫu "Người tạo mua hàng" → tích {receiver, storekeeper, purchaser} — cộng thêm, đúng kỳ vọng (K6.3). (5) Chọn lại mẫu "Thủ kho" → chỉ "Thủ kho — storekeeper" tích; "Nhận hàng ca sáng — receiver" (tick tay) và "Thu mua — purchaser" đều bị bỏ tích (K6.4).
  - Thực tế: bước (5) thay thế toàn bộ. Mong đợi (theo quy tắc Q300c trong prompt): vì đang ở chế độ tùy chọn nên chỉ cộng thêm "Thủ kho", giữ vai trò tick tay "Nhận hàng ca sáng — receiver" (và, theo diễn giải chặt, vai trò của mẫu trước "Thu mua" có thể bị thay — nhưng vai trò tick tay phải còn).
  - Ghi chú: hành vi ở bước (4) và (5) mâu thuẫn nhau — cùng là "chọn mẫu sau khi đã tick tay" nhưng một lần cộng thêm, một lần thay thế. Có thể logic phân biệt "đang ở mẫu có tên" với "đang ở Tùy chọn", hoặc trạng thái tick tay bị mất sau lần chọn mẫu ở bước (4). Cần Claude Code đối chiếu code Q300c.

### Cần Duy quyết

- Không có.

## 5. Xác nhận không tạo dữ liệu nào

Không tạo tài khoản mới: không bấm "Tạo tài khoản" ở bất kỳ bước nào, không nhập họ tên/email/mật khẩu thật. Danh sách /admin/users sau kiểm hiển thị 25 tài khoản đã có từ trước (đầu: Dương Ngọc Duy — dnduy@hueic.edu.vn; cuối: UAT Trưởng bộ phận — uat.outlet_head@test.local). Không đổi cấu hình/tài khoản/PIN/phân quyền nào. Đã đăng xuất khỏi tài khoản quản trị sau kiểm.
