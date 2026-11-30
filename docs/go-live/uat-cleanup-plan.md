# Dọn dữ liệu UAT trước go-live (Q313)

> Soạn 30/11/2026 theo yêu cầu Duy. **Chỉ lập kế hoạch + công cụ kiểm tra (chỉ đọc)** — chưa thay đổi gì trên production. Nguyên tắc chống gian lận của dự án giữ nguyên: **không xóa sổ cái** (`stock_moves`, `ap_ledger`, `audit_log`), chứng từ đã ghi sổ không sửa/xóa; "dọn" nghĩa là **khóa tài khoản, ngừng dùng danh mục mẫu, tách môi trường thử khỏi khách sạn thật**.

Kiểm tra lại bất cứ lúc nào: `npx supabase db query --remote --yes -f docs/go-live/uat-cleanup-verify.sql` (8 câu, chỉ đọc).

## 1. Hiện trạng đo được ngày 30/11/2026

| Hạng mục | Số liệu | Đánh giá |
|---|---|---|
| Khách sạn | `SONHOIAN` (thật) và `TEST47` (thử), **cùng một tổ chức** | Danh mục (vật tư, NCC, công thức, vai trò) dùng chung cho cả hai |
| SONHOIAN — chứng từ | 56 bút toán kho (28 `adjust_count` + 28 bút toán đảo, đã triệt tiêu từ Q244), 1 đợt kiểm kê tồn đầu kỳ; PO/GRN/hóa đơn/bán hàng/phiên cân rượu = **0** | **Sạch.** Tồn ròng = 0 mọi dòng (câu 5 trả 0 dòng) |
| Tài khoản test/UAT | 17 `uat.*` + 5 `test0x@erp.internal` đang hoạt động, toàn bộ chỉ có vai trò ở TEST47; `test0x` còn thêm vai trò toàn tổ chức đã **hết hạn 11/11** (vô hại) | Không tài khoản test nào vào được SONHOIAN. Phải khóa trước vận hành thật (checklist B6) |
| Tài khoản thật | `dnduy@hueic.edu.vn` (owner, sys_admin), `luongquynhan@gmail.com` (sm_owner, sys_admin), `owner@sonhoianhotel.com` | Xem mục 3 (quyền quá rộng của `owner@sonhoianhotel.com`) |
| Nhà cung cấp | 17 đang hoạt động, **16 mang tên "Mẫu" + `NCC-T047`** (thấy được cả ở SONHOIAN) | Cần ngừng dùng khi nhập NCC thật |
| Vật tư | 672, không mã tạm. 2 mã có vỏ/tỷ trọng thử cân rượu (`NVL0031`, `NVL0399`) | Thay bằng số thật của từng loại chai |
| Công thức | 82, **không cái nào do tài khoản test tạo** (nhập từ Excel) | Giữ; Duy/bếp trưởng rà giá bán và định lượng |
| Ngoại lệ SoD còn hiệu lực | 0 | Đạt |

## 2. Quyết định cần Duy chọn

1. **TEST47 sau go-live:** (A) **giữ làm môi trường đào tạo/thử** (khuyến nghị): không nhân viên thật được gán vai trò ở đó, tài khoản `uat.*` đã khóa; mỗi đợt UAT mới thì mở khóa tạm có hạn. (B) Ngừng dùng hẳn (không còn nơi thử trước khi sửa lỗi).
2. **16 NCC mẫu + `NCC-T047`:** ngừng dùng (`status = inactive`, không xóa vì TEST47 đã có chứng từ) vào **ngày cutover**, sau khi nhập NCC thật — làm sớm hơn thì UAT ở TEST47 không tạo được PO.
3. **`owner@sonhoianhotel.com` đang giữ 19 vai trò** (kế toán, thu mua, thủ kho, nhận hàng, bếp, bartender, buồng phòng, lễ tân, kiểm soát nội bộ, cả `owner`, `gm`, `sys_admin`…): một người có mọi vai trò làm yếu cơ chế tách biệt nhiệm vụ. Khuyến nghị giữ `owner` + `sys_admin`; gán các vai trò vận hành cho nhân viên thật (B7). Khi nào hạ quyền do Duy quyết.
4. **`luongquynhan@gmail.com`** (`sm_owner` + `sys_admin` toàn tổ chức): xác nhận đúng người/đúng quyền.
5. **Phòng thật của SONHOIAN:** hiện là 30 phòng giả lập (Q261); chức năng Trạng thái phòng (Q308) dùng chính danh sách này. Cần danh sách phòng thật từ Duy để thay (qua Danh mục → Phòng, không xóa phòng đã có lịch sử).

## 3. Trình tự thực hiện (gợi ý)

| # | Việc | Ai | Cách làm | Kiểm bằng |
|---|---|---|---|---|
| 1 | Chốt các quyết định mục 2 | Duy | — | — |
| 2 | Nhập NCC/vật tư/phòng thật, số vỏ+tỷ trọng thật cho chai rượu | Duy + Claude | Qua Danh mục (không import vào chứng từ) | Câu 6, 7 |
| 3 | Kiểm đếm tồn đầu kỳ thật theo `opening-stock-runbook.md` | Duy + thủ kho thật | Đợt kiểm kê trên SONHOIAN | Câu 4, 5 sau cutover |
| 4 | Tạo tài khoản nhân viên thật, gán vai trò gọn (7 vai trò `sm_*`) | Duy | `/admin/users/new` (mẫu vai trò **thay thế** từ Q307) | Câu 3 |
| 5 | Hạ quyền `owner@sonhoianhotel.com` (nếu chọn) | Duy | `/admin/users/<id>` → thu hồi vai trò (có lý do, có audit) | Câu 3 |
| 6 | **Khóa 22 tài khoản test/UAT** (17 `uat.*` + 5 `test0x`) | Duy | `/admin/users/<id>` → khóa (có audit); không xóa để giữ dấu vết người tạo chứng từ | Câu 1, 2 → 0 |
| 7 | Ngừng dùng 16 NCC mẫu + `NCC-T047` | Duy | Danh mục NCC → ngừng dùng | Câu 6 → 0 |
| 8 | Chạy `uat-cleanup-verify.sql`, lưu kết quả vào biên bản go-live | Claude | `supabase db query` | Cả 8 câu theo "mong đợi" |

Không có bước nào xóa dữ liệu kế toán/kho. Mọi thay đổi quyền đi qua RPC có `audit_log`.

## 4. Ngoài phạm vi (cố ý)

- Xóa/ẩn chứng từ thử ở TEST47 (sổ cái bất biến; TEST47 vốn là khách sạn riêng, dữ liệu không lẫn vào SONHOIAN).
- Tách tổ chức riêng cho TEST47 (đổi mô hình dữ liệu; nếu sau này cần "danh mục sạch" cho chuỗi thì ghi vào OPEN-QUESTIONS).
- Tự động khóa tài khoản bằng SQL: ưu tiên giao diện quản trị vì ghi audit kèm lý do.
