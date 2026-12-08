# Giao việc cho Muse — kiểm live các chức năng mới: Wave-2 + Q342–Q351 (06/12/2026)

> Người giao: Claude Code (theo yêu cầu Duy). Làm **một mình, tuần tự**, chỉ **kiểm bằng trình duyệt**. Không sửa code, không tạo nhánh, không commit (trừ file báo cáo, để nguyên chưa commit).
> Main đã deploy: `7d7f1be` (https://erp-hotelhoian.vercel.app). Đọc trước: `AGENTS.md`, `docs/modules/M12-chain-compare.md`, `docs/modules/M06g-breakdown-yield.md`, `docs/modules/M06h-production-batches.md`; các mục Q342–Q351 trong `CHANGELOG.md` và `docs/OPEN-QUESTIONS.md`.
> **Chưa trang nào trong danh sách này được thao tác thật trên giao diện** (mới qua test cơ sở dữ liệu, lint, typecheck, build).
> Mật khẩu chung Duy dán riêng trong chat; không ghi vào file/log/báo cáo. Đăng nhập gõ tay cả hai ô.

## Luật
1. Chỉ giao diện web, tài khoản `uat.*`, khách sạn **TEST47**. Không SQL/CLI/RPC trực tiếp. Không đổi cấu hình, vai trò, quyền, khóa kỳ.
2. Dữ liệu tạo thêm gắn ghi chú **"[GIẢ LẬP-Muse]"**. Không xóa dữ liệu có sẵn. Không bật quy tắc AVT_DAILY.
3. Mỗi bước: **Đạt / Không đạt / Không kiểm được** + thông báo/số liệu nguyên văn. Không bịa. Kẹt > 20 phút → bỏ qua, ghi lý do.
4. Không kiểm được 390px / in ấn trên cloud browser: ghi "Không kiểm được", đừng cố.
5. Báo cáo: `docs/go-live/muse-report-wave2-verify.md` (bảng W–bước, lỗi mới có mức độ + bước tái hiện, dữ liệu test tạo ra, việc bỏ dở).
6. Quyền kỳ vọng dưới đây lấy theo vai trò mẫu; tài khoản `uat.*` có thể giữ thêm vai trò gộp. Nếu một tài khoản thấy được trang mà prompt nói không được: **ghi lại tài khoản và những gì thấy**, đừng tự kết luận là lỗi (Claude Code sẽ đối chiếu bảng quyền). Tài khoản không tồn tại/không đăng nhập được → "Không kiểm được".

## Thứ tự làm (nếu không đủ thời gian, làm từ trên xuống)
1. **Chặn dùng được hay không:** mở mỗi trang mới một lần bằng `uat.gm` — trang nào lỗi/trắng/500 ghi ngay vào đầu báo cáo (đợt này từng có lỗi build do sinh lại types).
2. **Tiền và kiểm soát:** W4, W3, W5, W8.5 (đồng phục), W8.2 (phân bổ).
3. **Báo cáo:** W1, W2, W8.1, W8.6 (nhu cầu vật tư).
4. **Còn lại:** W6, W7, W8.3, W8.4, W9.

## Chuẩn bị dữ liệu (chỉ qua giao diện, gắn "[GIẢ LẬP-Muse]")
- **PMS hằng ngày:** vài ngày có số phòng bán (cần cho CPOR, kg/đêm phòng, công suất ở so sánh chéo). Chỉ nhập ngày đang còn trống, không sửa ngày đã có.
- **Nhu cầu vật tư:** tạo 1 tiệc **đã xác nhận** trong 3 ngày tới với 1 món có công thức đang hiệu lực, và 1 tiệc để trạng thái mới (để thấy cảnh báo "chưa xác nhận").
- **Bộ phận USALI** nằm ở trung tâm chi phí trong Danh mục: nếu chưa gán, **không tự gán** (đó là cấu hình) — ghi "Không kiểm được" cho phần cần nó.
- **Tồn kho cho W3/W4:** TEST47 còn sốt kho tộ CB001 ~20 kg, cải ngọt ~5,85, ba chỉ ~13,94 (xem trang Tồn kho trước khi lập phiếu). Phiếu PRD-0005 đang "Chờ duyệt" là cố ý, đừng đụng.

## W1. Biến động giá nhập (Q335) — `/procurement/price-variance`
1. Tài khoản có `stock.view_value` (thử `uat.gm`, `uat.cost_controller`, `uat.owner`): tab "Biến động giá" có trong khu Thu mua; trang có bảng 12 cột, dòng kỳ trước, lối tắt 30/90 ngày.
2. `uat.storekeeper`, `uat.receiver`: **không** thấy tab; gõ thẳng URL → 404 chung, không lộ tên quyền.
3. Ngày: `?from=2026-13-45` hoặc Từ > Đến hoặc > 365 ngày → về mặc định 30 ngày, không lỗi 500.
4. Số liệu: chọn 2–3 mặt hàng, đối chiếu giá nhập với thẻ kho/phiếu nhận; % có dấu +/−, tiền dấu chấm + "đ".
5. 4 trạng thái: khoảng rỗng ("Chưa có dữ liệu"), đang tải, có dữ liệu.

## W2. Menu Engineering (Q336) + Flash cost F&B (Q337)
Quyền `report.view.rpt_fnb_revenue`: thấy 2 tab "Menu Engineering", "Flash cost" ở khu Nhà hàng (thử `uat.gm`, `uat.owner`, `uat.cost_controller`; `uat.storekeeper`/`uat.receiver` → không thấy, URL trực tiếp 404).
- **Menu Engineering** `/restaurant/menu-engineering`: mặc định 30 ngày, 4 thẻ tóm tắt, badge 5 loại (Ngôi sao/Bò cày/Câu đố/Chó/Chưa tính được), lọc `?class=`; `?class=abc` giữ toàn bộ; ngày sai → mặc định. Kiểm 2–3 món: số phần bán, giá bán, giá vốn/phần có hợp lý, phân loại đúng quy tắc (xem tooltip/ghi chú trang).
- **Flash cost** `/restaurant/flash-cost`: mặc định hôm qua; khối "Ngày" và "Lũy kế tháng" mỗi khối 7 thẻ; bảng theo nguồn (chỉ nguồn có dữ liệu) và theo nhóm món ("Chưa phân nhóm" khi nhóm rỗng; buffet không vào nhóm). **Đối chiếu "chênh lệch AvT" với trang AvT hằng ngày cùng ngày** (phải khớp). Ngày sai → hôm qua.
- Hai trang: số tiền/phần trăm không có chữ Anh/mã thô; không lỗi console.

## W3. Sản xuất lô + Pha lóc — 9 bản sửa (W2-C)
Theo `docs/go-live/muse-handoff-production.md` cho phần chưa kiểm; riêng 9 mục sửa:
1. PRD-01/A2: `uat.chef` gõ `/restaurant/production/standards` và `/restaurant/breakdown/standards` → 404 chung (không lộ `production.view`/`breakdown.view`).
2. PRD-02: lỗi theo trường ngay khi gõ (0, âm, sai định dạng, trùng dòng); nút Gửi chỉ bật khi hết lỗi; dung sai −5 và 150 → "Dung sai phải là số từ 0 đến 100…"; chuẩn yield tổng > 100 → báo **"Tổng tỷ lệ yield chuẩn không được vượt 100%."** (BKD-01, trước là lỗi chung).
3. PRD-03: trang phiếu sản xuất (người có quyền xem chuẩn) có dòng "Dung sai: x%".
4. PRD-05: phiếu Chờ duyệt có dòng dùng vượt kỳ vọng → dòng đỏ trước khi duyệt. Ghi nhận cả dương tính giả (dòng lệch trái chiều).
5. PRD-06: sau lưu định mức/chuẩn yield, toast "Đã lưu…" còn thấy sau refresh; danh sách cập nhật ngay.
6. PRD-07: nút Xóa định mức hỏi xác nhận **ngay trên trang** (không hộp thoại trình duyệt).
7. PRD-08: Từ > Đến → "Từ ngày không được sau Đến ngày…", không gọi API.
8. BKD-02: duyệt/từ chối/đảo xong, nút biến mất và trạng thái đổi ngay không cần tải lại.
9. Trang chi tiết hai loại phiếu có dòng "Người lập: <tên>".

## W4. Cảnh báo pha lóc / sản xuất lô (Q343) — quan trọng
1. `uat.outlet_head` (hoặc người duyệt) duyệt phiếu pha lóc yield thấp hơn chuẩn − dung sai → mở chuông/`/alerts`: có `BREAKDOWN_YIELD_LOW`? Ghi **giờ duyệt và giờ cảnh báo xuất hiện** (trước đây trễ ~20 phút; tải lại `/alerts` mỗi 2 phút tối đa 30 phút, ghi lại thời điểm đầu tiên thấy).
2. Tương tự phiếu sản xuất lô vượt định mức quá dung sai → `PRODUCTION_OVERUSE`.
3. Người lập (`uat.chef`) có thấy các cảnh báo này không? (Mong đợi: **không**.) `uat.gm`, `uat.owner`, `uat.cost_controller`: có.
4. Cảnh báo cũ của ca trước (13:59 và 16:34 ngày 03/12) nay có hiện cho gm không?

## W5. So sánh chéo khách sạn (Q342) — `/{property}/chain-compare`
1. Tài khoản có `chain.compare.view` (`uat.gm`, `uat.owner`, `uat.cost_controller`, `uat.internal_audit`): menu "So sánh khách sạn" trong nhóm Báo cáo; bảng 12 cột, dòng "Toàn bộ (N khách sạn)".
2. Ghi **bao nhiêu khách sạn** mỗi tài khoản thấy (gm chỉ ở TEST47 → 1 dòng là đúng; owner có thể thấy nhiều).
3. `uat.storekeeper`/`uat.receiver`/`uat.chef`: không thấy menu; URL trực tiếp → thông báo không đủ quyền tiếng Việt hoặc 404, không mã thô.
4. Bộ lọc: mặc định đầu tháng → hôm qua; Từ > Đến, khoảng > 366 ngày → thông báo tiếng Việt, không 500.
5. Số liệu TEST47: công suất = Σ phòng bán ÷ Σ phòng khả dụng (đối chiếu trang PMS hằng ngày); doanh thu F&B và % giá vốn khớp Flash cost cùng khoảng; cảnh báo đỏ chưa xử lý khớp số trên `/alerts` (cùng khách sạn).
6. Ghi chú cuối bảng có đủ (khoảng ngày, tô đỏ, giá vốn, doanh thu chỉ tính món biết giá vốn).

## W6. Ghi chú đếm tồn đồ vải (Q344) — `/housekeeping/linen/stock`
Người có quyền đếm (`uat.hk_supervisor` hoặc `uat.hk_attendant`) nộp một lần đếm có ghi chú "[GIẢ LẬP-Muse] ghi chu dem" (nếu hôm nay đã đếm thì dùng phản hồi "đã đếm" và ghi "Không kiểm được"). Người xem tồn (gm/`uat.hk_supervisor`): dòng "Ghi chú lần đếm: …" hiện cùng dòng ngày/người đếm; lần đếm không ghi chú → không hiện dòng ghi chú. Người đếm "mù" vẫn không xem được báo cáo tồn.

## W7. Các bản sửa nhỏ (W2-D/E)
- **NEW-01**: đếm Key Items lệch vượt ngưỡng → thông báo hiện **đúng 1 lần** (toast/banner), đổi kho xóa thông báo.
- **COMP-01**: Tặng món — mỗi thao tác (tạo, duyệt, từ chối, hủy) làm danh sách cập nhật ngay, cả desktop và mobile.
- **RS-01 (SoD)**: 2 phòng Sạch — một phòng do chính người xem đặt Sạch (nút "Đã kiểm" **phải biến mất**), một phòng do người khác đặt (nút còn). Ghi nhận: attendant vẫn thấy "Báo hỏng" trên phòng Sạch (chưa sửa, chờ Duy quyết).
- **Guard mobile**: tài khoản không có `keycount.perform` gõ `/m/<KS>/restaurant/key-count` → 404, không lộ tên quyền.
- **BEO-02/03**: `/restaurant/banquets/abc` và `/abc/beo` → 404 chung; cột ngày danh sách tiệc dạng `10/12/2026 18:00–21:00`.
- **AvT**: `/restaurant/avt?date=2026-13-45` → chuyển về `?date=<hôm qua>`; không tham số → hôm qua, không chuyển hướng.

## W8. Các chức năng mới sau Wave-2 (Q346–Q351) — kiểm mỗi trang
Với mỗi trang: tài khoản có quyền thấy menu và dùng được; tài khoản không có quyền gõ URL → 404 chung (không lộ tên quyền); 4 trạng thái (đang tải/rỗng/lỗi/có dữ liệu); lỗi nhập hiện tiếng Việt, không mã `ERR_*` thô; số liệu khớp phép tính tay.
1. **Chi phí theo bộ phận USALI** `/reports/usali` (Q346; `uat.gm`, `uat.cost_controller`, `uat.chief_accountant`): bảng bộ phận, tỷ trọng, tháng trước, CPOR; trung tâm chi phí chưa gán bộ phận nằm ở dòng "Chưa gán bộ phận"; đổi tháng; tháng chưa có dữ liệu → rỗng.
2. **Quy tắc phân bổ** `/reports/usali/allocation` (Q347; người có `usali.allocation.manage` như `uat.chief_accountant`/`uat.cost_controller`): đặt A&G → Rooms 50% + F&B 30% rồi xem `/reports/usali` có cột "Sau phân bổ" và **tổng không đổi**; thử tổng > 100%, trùng bộ phận đích, bộ phận nguồn cũng là đích (chuỗi) → thông báo tiếng Việt; xóa quy tắc có ô xác nhận **trên trang**; người chỉ xem không có nút Lưu. (Nếu chưa có bộ phận USALI nào ở trung tâm chi phí: ghi "Không kiểm được" và ghi thông báo hiển thị.)
3. **Rác thải** `/garbage` (Q348; ghi: `uat.chef`, `uat.storekeeper`, `uat.engineer`; xem: `uat.gm`): ghi 1 dòng mỗi loại; khối lượng 0/âm/chữ, ngày tương lai, lùi > 7 ngày → báo lỗi; người ghi chỉ thấy dòng của mình, `uat.gm` thấy tất cả + báo cáo (kg trên đêm phòng bán cần PMS hằng ngày); hủy dòng cần lý do ≥ 3 ký tự, người ghi khác không hủy được dòng của người khác (trừ `uat.gm`).
4. **Giặt nội bộ** `/laundry` (Q349; ghi: `uat.hk_supervisor`; xem: `uat.gm`): ghi mẻ giặt (kg, lượt 1–99, hóa chất, năng lượng); báo cáo giá/kg đúng = (hóa chất + năng lượng) ÷ kg; nhập "giá giặt ngoài" → thông báo tiết kiệm/tốn hơn đúng dấu; mẻ hủy không tính vào tổng.
5. **Đồng phục** `/uniform` (Q350; cấp: `uat.hk_supervisor`/`uat.storekeeper`; quản lý: `uat.gm`): cấp cho 1 nhân viên 2 món (mã nhân viên gõ thường → hiện chữ hoa); "Nhận lại" có ô xác nhận trên trang; `uat.gm` "Đánh dấu mất" với khoản trừ lớn hơn SL × giá trị → bị chặn bằng thông báo tiếng Việt, khoản trừ hợp lệ → trạng thái "Mất / hỏng"; báo cáo "đang giữ" khớp phiếu còn "Đang giữ"; người cấp khác không thấy/không hủy phiếu của người cấp A.
6. **Nhu cầu vật tư** `/mrp` (Q351; `uat.purchaser`, `uat.cost_controller`, `uat.gm`): đổi 1/3/7/14/30 ngày và tồn an toàn %; đối chiếu 2 nguyên liệu bằng tay (nhu cầu theo công thức, tồn trang Tồn kho, đơn mua chưa nhận); tiệc chưa xác nhận có cảnh báo; `uat.receiver`/`uat.storekeeper` → 404. **Q355:** `uat.purchaser` (có `pr.create`) thấy nút "Tạo đề nghị mua nháp từ phần thiếu" khi có mặt hàng thiếu; bấm → ô xác nhận trên trang → hiện số đề nghị mua + liên kết; mở ra phải là bản **nháp** với đúng các mặt hàng thiếu và số lượng khớp cột "Thiếu" (gửi duyệt/duyệt không cần làm). Tài khoản không có `pr.create` (vd `uat.cost_controller` nếu chỉ xem) không thấy nút. Ghi số đề nghị mua đã tạo để dọn.
Ghi vào báo cáo thêm: danh sách dữ liệu test đã tạo của W8 (để Claude Code dọn) và các câu hỏi/quan sát.

## W10. Xuất Excel (Q352) — làm sau khi Claude Code báo đã deploy
Trên `/mrp`, `/reports/usali`, `/chain-compare` bấm "Xuất Excel": tải được tệp .xlsx (nếu trình duyệt cloud không mở được tệp thì ghi "Không kiểm được" phần nội dung); tên tệp tiếng Việt không dấu; số khớp bảng trên trang. Tài khoản thiếu quyền gõ thẳng `/api/export/mgmt/chain?from=2026-12-01&to=2026-12-05` → thông báo tiếng Việt (403), không có tệp.

## W11. Xuất Excel nhật ký + đơn vị còn lại (Q353) — sau khi đã deploy
`/garbage`, `/laundry`, `/uniform` có nút "Xuất Excel": `uat.gm` nhận cả sheet báo cáo; người chỉ ghi/cấp chỉ nhận dòng của mình và không có sheet báo cáo. Tên đơn vị tiếng Việt nay phải hiện cả ở bảng xe đẩy, đếm kiểm kê mobile, xe đẩy mobile, minibar (mobile và lễ tân), định mức phòng (thay cho ghi chú "chưa sửa" ở W9).

## W12. Kiểm lại ba trang từng lỗi tải (Q356) — sau khi Claude Code báo đã deploy migration 636
`/restaurant/flash-cost` (gm, owner), `/chain-compare` (owner, gm, cost_controller, internal_audit), `/mrp` (gm, owner, purchaser, cost_controller): trang phải tải được. Nếu vẫn lỗi: **chép nguyên văn dòng "(Mã kỹ thuật: …)"** dưới thông báo lỗi vào báo cáo. Nếu tải được: đối chiếu số (Flash cost: doanh thu 01–05/12 = 4.400.000 đ như trang Bán hàng; So sánh khách sạn: công suất = Σ phòng bán ÷ Σ phòng khả dụng như PMS hằng ngày; MRP: 2 nguyên liệu tính tay từ công thức tiệc 0005 + tồn). Thử nút Xuất Excel và nút "Tạo đề nghị mua nháp" (ghi số đề nghị mua đã tạo).

## W13. Chuyển hàng liên khách sạn (Q359) — chỉ làm sau khi Claude Code báo đã deploy migration 638
Cần HAI khách sạn khác pháp nhân cùng tổ chức (nếu tài khoản `uat.*` chỉ có TEST47 thì ghi "Không kiểm được" và dừng mục này). Kiểm theo luồng: (1) người gửi (`uat.storekeeper`) vào `/interco` → "Lập phiếu chuyển hàng": chọn kho gửi, khách sạn nhận, 1–2 mặt hàng có tồn → lưu nháp, "Gửi duyệt"; (2) giá trị < 5.000.000 đ → "Đã duyệt, chờ gửi"; ≥ 5.000.000 đ → "Chờ duyệt", người lập KHÔNG tự duyệt được, `uat.gm` duyệt được; (3) "Gửi hàng" → "Đang đi đường"; tồn kho gửi giảm, kho trung chuyển tăng; (4) bên nhận (`uat.receiver`) vào `/interco?dir=in`: **không thấy số lượng gửi và giá** (cột chỉ có số nhận, giá chuyển ẩn), nhập số nhận (thử nhập quá số gửi → thông báo tiếng Việt, không lộ số gửi), nhận thiếu 1 phần → "Nhận thiếu, chờ đóng"; (5) phía gửi "Đóng thiếu" cần lý do ≥ 3 ký tự, phần thiếu về kho gửi; (6) `/interco/report` (gm/owner/cost_controller): phải thu của KS gửi = phải trả của KS nhận = số thực nhận × giá chuyển; (7) người không có quyền gõ `/interco` → 404. Ghi số phiếu đã tạo để dọn. **Q360 (sau khi deploy migration 639):** ở `/interco/report` của khách sạn PHẢI TRẢ, `uat.chief_accountant` ghi nhận đã trả một phần (số tiền ≤ còn phải trả; thử vượt → thông báo tiếng Việt); ở khách sạn PHẢI THU, người khác xác nhận → cột "Đã thu/Còn phải thu" đổi đúng; người ghi nhận KHÔNG tự xác nhận được; nút "Xuất Excel" tải được; phiếu đi đường quá 3 ngày (nếu có) sinh cảnh báo vàng ở `/alerts` của khách sạn gửi.

## W14. Thu mua tập trung (Q361) — chỉ làm sau khi Claude Code báo đã deploy migration 640
Cần ≥ 2 khách sạn khác pháp nhân và người có quyền ở cả hai (vai trò cấp chuỗi); nếu không có: "Không kiểm được" và ghi lý do. `uat.purchaser`/`uat.cost_controller` vào `/central-purchase`: thấy dòng đề nghị mua ĐÃ DUYỆT của các khách sạn mình có quyền (đề nghị chưa duyệt không hiện); chọn dòng của 2 khách sạn + 1 nhà cung cấp → "Tạo đơn mua nháp theo khách sạn" → mỗi khách sạn 1 đơn nháp, mở được từng đơn; đề nghị đã chuyển hết thì biến khỏi danh sách; tài khoản chỉ có `po.create` (không có quyền gom) gõ URL → 404; người chỉ có quyền ở 1 khách sạn chỉ thấy dòng của khách sạn đó. Ghi số đơn đã tạo để dọn.

## W15. Các sửa nhỏ (Q362) — sau khi deploy
Form `/garbage`, `/laundry`, `/uniform` có nút "Xóa nhập liệu" (xóa hết ô, đưa ngày về hôm nay). `/laundry` (gm) hiện "… đêm phòng bán" ở thẻ Kg/đêm. `/procurement/price-variance?from=2026-13-45` và `/reports/usali?month=2026-13` hiện dải vàng báo đã dùng khoảng/tháng mặc định. **Nút "Tìm kiếm" ở `/master/items` và `/procurement/po`: gõ từ khóa rồi bấm nút (không Enter, không sửa URL) phải lọc danh sách** — nếu vẫn không lọc, ghi chính xác thao tác. Form quy tắc phân bổ: sau khi lưu quy tắc mới, form trống.

## W16. Nhận hàng liên khách sạn trên điện thoại (Q363) — làm cùng W13, cần khách sạn thứ hai
Với phiếu đang đi đường tới khách sạn của bạn: mở `/m/<KS nhận>/interco` bằng `uat.receiver` (cửa sổ hẹp nếu được): thấy phiếu đang đi đường ở đầu danh sách; mở phiếu: KHÔNG thấy số gửi và giá, nhập số nhận cho mọi dòng rồi xác nhận; nhập quá số gửi → thông báo tiếng Việt không lộ số gửi; người không có quyền nhận gõ URL → 404.

## W9. Tên đơn vị tiếng Việt (Q345)
Các trang sau phải hiện **tên** đơn vị trong danh mục (vd "Kilôgam", "Cái"), không còn mã thô `kg`/`cai`: Tồn kho (danh sách, theo kho, thẻ kho), Hạn dùng, chi tiết phiếu nhận / lĩnh / điều chuyển / xuất mục đích, báo cáo kiểm kê, chi tiết đợt đồ vải, minibar buồng phòng, màn Bếp (desktop và mobile). Bảng xe đẩy và biểu mẫu đếm mobile **chưa sửa** — nếu còn mã thô ở đó thì ghi vào "Quan sát". Ghi các trang khác còn mã thô. Tên đơn vị nhúng trong tên mặt hàng (vd "sữa đặc (1 kg)") không phải lỗi.

## Báo cáo
Đầu báo cáo: bảng "mỗi trang mới mở được/không". Sau đó bảng W1–W9 theo bước; mục "Lỗi mới" (mức: chặn / sai số liệu / giao diện); "Quan sát"; dữ liệu test đã tạo (số phiếu); "Chuyển Claude Code" (chỉ lỗi DB/RPC/quyền); "Cần Duy quyết".
