# Báo cáo Pha 2 cân rượu quầy bar: so sánh, lệch, cân lại, cảnh báo (Q310 / M-08)

- **Main:** 7fdb331 (kiểm bằng git fetch trước ca; bản mới Q312 định dạng số vi-VN: số hiển thị dùng dấu phẩy "1299,6")
- **Site:** https://erp-hotelhoian.vercel.app — chỉ TEST47 (b0000000-0000-4000-8000-000000000002)
- **Thời gian:** 30/11/2026 21:00 (giờ Asia/Ho_Chi_Minh)

## Kết quả

**Pha 2 chưa làm được — cùng ngày với mốc.**

- Ngày nghiệp vụ hôm nay vẫn là **30/11/2026** (tin giao ca gửi lúc 21:00:30 ngày 30/11/2026), trùng ngày với mốc gốc của cả hai quầy (30/11/2026).
- Điều kiện bắt buộc của brief: ngày nghiệp vụ phải SAU 30/11/2026 (01/12 hoặc ngày kế tiếp). Vì chưa thỏa nên **DỪNG, không chạy bất kỳ bước E–I nào, không mở trình duyệt, không tạo/sửa/xóa dữ liệu nào**.
- Mốc gốc hiện tại vẫn nguyên như sau ca sửa 30/11 18:38–18:39:
  - Quầy A "Kho nhà hàng (Demo)": phiên 0f1cbbf0-0f97-48ea-818d-51d7db570517 — red 1.150 ml, white 1.500 ml.
  - Quầy B "Kho bếp (Demo)": phiên 700c4240-03ea-463d-94da-b69801c4a71a — red 1.150 ml, white 1.500 ml.
- Pha 2 sẵn sàng chạy khi sang ngày nghiệp vụ mới **01/12/2026** (hoặc ngày kế tiếp): ghi bán ALA-03 ×20, quầy A khớp, quầy B lệch → cân lại → cảnh báo SPIRIT_VARIANCE, quyền xem cost_controller/internal_audit.

## 1. Bảng E1–E2, F1–F2, G1–G4, H1–H6, I1–I3

| Bước | Kết quả | Bằng chứng |
|---|---|---|
| E1–I3 (toàn bộ) | Không kiểm được — chưa chạy | Ngày nghiệp vụ vẫn là 30/11/2026, trùng ngày mốc; brief yêu cầu dừng. |

## 2. Bảng số liệu

Chưa có phiên cân nào hôm nay (chưa chạy).

## 3. Nguyên văn thông báo

Không có (chưa chạy).

## 4. Lỗi mới

Không có.

## 5. Dữ liệu giả lập đã tạo

Không có — không tạo/sửa/xóa dữ liệu nào trong ca này.
