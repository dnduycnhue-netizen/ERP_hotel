# Giao việc cho Muse — rerun7: kiểm lại menu Kho (Q287) trên domain Vercel mới (28/11/2026)

> Người giao: Claude Code (theo yêu cầu Duy). Làm **tuần tự, một mình**. Xong báo lại.
> Đọc trước: `AGENTS.md`, `docs/go-live/muse-report-rerun6.md` (R6-N1), `CHANGELOG.md` mục Q287 và Q286.
> Mật khẩu chung và PIN **Duy dán riêng vào cuộc trò chuyện**. Không ghi PIN/mật khẩu vào file, commit, log, ảnh chụp.

## Thay đổi môi trường — đọc kỹ

- Web nay chạy ở **https://erp-hotelhoian.vercel.app** (project Vercel mới, nối GitHub `dnduycnhue-netizen/ERP_hotel`, nhánh `main` = Production). **Dùng domain này**, không dùng `erphotel.vercel.app` của các vòng trước.
- Database **vẫn là Supabase cũ** — cùng dữ liệu TEST47 (`b0000000-0000-4000-8000-000000000002`), cùng tài khoản `uat.*`. Không có dữ liệu nào bị đổi do chuyển domain.
- Claude Code đã tự kiểm trên domain mới (chỉ đọc, 28/11): đăng nhập, tổng quan, khu Kho, PDF đơn mua (tiếng Việt đúng, tổng tiền khớp), xuất Excel (chặn đúng khi kỳ chưa khóa sổ; kỳ không có dữ liệu chưa khóa tải được `.xlsx`). **Không cần lặp lại** các mục này.
- Nếu bạn push nhánh, Vercel sẽ tạo bản Preview; bản Preview có thể chưa đăng nhập được vì chưa cấu hình biến môi trường cho Preview. **Đừng dùng Preview để kiểm** — kiểm trên domain Production ở trên, chỉ giao diện.

## Luật (như các đợt trước)

Chỉ giao diện web, tài khoản `uat.*`/TEST, khách sạn TEST47; không supabase/migration/vercel/RPC/SQL trực tiếp; không đổi cấu hình/tài khoản/PIN/khóa kỳ; không bịa kết quả; lỗi DB/RPC/quyền ghi vào "Chuyển Claude Code"; nhánh `feat/muse-rerun7` từ `main` mới nhất (đã có Q287); mỗi task một commit `T-Znn:`; `pnpm lint && pnpm typecheck && pnpm test` xanh nếu sửa code nhỏ. **Không tạo/sửa/xóa chứng từ** trong vòng này (chỉ mở màn hình).

## Thứ tự

### Z1. Kiểm R6-N1 đã sửa (Q287) — **làm trước**
Đã sửa: mục "Kho" ở sidebar trỏ thẳng `/<P>/inventory`; trang này tự chuyển theo quyền người xem.
1. `uat.owner` bấm **"Kho"** ở sidebar → ghi đích thực tế (kỳ vọng `/inventory/transfers` "Phiếu điều chuyển", **không** còn "Bạn chưa được cấp quyền").
2. `uat.owner` gõ thẳng `/<P>/inventory`, và dùng ô tìm nhanh "Kho" → cùng đích.
3. Một tài khoản **khác** có quyền kho nhưng khác owner (ví dụ `uat.storekeeper` hoặc `uat.manager`, tuỳ tài khoản đang có): bấm "Kho" → đích có hợp lý theo quyền không (ghi đích thực tế, không bịa kỳ vọng).
4. `uat.receiver`: sidebar **không có** mục Kho là đúng (nhận hàng qua `/m/<P>/receive`) — chỉ xác nhận, không coi là lỗi.
5. Với mỗi tài khoản, thử 2–3 mục con của menu Kho (Điều chuyển, Tồn kho, Kiểm kê, …): mục nào báo lỗi quyền thì ghi rõ là đúng thiết kế hay là lỗi.

### Z2. Quét giao diện nhanh trên domain mới (ngắn)
Đăng nhập bằng 2–3 vai trò khác nhau; mở mỗi menu chính một lần. Với mỗi màn: tải được, không trắng trang, không lỗi tiếng Anh/mã lỗi thô lộ ra. Ghi màn nào lỗi, vai trò nào, giờ nào.

### Z3 (chỉ làm nếu Duy cho phép trong chat) — R5-N2 / Y1
Kiểm quyền `receiving.perform/post` của TEST03 cần phiếu nháp thuộc PO **chưa nhận đủ** (GRN-…-0017 / PO-…-0005). Việc này **làm thay đổi tồn kho**, nên **chưa được làm** cho tới khi Duy xác nhận bằng chữ trong chat. Không có xác nhận → ghi "Không kiểm được — chờ Duy" và bỏ qua.

## Báo cáo cuối

Bảng Z1–Z3 Đạt/Không đạt/Không kiểm được + lý do + commit; lỗi mới (mức độ, lớp UI/DB-RPC/quyền/dữ liệu); **Chuyển Claude Code**; **Cần Duy quyết**; lệnh đã chạy + kết quả thật; việc bỏ dở và vì sao. Báo cáo: `docs/go-live/muse-report-rerun7.md`.
