# M06g — Pha lóc / sơ chế và chuẩn yield (Q339)

Chặn khai khống hao hụt ở khâu sơ chế (PRD: "Biên bản pha lóc bảo toàn khối lượng, chuẩn yield").

## Luồng
1. **Chuẩn yield** (`breakdown.standard.manage`): với mỗi nguyên liệu thô, đặt danh sách thành phẩm + % thu được và dung sai (mặc định 3%). Tổng ≤ 100%, thành phẩm cùng đơn vị tính với thô.
2. **Lập biên bản** (`breakdown.record`, chef): khai khối lượng thô và thành phẩm cân được. Tổng thành phẩm **không được vượt** khối lượng thô; hao hụt = thô − Σ thành phẩm. Chưa ghi sổ kho.
3. **Duyệt** (`breakdown.approve`, SoD `SOD_YIELD`: người duyệt ≠ người lập): ghi sổ `production_out` (thô, giá bình quân) và `production_in` (thành phẩm). Giá vốn thô phân bổ theo khối lượng thành phẩm: đơn giá thành phẩm = giá trị thô ÷ Σ thành phẩm (phần hao hụt nằm trong giá thành phẩm). Ngày ghi sổ = ngày duyệt.
4. **Cảnh báo** `BREAKDOWN_YIELD_LOW` khi yield thực tế < tổng chuẩn − dung sai.
5. **Từ chối** (chưa ghi sổ) và **Đảo** (đã ghi sổ, bút toán đảo thành phẩm trước rồi thô) đều cần lý do.

## "Mù"
Người lập chỉ có quyền `breakdown.record`: không đọc được `breakdown_standards`, không thấy chuẩn/kỳ vọng/chênh lệch (RLS + RPC), chỉ thấy biên bản của mình.

## Dữ liệu
`breakdown_standards`, `breakdown_docs` (status `submitted|posted|rejected|reversed`), `breakdown_lines`. RLS chỉ SELECT; ghi qua RPC. Số biên bản `BKD-<pháp nhân>-<yymm>-<nnnn>`.

## Quyền mẫu
chef/outlet_head: record; outlet_head, cost_controller, gm, sm_manager: approve; cost_controller, chief_accountant, gm, sm_manager: standard.manage; gm, owner, cost_controller, internal_audit, sm_manager, sm_owner, chief_accountant, outlet_head: view.

## Giao diện
`/{property}/restaurant/breakdown` (lập + danh sách + báo cáo yield), `/breakdown/[id]` (chi tiết + duyệt/từ chối/đảo), `/breakdown/standards` (chuẩn yield).

## Giới hạn
Chỉ khối lượng cùng đơn vị tính (không quy đổi g/kg); chưa gắn công thức (recipe) hay lô/hạn dùng cho thành phẩm; chưa có bản điện thoại.
