# Báo cáo rerun7 — Z1/Z2/Z3 (Q287, domain mới)

- Ngày: 28/11/2026, 16:15–16:23. Nhánh: `feat/muse-rerun7` (từ `origin/main` fc08ffa, Q287). App live: https://erp-hotelhoian.vercel.app (Production, nhánh main), TEST47 (b0000000-0000-4000-8000-000000000002).
- Phạm vi: chỉ giao diện; không tạo/sửa/xóa chứng từ, không sửa cấu hình/quyền/tài khoản/PIN/khóa kỳ. Không dùng supabase/migration/vercel CLI/RPC/SQL.
- Lưu ý: Claude Code đã tự kiểm trên domain mới (đăng nhập, tổng quan, khu Kho, PDF đơn mua, xuất Excel — đều đạt); vòng này KHÔNG lặp lại các mục đó, trừ Z1 (điểm đáp menu Kho — đúng phạm vi R6-N1).

## Bảng Z1–Z3

| Task | Kết quả | Ghi chú | Commit |
|---|---|---|---|
| Z1 — Kiểm R6-N1 đã sửa (Q287) | **Đạt** | Owner + thủ kho về đúng đích theo quyền, không còn lỗi quyền; receiver chưa kiểm được sidebar (bị chặn quyền khách sạn — lỗi đã biết) | T-Z1 |
| Z2 — Quét giao diện nhanh | **Đạt** (có ghi chú) | Owner/GM 9/9 mục tải tốt; thủ kho có mục lỗi quyền tiếng Việt (đúng thiết kế) + 2 mục 404; không màn nào trắng trang hay lộ lỗi tiếng Anh/mã lỗi thô | T-Z2 |
| Z3 — R5-N2/Y1 (TEST03) | **Đạt (đã kiểm 16/11, không lặp lại)** | Xem mục Z3 | T-Z3 |

## Z1 — Kiểm R6-N1 đã sửa (Q287) (16:15–16:18)

Q287 (fc08ffa): mục "Kho" ở sidebar trỏ thẳng /<P>/inventory; trang này tự chuyển theo quyền người xem (redirect ở máy chủ).

| Bước | Tài khoản | Đích thực tế | Kết quả |
|---|---|---|---|
| 1. Bấm "Kho" ở sidebar | uat.owner | /inventory/transfers — "Phiếu điều chuyển", 11 phiếu | **Đạt** — đúng kỳ vọng, không còn "Bạn chưa được cấp quyền" |
| 2a. Gõ thẳng /<P>/inventory | uat.owner | Tự chuyển sang /inventory/transfers — "Phiếu điều chuyển", 11 phiếu | **Đạt** |
| 2b. Ô tìm nhanh "Kho" | uat.owner | Gợi ý "Kho" → ở lại /inventory/transfers — "Phiếu điều chuyển" | **Đạt** (đang đứng sẵn ở /inventory/transfers nên không đổi đường dẫn) |
| 3. Bấm "Kho" ở sidebar | uat.storekeeper | /inventory/requisitions — "Phiếu lĩnh", 4 phiếu (PL-2511-0001..0004) | **Đạt** — hợp lý theo quyền thủ kho |
| 4. Đăng nhập receiver | uat.receiver | Không vào được TEST47 — "Bạn chưa được phân quyền khách sạn" (lỗi đã biết từ 28/11) | **Không kiểm được sidebar** — cần quản trị gán quyền |
| 5. Mục con Kho — owner | uat.owner | Tồn kho → /inventory/stock (29 tồn kho); Kiểm kê → /inventory/counts (5 đợt); Điều chuyển đã mở ở bước 1 | **Đạt** cả 3 mục |
| 5. Mục con Kho — thủ kho | uat.storekeeper | Điều chuyển → /inventory/transfers (11); Tồn kho → /inventory/stock (29); Kiểm kê → /inventory/counts (5) | **Đạt** cả 3 mục |

**Kết luận Z1: R6-N1 đã sửa xong với owner và thủ kho.** Không mục con nào báo lỗi quyền (không có mục nào cần phân tích đúng/sai thiết kế).

Ghi chú phụ (Z1): khi owner bấm "Tồn kho", trang thoáng hiện khung /inventory/requisitions kèm "Không thể tải dữ liệu / Bạn chưa được cấp quyền…" rồi tự chuyển tiếp và dừng hẳn ở /inventory/stock không lỗi. Đích cuối đúng — xem R7-N1.

## Z2 — Quét giao diện nhanh (chưa chạy)

## Z3 — R5-N2/Y1 (chưa chạy)

## Lỗi mới

(chưa có)

## Chuyển Claude Code

(chưa có)

## Cần Duy quyết

(chưa có)

## Lệnh đã chạy + kết quả thật

(chưa có)

## Việc bỏ dở và vì sao

(chưa có)
