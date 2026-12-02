# M07e — Đồ vải: mức par và kiểm đếm tồn thực tế (P2, Q331)

> Trạng thái: **đặc tả do Claude Code soạn 02/12/2026** theo yêu cầu "làm chức năng tiếp theo" của Duy. Mở rộng M07c (Q322 mục (a): "tồn đồ vải theo par level"). **Không ghi sổ kho.** Mã việc: **Q331**.

## 1. Mục đích

Đồ vải (khăn, ga, áo gối…) mất dần qua giặt, thất lạc, hỏng. M07c chỉ thấy phần thiếu/hỏng NHÂN VIÊN KHAI khi nhận lại từ nhà giặt. Chức năng này thêm: **mức par** (số đồ vải cần có), **kiểm đếm tồn thực tế** toàn khách sạn do người đếm MÙ, và **báo cáo** thiếu so với par + phần hao hụt chưa được khai báo.

## 2. Quy tắc

1. **Par** theo khách sạn × mặt hàng đồ vải (mặt hàng đang hoạt động thuộc nhóm `kind = linen`), số ≥ 0; để trống/null = xóa par.
2. **Đếm tồn:** người có `linen.count` nhập số lượng thực tế từng mặt hàng; **mù**: form chỉ có tên, đơn vị, ô nhập (để trống) — không thấy par, không thấy số đếm lần trước, không đọc được bảng báo cáo (RLS + RPC). Có thể đếm một phần mặt hàng; mặt hàng không đếm giữ số lần đếm gần nhất khi báo cáo.
3. **Mỗi khách sạn tối đa một lần đếm hiệu lực mỗi ngày nghiệp vụ** (Asia/Ho_Chi_Minh); lần hai cùng ngày → `ERR_LINEN_COUNT_EXISTS`. Đếm nhầm: người có `linen.manage` **hủy** (lý do ≥ 5 ký tự) rồi đếm lại; lần đếm hủy bị bỏ qua khi báo cáo.
4. **Báo cáo** theo từng mặt hàng: par, đếm gần nhất (số + ngày), **thiếu so với par** = max(par − đếm, 0), đếm lần trước, **thay đổi** = đếm − đếm trước, **thiếu khai báo** và **hỏng khai báo** = tổng từ phiếu giặt đã nhận có ngày nghiệp vụ trong (ngày đếm trước, ngày đếm gần nhất], **chưa giải thích** = (đếm trước − đếm này) − (thiếu + hỏng). Dương = hao hụt chưa khai báo; âm = có thêm (mua mới, tìm thấy) hoặc đếm sai — **mua mới chưa được ghi nhận trong hệ thống** nên cần người đọc đánh giá.
5. **Tình trạng:** `below_par` (đếm < par), `ok`, `no_par`, `no_count`.
6. Chỉ báo cáo, không tự cảnh báo, không đổi tồn kho.

## 3. Quyền (mã mới)

| Mã | Làm được | Gán cho |
|---|---|---|
| `linen.count` | Đếm tồn đồ vải (mù) | `hk_attendant`, `hk_supervisor`, `sm_housekeeping` |
| `linen.par.manage` | Đặt par + xem báo cáo | `gm`, `sm_manager`, `hk_supervisor`, `sm_housekeeping` |

Xem báo cáo: ai có `linen.manage`, `linen.view`, `linen.send` hoặc `linen.par.manage`. Hủy lần đếm: `linen.manage`. Lưu ý: `hk_supervisor`/`sm_housekeeping` vừa đếm vừa xem báo cáo nên không còn mù — nhân viên buồng thuần (`hk_attendant` không có vai trò gộp) mới là người đếm mù thật (xem Q331).

## 4. RPC

| RPC | Tham số | Trả về / quyền |
|---|---|---|
| `linen_par_list` | `p_property` | xem báo cáo: `{ ok, editable, items[{item_id, code, name, uom, par_qty}] }` |
| `linen_par_save` | `p_property, p_lines [{item_id, par_qty\|null}]` | `linen.par.manage`: `{ ok, saved, deleted }` |
| `linen_count_form` | `p_property` | `linen.count`: `{ ok, done_today, items[{item_id, code, name, uom}] }` (mù) |
| `linen_count_submit` | `p_property, p_lines [{item_id, qty}], p_note` | `linen.count`: `{ ok, id, lines }` |
| `linen_count_void` | `p_count, p_reason` | `linen.manage`: `{ ok, id }` |
| `linen_stock_report` | `p_property` | xem báo cáo: `{ ok, last_count_date, last_count_id, last_count_by, can_void, items[] }` |

Mã lỗi: `ERR_FORBIDDEN:<quyền>` (42501), `ERR_INVALID_VALUE`, `ERR_INVALID_STATUS`, `ERR_ITEM_NOT_FOUND`, `ERR_LINEN_COUNT_EXISTS`.

## 5. Giao diện

`/<KS>/housekeeping/linen/stock` (báo cáo tồn + par, đặt par, hủy lần đếm gần nhất; 404 với người chỉ có quyền đếm) và `/<KS>/housekeeping/linen/count` (đếm mù; 404 nếu không có `linen.count`). Hai link ở trang Đồ vải giặt; người chỉ có quyền đếm vào mục Đồ vải được chuyển thẳng tới trang đếm.

## 6. Chưa làm

Xem Q331: đếm theo vị trí (kho/tầng/xe đẩy), ghi nhận mua mới và thanh lý, cảnh báo dưới par/hao hụt chưa giải thích, đếm trên điện thoại có route riêng và offline, par theo số phòng (vd 3 bộ/phòng), giá trị đồ vải.
