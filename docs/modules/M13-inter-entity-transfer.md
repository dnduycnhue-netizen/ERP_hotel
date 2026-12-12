# M13 — Điều chuyển hàng giữa khách sạn (liên pháp nhân) — ĐẶC TẢ ĐỀ XUẤT (Q358)

> Trạng thái: **ĐÃ DỰNG (Q359) theo đúng các giả định mặc định dưới đây** — Duy chưa trả lời 8 câu ở mục 9 nên toàn bộ [GIẢ ĐỊNH] đang có hiệu lực; đổi giả định = sửa nhỏ. **Q360 đã làm thêm:** thanh toán công nợ nội bộ (bên trả ghi nhận, bên thu xác nhận, SoD), cảnh báo `INTERCO_STALE` (quá 3 ngày), xuất Excel công nợ. **Chưa làm:** bù trừ tự động hai chiều, màn nhận trên điện thoại/offline, bút toán lãi/lỗ chuyển nội bộ riêng (**Q374:** đã có báo cáo lãi/lỗ chỉ đọc ở màn công nợ nội bộ). **Q373 đã làm:** markup cấu hình ở `/admin/settings` (khóa `interco_markup_pct`, mặc định 0, chốt vào phiếu lúc gửi duyệt). (Trước đó: chờ Duy duyệt.) Soạn 07/12/2026 theo lựa chọn của Duy ("Điều chuyển hàng giữa khách sạn"). Mỗi khách sạn là một pháp nhân riêng (AGENTS.md §1), nên chuyển hàng giữa hai khách sạn **là giao dịch giữa hai pháp nhân**, không chỉ là chuyển kho. Các mục **[GIẢ ĐỊNH]** là chỗ tôi tự chọn để có thể làm tiếp; sai chỗ nào xin sửa trước khi code. Câu hỏi mở ở mục 9.

## 1. Vì sao hiện chưa làm được
`transfer_save_draft` (T-030) chặn chuyển kho giữa hai khách sạn khác pháp nhân vì `_post_move` tính tồn và giá vốn theo pháp nhân của kho (Q27). Cần định nghĩa: giá chuyển, ai sở hữu hàng đang đi đường, và công nợ giữa hai pháp nhân.

## 2. Luồng đề xuất (3 bước, giống điều chuyển trong khách sạn nhưng có bên nhận độc lập)

| Bước | Ai | Việc | Ghi sổ |
|---|---|---|---|
| 1. Lập + gửi | Khách sạn **đi** (`interco.send`) | Chọn khách sạn nhận và kho nhận, mặt hàng, số lượng (lô nếu hàng theo lô) | Xuất khỏi kho đi sang **kho trung chuyển của khách sạn đi** (`transfer_out`/`transfer_in` như hiện có). Hàng vẫn thuộc pháp nhân đi |
| 2. Duyệt gửi | Người duyệt khác người lập, khi giá trị ≥ ngưỡng **[GIẢ ĐỊNH: 5.000.000 đ, đặt ở cấu hình]** | SoD `SOD_INTERCO_SEND` | Không ghi thêm |
| 3. Nhận **mù** | Khách sạn **nhận** (`interco.receive`) | Đếm số thực nhận, **không thấy số đã gửi** và không thấy giá (quy tắc 9, như nhận hàng NCC) | Khi xác nhận: pháp nhân đi ghi `interco_out` (giá vốn bình quân tại thời điểm gửi), pháp nhân nhận ghi `interco_in` vào kho nhận theo **giá chuyển**; sinh công nợ nội bộ |
| 4. Chênh lệch | Quản lý khách sạn đi (`interco.close`) | Phần thiếu/hỏng: **[GIẢ ĐỊNH] hàng thiếu do pháp nhân đi chịu** — đưa về kho đi (`interco_return`) hoặc ghi hủy hàng có lý do; công nợ chỉ tính theo số thực nhận | Bút toán đảo/đối ứng, không sửa sổ cái |

Trạng thái: `draft → pending_approval → in_transit → received | closed_short | cancelled`. Hủy chỉ khi chưa `in_transit`; sau đó chỉ có "đóng thiếu".

## 3. Giá chuyển [GIẢ ĐỊNH]
- Giá chuyển = **giá vốn bình quân của kho đi tại lúc gửi** (chuyển ngang giá vốn, chênh lệch 0).
- Có tham số chuỗi `interco.markup_pct` (mặc định 0). Nếu > 0 thì giá chuyển = giá vốn × (1 + markup). Chỉ người quản trị chuỗi đổi được; mọi lần đổi vào nhật ký kiểm toán. Pháp nhân đi ghi lãi/lỗ chuyển nội bộ theo chênh lệch.
- Giá chuyển **chốt khi gửi**, không đổi khi nhận.

## 4. Công nợ nội bộ (`interco_ledger`, chỉ INSERT)
Mỗi chứng từ nhận sinh hai dòng đối ứng: phải thu của pháp nhân đi, phải trả của pháp nhân nhận (cùng `doc_id`, số tiền dương/âm, hạn thanh toán **[GIẢ ĐỊNH: 30 ngày]**). Thanh toán: ghi `interco_settlement` (số tiền, ngày, tham chiếu chứng từ chuyển khoản ở ngân hàng/MISA), cần hai bên cùng xác nhận (SoD). Hệ thống **không** chuyển tiền; báo cáo "Công nợ nội bộ theo cặp pháp nhân" cho kế toán trưởng chuỗi. Chưa có bù trừ tự động hai chiều.

