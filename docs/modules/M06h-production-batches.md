# M06h — Sản xuất lô bán thành phẩm và định mức lô (Q341)

Bếp nấu một lô bán thành phẩm (nước dùng, sốt, nhân...): nhiều nguyên liệu vào, một thành phẩm ra. Cùng mô hình kiểm soát với pha lóc (M06g) nhưng ngược chiều (nhiều → một).

## Luồng
1. **Định mức lô** (`production.standard.manage`): với mỗi thành phẩm, số lượng từng nguyên liệu cho **1 đơn vị thành phẩm** + dung sai (mặc định 5%).
2. **Lập phiếu** (`production.record`, chef): khai nguyên liệu đã dùng và số lượng thành phẩm thu được. Chưa ghi sổ kho.
3. **Duyệt** (`production.approve`, SoD `SOD_PRODUCTION`: người duyệt ≠ người lập): ghi sổ `production_out` từng nguyên liệu (giá bình quân) rồi `production_in` thành phẩm. Giá vốn thành phẩm = tổng giá trị nguyên liệu ÷ số lượng thu được. Ngày ghi sổ = ngày duyệt. Tồn không đủ → lỗi tồn âm, không ghi gì.
4. **Cảnh báo** `PRODUCTION_OVERUSE` khi giá trị nguyên liệu thực dùng > giá trị theo định mức × (1 + dung sai). Giá trị định mức = Σ định mức × số lượng thu được × giá bình quân HIỆN HÀNH của nguyên liệu.
5. **Từ chối** (chưa ghi sổ) và **Đảo** (đã ghi sổ; đảo thành phẩm trước, rồi nguyên liệu) đều cần lý do.

## "Mù"
Người lập chỉ có `production.record`: không đọc được `production_standards`, không thấy định mức/kỳ vọng/chênh lệch/giá trị/giá vốn (RLS + RPC), chỉ thấy phiếu của mình.

## Dữ liệu
`production_standards`, `production_docs` (status `submitted|posted|rejected|reversed`, `input_value`, `output_unit_cost` ghi khi duyệt), `production_lines`. RLS chỉ SELECT; ghi qua RPC. Số phiếu `PRD-<pháp nhân>-<yymm>-<nnnn>`.

## Quyền mẫu
chef/outlet_head: record; outlet_head, cost_controller, gm, sm_manager: approve; cost_controller, chief_accountant, gm, sm_manager: standard.manage; gm, owner, cost_controller, internal_audit, sm_manager, sm_owner, chief_accountant, outlet_head: view.

## Giao diện
`/{property}/restaurant/production` (lập + danh sách + báo cáo giá thành), `/production/[id]`, `/production/standards`.

## Giới hạn
Không tự trừ nguyên liệu theo công thức (recipe) — nhập tay; chưa có lô/hạn dùng cho thành phẩm (FEFO); chưa có bản điện thoại; định mức không phân biệt phiên bản theo thời gian (dùng giá và định mức hiện hành khi duyệt và khi xem báo cáo).