## 5. Dữ liệu và RLS
- `interco_transfers` (+ `_lines`): `from_property_id`, `to_property_id`, `from_legal_entity_id`, `to_legal_entity_id`, `status`, `transfer_price` theo dòng, `markup_pct` đã chốt, người lập/duyệt/gửi/nhận, `received_qty` (chỉ bên nhận ghi), `doc_no` (`ICT`, theo pháp nhân đi).
- Mở rộng `stock_moves.move_type`: `interco_out`, `interco_in`, `interco_return` (thay đổi **lõi sổ cái** — cần review kỹ, thêm pgTAP bảo toàn số lượng và giá trị hai pháp nhân).
- Lô/hạn dùng: tạo lô tương ứng ở khách sạn nhận (cùng `lot_no` và `expiry_date`).
- RLS: người của **cả hai** khách sạn xem được chứng từ; **số lượng gửi và giá chuyển ẩn với bên nhận cho đến khi xác nhận nhận xong**; bên đi không thấy số bên nhận đếm cho đến khi bên nhận nộp. Không cho UPDATE/DELETE trực tiếp.
- Mặt hàng và nhà cung cấp là danh mục chung cấp chuỗi (`org_id`), nên hai khách sạn **phải cùng một tổ chức** (không chuyển ra ngoài chuỗi).

## 6. Quyền (mã mới) [GIẢ ĐỊNH về vai trò mẫu]
`interco.send` (storekeeper, outlet_head, purchaser), `interco.approve` (gm, sm_manager, cost_controller), `interco.receive` (receiver, storekeeper), `interco.close` (gm, sm_manager), `interco.view` (owner, chief_accountant, cost_controller, internal_audit), `interco.settle` (chief_accountant). Kiểm bằng `has_perm` ở khách sạn tương ứng (bên đi/bên nhận), không so tên vai trò.

## 7. RPC (dự kiến)
`interco_save_draft`, `interco_submit`, `interco_approve`, `interco_reject`, `interco_send`, `interco_receive` (nhận mù), `interco_close_short`, `interco_cancel`, `interco_list`, `interco_get`, `interco_ledger_report`, `interco_settle`, `interco_settle_confirm`. Lỗi mới: `ERR_INTERCO_SAME_ENTITY`, `ERR_INTERCO_OTHER_ORG`, `ERR_SOD_INTERCO_SEND`, `ERR_INTERCO_OVER_RECEIVED`.

## 8. Màn hình và cảnh báo
Khu Kho → "Điều chuyển liên khách sạn": danh sách (đi/đến), form lập, chi tiết, màn nhận mù (di động, dùng được offline như nhận hàng), báo cáo "Công nợ nội bộ" và "Hàng đang đi đường" (quá 3 ngày → cảnh báo `INTERCO_STALE` vàng). Xuất Excel công nợ nội bộ cho kế toán (dùng cơ chế xuất quản trị Q352).

## 9. Câu hỏi cần Duy quyết (trước khi code)
(Mặc định đang áp dụng; Duy chỉnh khi trả lời.)
1. **Hóa đơn/VAT:** chuyển hàng giữa hai pháp nhân độc lập thường phải có hóa đơn GTGT hoặc chứng từ điều chuyển theo quy định. Hệ thống chỉ ghi nhận và xuất Excel (hóa đơn đầu ra do PMS/POS/MISA lo, PRD §4). Đồng ý không phát hành hóa đơn trong hệ thống?
2. **Giá chuyển:** giá vốn bình quân (markup 0) hay có phụ trội mặc định?
3. **Người chịu hao hụt trên đường:** pháp nhân đi (giả định) hay pháp nhân nhận?
4. **Ngưỡng duyệt** gửi hàng (giả định 5.000.000 đ) và **hạn thanh toán** (giả định 30 ngày).
5. **Có cần thanh toán/bù trừ nội bộ trong hệ thống** hay chỉ báo cáo công nợ để kế toán xử lý ngoài (giả định: chỉ báo cáo + ghi nhận đã thanh toán)?
6. **Phạm vi hàng:** chỉ nguyên liệu kho, hay cả đồ vải, minibar, vật tư buồng phòng?
7. **Hai khách sạn cùng tổ chức** (giả định) — có khách sạn nào thuộc tổ chức khác không?
8. **Ai thấy giá chuyển:** giả định bên nhận mù cho đến khi nhận xong; kế toán trưởng chuỗi thấy cả hai phía.

## 10. Kế hoạch làm (sau khi duyệt)
A) Migration: loại move, bảng, quyền, RPC, `interco_ledger` + pgTAP (bảo toàn tồn hai pháp nhân, SoD, mù, chênh lệch, đảo). B) Giao diện danh sách/lập/nhận mù + báo cáo công nợ + cảnh báo. C) Diễn tập rollback trên prod như các tính năng trước. Ước lượng: lớn hơn mọi chức năng P3 đã làm vì chạm lõi sổ cái.
