# 09 — RPC (hàm Postgres) & mã lỗi

Mọi RPC ghi dữ liệu: `security definer`, `set search_path = public`, kiểm tra `auth.uid()` + `require_perm(property, 'ma.quyen', warehouse)` + SoD ở đầu hàm (không kiểm tra tên vai trò), trả về `jsonb`. `grant execute ... to authenticated`. Gọi từ Next.js: `supabase.rpc('<ten>', {...})`.

Tham số offline luôn có `p_client_uuid uuid` → nếu đã xử lý, trả lại kết quả cũ (idempotent).

## 1. Danh mục

`next_doc_no(p_entity, p_doc_type, p_date)` là hàm nội bộ cấp số nguyên tử,
không cấp quyền gọi trực tiếp cho client. Ngày mặc định theo `Asia/Ho_Chi_Minh`.
Các RPC danh mục dưới đây thuộc các task sau, chưa được triển khai bởi T-010.

| RPC | Tham số chính | Kết quả / ghi chú |
|---|---|---|
| `item_create_temp` | `p_name, p_group_id, p_stock_uom` | Tạo mã tạm `TMP-xxxx`, `is_temp = true` |
| `item_merge` | `p_from_id, p_into_id` | Chuyển mọi tham chiếu nháp sang mã đích; `status = 'merged'`. Không gộp nếu mã nguồn đã có `stock_moves` khác pháp nhân… (xem rule) |
| `supplier_submit` / `supplier_approve` | `p_supplier_id` | SoD người duyệt ≠ người tạo |
| `supplier_bank_request` / `supplier_bank_approve` | `p_supplier_id, p_bank..., p_account_no` | Alert `BANK_ACCOUNT_CHANGE` |
| `import_preview` / `import_commit` | `p_mapping_id, p_rows jsonb` | Preview trả danh sách lỗi; commit trong 1 transaction |

## 2. Thu mua

| RPC | Ghi chú |
|---|---|
| `pr_save_draft(p_pr jsonb)` | Tạo/sửa PR nháp |
| `pr_submit(p_pr_id)` / `pr_decide(p_pr_id, p_decision, p_comment)` | |
| `po_create_from_pr(p_pr_line_ids uuid[], p_supplier_id, p_channel)` | Tự lấy giá theo thứ tự hợp đồng → báo giá → giá trần |
| `po_save_draft(p_po jsonb)` | Không cho sửa `unit_price` nếu `price_source <> 'manual'` |
| `po_set_estimated_total(p_property_id, p_po_id, p_amount)` | Q173: nhập tổng tiền ước tính cho PO chợ nháp (quyền `po.create`); `po_submit` bắt buộc khi PO chợ còn dòng giá 0 (`ERR_ESTIMATE_REQUIRED`) và tính bậc duyệt theo số lớn hơn giữa ước tính và `total_amount` |
| `po_submit(p_po_id)` | Sinh các bước `approvals` theo `approval_rules`; chặn `ERR_PRICE_NOT_SET` khi PO **thường** (contract/quote) có dòng `manual` giá ≤ 0 — **PO chợ (`channel = 'market'`) được miễn** kiểm tra giá (T-022A, tự phê duyệt 10/11) |
| `approval_decide(p_doc_type, p_doc_id, p_decision, p_comment)` | Kiểm `SOD_PO_CREATOR_APPROVER` |
| `pr_list(p_property_id, p_status, p_search, p_limit, p_offset)` / `po_list(...)` | Trả `created_by_name` (join `profiles`, Q18); `total` + `rows` |
| `approval_timeline(p_property_id, p_doc_type, p_doc_id)` | `p_doc_type` 'pr'/'po'/'payment_request' (Q73: 'payment_request' cần `payment.request`/`payment.approve`/`payment.mark_paid`); trả `steps` kèm tên vai trò + tên người quyết |
| `po_send(p_po_id)` | Trạng thái `sent`; sinh PDF ở route `/api/export/po/[id]` |
| `po_close(p_po_id, p_reason)` | Đóng phần còn thiếu |
| `market_order_create(p_lines jsonb, p_advance_amount)` | Tạo PO `market` + `advances` `requested` |

## 3. Nhận hàng

| RPC | Ghi chú |
|---|---|
| `receiving_list_tasks(p_property_id, p_date)` | Trả: `po_id, doc_no, supplier_name, line_count, expected_date`. **Không qty, không giá** |
| `receiving_get_task(p_po_id)` | Trả dòng: `po_line_id, item_id, item_name, spec, qc_template, photo_required`. **Không qty, không giá** |
| `receiving_start(p_po_id, p_warehouse_id, p_direct_issue_wh, p_client_uuid)` | Tạo `goods_receipts` nháp |
| `receiving_record_line(p_gr_id, p_po_line_id, p_item_id, p_gross, p_tare, p_uom, p_qc jsonb, p_lot, p_expiry, p_photo_ids uuid[], p_client_uuid)` | Server so PO: trả `{ok, needs_reweigh: bool}`. Lần 2 vẫn lệch → ghi nhận, trả `{ok, accepted_qty_stock_capped: bool}` (không nói số) |
| `receiving_post(p_gr_id, p_pin)` | Kiểm PIN, SoD `SOD_PO_RECEIVER` / `SOD_MARKET_BUYER_RECEIVER`; gọi `_post_move` `receipt` (+ `issue_*` nếu nhận thẳng bếp); cập nhật `received_qty_stock`, trạng thái PO |
| `supplier_return_post(p_gr_id, p_lines jsonb)` | `return_out` theo giá dòng nhận gốc; `ap_ledger` (−) nếu đã có hóa đơn |
| `supplier_return_confirm(p_return_id, p_supplier_signature_path, p_photo_ids, p_photo_waived_reason)` | Q299: xác nhận NCC đã lấy hàng; thiếu chữ ký/ảnh thì phải có `p_photo_waived_reason` (≥ 5 ký tự, thiết bị không có camera) — ghi vết vào `doc_photo_waivers`, nếu không `ERR_PHOTO_REQUIRED` |
| `supplier_return_list(p_property_id, p_status, p_search, p_limit, p_offset)` | Danh sách phiếu trả: `doc_no, status, supplier_name, gr_doc_no, po_doc_no, line_count, total_qty_stock, total_amount` (giá chỉ khi có `po.view_price`); quyền `receiving.view` |
| `supplier_scorecard_list(p_property, p_days default 90)` | Q290, chỉ đọc. Bảng điểm NCC của khách sạn (4 tiêu chí, cửa sổ `p_days` ngày): `{ ok, days, rows: [supplier_id, supplier_code, supplier_name, deliveries, on_time_pct, full_qty_pct, quality_pct, price_pct, score, grade] }`. Cần `supplier.score.view`. Xem `docs/modules/M03b-supplier-scorecard.md` |
| `supplier_scorecard_detail(p_property, p_supplier, p_days default 90)` | Q290, chỉ đọc. Chi tiết một NCC: `{ ok, days, summary, orders: [≤ 50 PO gần nhất] }`. Cần `supplier.score.view`; `ERR_SUPPLIER_NOT_FOUND` nếu NCC không tồn tại |
| `quote_save(p_property, p_supplier, p_item, p_unit_price, p_note)` | Q293. Nhập/cập nhật báo giá của NCC cho mặt hàng (hôm nay, giá theo đơn vị tồn kho). `{ ok, id, updated }`. Cần `quote.enter`; chỉ người nhập sửa giá báo giá của mình (`ERR_QUOTE_NOT_OWNER`); đã chọn/rút → `ERR_QUOTE_LOCKED`. Xem `docs/modules/M03c-daily-quotes.md` |
| `quote_withdraw(p_quote_id, p_reason)` | Q293. Rút báo giá `open` hôm nay (lý do ≥ 5 ký tự). Người nhập (`quote.enter`) hoặc `quote.select`. `{ ok, id }` |
| `quote_select(p_quote_id, p_reason)` | Q293. Chọn báo giá: SoD `SOD_QUOTE_SELECT` (người chọn ≠ người nhập, `ERR_SOD_QUOTE_SELECT`), ≥ 3 NCC khác nhau hoặc có lý do ≥ 10 ký tự (`ERR_QUOTE_MIN_SUPPLIERS`), mỗi mặt hàng/ngày 1 báo giá chọn (`ERR_QUOTE_ALREADY_SELECTED`). Cần `quote.select`. `{ ok, id, exception }` |
| `quote_compare(p_property, p_date, p_item)` | Q293, chỉ đọc. Bảng so sánh báo giá theo mặt hàng của một ngày: `{ ok, date, is_today, items }`. Cần `quote.view`/`quote.enter`/`quote.select` |
| `quote_form_options(p_property)` | Q293, chỉ đọc. NCC và mặt hàng đang hoạt động cho form nhập báo giá: `{ ok, suppliers, items }`. Cần `quote.enter` |
| `supplier_return_get(p_return_id)` | Chi tiết phiếu trả + dòng (`unit_cost`/`line_amount` chỉ khi có `po.view_price`); quyền `receiving.view` |
| `supplier_return_eligible_lines(p_gr_id)` | Dòng của phiếu nhận đã post còn trả được: `accepted_qty_stock, returned_qty_stock, returnable_qty_stock`; quyền `supplier_return.post` |
| `supplier_return_confirm(p_return_id, p_supplier_signature_path, p_photo_ids)` | `recorded` → `posted`; cần chữ ký người giao HOẶC ≥1 ảnh (`ERR_PHOTO_REQUIRED`); không phát sinh move (hàng QC fail chưa vào kho); quyền `supplier_return.post` |
| `supplier_return_cancel(p_return_id, p_reason)` | `recorded` → `cancelled`; lý do bắt buộc (`ERR_REASON_REQUIRED`); quyền `supplier_return.post` |
| `receiving_reverse(p_gr_id, p_reason)` | Chỉ gm; đảo mọi move của phiếu |

## 4. Kho

| RPC | Ghi chú |
|---|---|
| `requisition_submit`, `requisition_decide`, `requisition_issue(p_id, p_lines)`, `requisition_confirm_receipt(p_id, p_lines)` | `issue_out` khi kho xuất; `issue_in` khi outlet xác nhận (hàng ở `transit` giữa 2 bước) |
| `transfer_send`, `transfer_receive` | 2 bước qua kho `transit` |
| `purpose_issue_post(p_id)` | Bắt buộc `cost_center_id`, `expense_category_id` |
| `waste_submit`, `waste_decide` | SoD `SOD_WASTE`; > ngưỡng thêm gm |
| `requisition_save_draft(p_doc jsonb)` | Tạo/sửa nháp phiếu lĩnh: kho đích phải là kho của outlet (`ERR_INVALID_VALUE`); đổi UOM qua hệ số mua (`ERR_UOM_UNKNOWN`); quyền `requisition.create` |

> `stock_balance_get` đã chốt STOP (Q28/Q147) — không triển khai, không có trong đặc tả nữa.
| `requisition_cancel(p_property_id, p_id, p_reason)` | `draft`/`submitted`/`approved` → `cancelled`; lý do bắt buộc (`ERR_REASON_REQUIRED`); quyền `requisition.create` |
| `requisition_list(p_property_id, p_status, p_search, p_limit, p_offset)` | Danh sách phiếu lĩnh (số lượng, không giá); quyền `requisition.create` |
| `requisition_get(p_id)` | Chi tiết phiếu lĩnh + dòng (không trả `unit_cost`); quyền `requisition.create` |
| `transfer_save_draft(p_doc jsonb)` | Tạo/sửa nháp điều chuyển: kho nguồn ≠ kho đích, cùng property, không chuyển liên pháp nhân (`ERR_INVALID_VALUE`); quyền `transfer.send` |
| `transfer_cancel(p_property_id, p_id, p_reason)` | Chỉ `draft` → `cancelled`; lý do bắt buộc; quyền `transfer.send` |
| `transfer_list(p_property_id, p_status, p_search, p_limit, p_offset)` / `transfer_get(p_id)` | Danh sách/chi tiết điều chuyển (số lượng, không giá); quyền `transfer.send` |
| `purpose_issue_save_draft(p_doc jsonb)` | Tạo/sửa nháp xuất mục đích: `purpose_code` trong 7 giá trị; `cost_center_id`/`expense_category_id` bắt buộc ở lúc post, không bắt buộc ở nháp; quyền `purpose_issue.post` |
| `purpose_issue_cancel(p_property_id, p_id, p_reason)` | Chỉ `draft` → `cancelled`; lý do bắt buộc; quyền `purpose_issue.post` |
| `purpose_issue_reverse(p_id, p_property_id, p_reason)` | `posted` → `reversed`; ghi move `reversal` (`reverses_move_id`); đảo 2 lần → `ERR_INVALID_STATUS`; quyền mới `purpose_issue.reverse` (gm, owner) |
| `purpose_issue_list(p_property_id, p_status, p_search, p_limit, p_offset)` / `purpose_issue_get(p_id)` | Danh sách/chi tiết xuất mục đích; `unit_cost`/`line_amount` chỉ khi có `stock.view_value`; quyền `purpose_issue.post` hoặc `purpose_issue.reverse` hoặc `stock.view_value` |
| `waste_save_draft(p_doc jsonb)` | Tạo/sửa nháp hủy hàng: `photo_ids` phải là attachment đã đăng ký; quyền `waste.propose` |
| `waste_cancel(p_property_id, p_id, p_reason)` | `draft`/`submitted` → `cancelled`; lý do bắt buộc; quyền `waste.propose` |
| `waste_list(p_property_id, p_status, p_search, p_limit, p_offset)` / `waste_get(p_id)` | Danh sách/chi tiết hủy hàng; `total_value`/`unit_cost` chỉ khi có `stock.view_value`; quyền `waste.propose` hoặc `waste.approve` hoặc `waste.approve.large` |

## 5. Kiểm kê & khóa sổ

| RPC | Ghi chú |
|---|---|
| `count_open(p_warehouse_id, p_kind, p_business_date, p_shift, p_counter_ids, p_client_uuid)` | `shift_key` yêu cầu có `pos_imports` (`ERR_POS_IMPORT_REQUIRED`); `monthly_full` cần ≥2 người đếm, 1 người độc lập (`ERR_SOD_COUNT_INDEPENDENT`), 1 đợt mở/kho; mở đợt = đóng băng kho (`ERR_COUNT_FREEZE`); không mở vào ngày đã khóa (`ERR_DAY_LOCKED`) hay kỳ đã đóng (`ERR_PERIOD_CLOSED`); trả `{ok, id, doc_no, lines_created}` |
| `count_record_line(p_count_id, p_item_id, p_detail jsonb, p_bottle_weight_g, p_client_uuid)` | Ghi `counted_qty_1` hoặc `_2` (2 người đếm khác nhau); `p_detail` là 1 object hoặc mảng nhiều UOM, quy đổi qua `item_purchase_units` (`ERR_UOM_UNKNOWN`); cân chai `(cân − tare_g)/density_g_ml`; trả `{ok, counted_qty}` |
| `count_submit(p_count_id, p_pins text[])` | Tính `book/theoretical/variance`; 1 PIN/người đếm (thứ tự tùy ý); trả `{ok, round, recount_line_ids, red_line_ids}` — **không trả số**; dòng khớp khi 2 người đếm bằng nhau và \|lệch\| ≤ ngưỡng `count_recount_threshold_pct` (mặc định 5% của tồn sổ; tồn sổ = 0 thì mọi lệch khác 0 đều vượt ngưỡng) → `ok`, `variance_qty` vẫn lưu đúng số thật; ngược lại vòng 1 → `recount`, vòng 2 → `red` |
| `count_lock(p_count_id, p_reasons jsonb)` | Sau lần 2; lý do bắt buộc cho mọi dòng đỏ (`ERR_REASON_REQUIRED`, `ERR_REASON_CODE_INVALID`); quyền `count.lock` |
| `count_adjust_post(p_count_id)` | gm duyệt (`count.adjust.approve`) → `adjust_count` theo giá bình quân (FIFO dùng giá lớp); dòng chênh 0 không ghi move nhưng vẫn mở đóng băng |
| `count_add_counter(p_count_id, p_user_id)` | Thêm người đếm vào đợt đang mở; quyền `count.open` |
| `count_cancel(p_count_id, p_reason)` | Hủy đợt trước khi khóa; lý do bắt buộc; quyền `count.open` |
| `day_lock(p_warehouse_id, p_date, p_shift)` / `day_unlock(p_lock_id, p_reason)` | Khóa theo kho + ngày (+ ca); khóa trùng là upsert lũy đẳng; mở khóa cần lý do (`ERR_REASON_REQUIRED`, `ERR_LOCK_NOT_FOUND`); Unlock → alert `UNLOCK` |
| `period_close(p_entity_id, p_year, p_month)` / `period_reopen(p_period_id, p_reason)` | Kiểm điều kiện mục 10 của `05-BUSINESS-RULES.md`: mọi kho của pháp nhân có đợt `monthly_full` tháng đó ở `locked`/`adjusted` (`ERR_COUNT_NOT_LOCKED`), không PO `partially_received` quá hạn >30 ngày (`ERR_PO_UNRESOLVED`), không tạm ứng `overdue` (`ERR_ADVANCE_OVERDUE`); đóng trùng → `ERR_PERIOD_ALREADY_CLOSED` |

## 6. Buồng phòng & minibar

| RPC | Ghi chú |
|---|---|
| `trolley_shift_open(p_trolley_wh, p_counts jsonb)` | Sinh phiếu lĩnh bù tới par |
| `trolley_shift_close(p_shift_id, p_counts jsonb)` | Tiêu hao = đầu + lĩnh − cuối → `purpose_issue` cost center Rooms |
| `minibar_request_check(p_room_id)` | Lễ tân gọi khi khách check-out; tạo alert cho buồng phòng |
| `minibar_submit_check(p_check_id, p_lines jsonb, p_client_uuid)` | Tính tiền theo bảng giá |
| `minibar_confirm_charge(p_check_id, p_folio_no)` | Post `minibar_sale` từ kho phòng |
| `minibar_request_waive(p_check_id, p_reason)` / `minibar_decide_waive` | gm duyệt |
| `minibar_refill(p_room_id, p_lines)` | `transfer` minibar_main → minibar_room |
| `minibar_reconcile(p_property_id, p_date)` | Dùng trong cron; lệch → `MINIBAR_MISMATCH` |

## 7. Tài chính & dịch vụ

| RPC | Ghi chú |
|---|---|
| `invoice_save_draft`, `invoice_match(p_invoice_id)` | Trả kết quả khớp từng dòng |
| `invoice_approve(p_invoice_id)` | Ghi `ap_ledger` (+) |
| `advance_request`, `advance_decide`, `advance_disburse`, `advance_settle(p_id, p_lines)` | Quyết toán theo số thực nhận |
| `payment_request_create`, `payment_request_decide`, `payment_mark_paid(p_id, p_bank_ref)` | `ap_ledger` (−) khi paid; timeline duyệt đọc qua `approval_timeline(..., 'payment_request', ...)` (Q73) |
| `service_contract_save`, `service_schedule_generate(p_month)`, `service_accept(p_schedule_id, p_rating, p_photos, p_po_id, p_note)` | `p_note` tuy chon, luu vao `service_acceptances.note` (Q81) |
| `pms_daily_upsert(p_property_id, p_date, p_stats jsonb)` | Lễ tân nhập hằng ngày |
| `pos_import_commit(p_property_id, p_file_name, p_file_sha256, p_lines)` | Q34: nạp file POS (quyền `pos.import`); tách theo (ngày, ca) thành các `pos_imports`; nạp lại cùng file → `ERR_ALREADY_IMPORTED`; mã món không có trong `recipes.code` lưu `recipe_id` NULL và trả về `unmapped_codes`. Định dạng cột là giả định (xem OPEN-QUESTIONS Q34) |
| `admin_module_set(p_property_id, p_module, p_enabled)` | Q254: bật/tắt module `hk_frontdesk` (Buồng phòng & Lễ tân) hoặc `restaurant` (Nhà hàng) cho 1 khách sạn (quyền chuỗi `admin.modules.manage`). Module sai → `ERR_INVALID_VALUE`. Ghi audit |
| `admin_modules_overview()` | Q254: danh sách khách sạn + trạng thái 2 module (quyền `admin.modules.manage`) |
| `property_modules_get(p_property_id)` | Q254: trạng thái module của 1 khách sạn (mọi người có quyền vào khách sạn đọc được). Không có dòng = bật |
| `module_enabled(p_property_id, p_module)` / `require_module(...)` | Q254: hàm kiểm tra; bảng của module có trigger `_module_guard` chặn INSERT/UPDATE khi tắt → `ERR_MODULE_DISABLED`. Lõi không bị ảnh hưởng. `count_open` kiểu `shift_key` chỉ đòi file POS khi Nhà hàng bật |

## 8. Nhà hàng (M06)

| RPC | Ghi chú |
|---|---|
| `recipe_save(p_property_id, p_recipe jsonb)` | Upsert món + tạo version mới `active`, version cũ `retired`; kiểm tra loại món, mã trùng, mỗi dòng đúng một trong `item_id`/`sub_recipe_id`, `qty > 0`, `loss_pct` 0–100, không tự tham chiếu chính mình |
| `recipe_set_active(p_recipe_id, p_active)` | Bật/tắt món |
| `recipe_foodcost(p_recipe_id)` / `recipe_foodcost_list(p_property_id)` | Foodcost mỗi phần theo giá trần hiện tại; dòng chưa có giá trần hoặc chưa có hệ số đổi đơn vị → foodcost `NULL` + `has_unknown_cost = true` (không dùng giá Excel 2018–2020) |
| `restaurant_kitchen_today(p_property_id, p_date)` | Món đang bán + phiên buffet + tiệc đã xác nhận/đang diễn ra hôm đó + bảng NVL cần chuẩn bị (gộp theo món, tính theo `portions_per_batch`) |
| `restaurant_sales_summary(p_property_id, p_from, p_to)` | Tổng doanh thu/foodcost/lãi gộp + theo món + theo ngày (đã trừ dòng hủy) |
| `dish_sale_record(p_property_id, p_recipe_id, p_business_date, p_qty, p_unit_price)` | Ghi bán tay; chặn ngày tương lai (giờ VN), `qty > 0`, món phải đang bán |
| `dish_sale_void(p_sale_id)` | Chỉ dòng bán tay; đánh dấu hủy, không xóa |
| `buffet_session_save(p_property_id, p_session jsonb)` | Tạo/sửa phiên buffet (mỗi buổi/ngày 1 phiên trừ khi hủy) |
| `buffet_session_close(p_session_id, p_guests, p_price_per_guest)` | Đóng phiên → sinh dòng bán `source='buffet'`, doanh thu = khách × giá/khách |
| `buffet_session_cancel(p_session_id, p_reason)` | Lý do bắt buộc |
| `banquet_save(p_property_id, p_banquet jsonb)` | Tạo/sửa tiệc; kiểm tra `end_time > start_time` |
| `banquet_confirm(p_banquet_id)` | Kiểm tra trùng sảnh: cùng khách sạn + cùng sảnh + cùng ngày + khung giờ giao nhau + trạng thái `confirmed`/`in_progress` → `ERR_BANQUET_HALL_CONFLICT` |
| `banquet_start(p_banquet_id)` / `banquet_complete(p_banquet_id)` | Hoàn thành → sinh dòng bán `source='banquet'` theo thực đơn tiệc |
| `banquet_cancel(p_banquet_id, p_reason)` | Lý do bắt buộc |
| `report_get(..., 'RPT_FNB_REVENUE', ...)` | Báo cáo doanh thu F&B: mỗi dòng theo món + 1 dòng tổng buffet; foodcost theo giá trần hiện tại |

Quyền mới (seed 500000): `restaurant.view`, `restaurant.dish.manage`, `restaurant.sale.record`, `restaurant.buffet.manage`, `restaurant.banquet.manage`, `report.view.rpt_fnb_revenue`.

## 9. Phân quyền (quản trị)

Mọi RPC dưới đây yêu cầu `admin.roles.manage` hoặc `admin.users.manage` (ghi rõ ở cột), ghi `audit_log`, tạo alert `PERMISSION_CRITICAL_CHANGED` nếu đụng quyền mức `critical`.

| RPC | Quyền cần | Ghi chú |
|---|---|---|
| `admin_role_save(p_role jsonb)` | `admin.roles.manage` | Tạo/sửa tên, mô tả; sửa được cả `sys_admin` (admin-relax 10/11/2026) |
| `admin_role_copy(p_role_id, p_new_name)` | `admin.roles.manage` | Sao chép cả ma trận quyền; sao chép được cả `sys_admin` (admin-relax 10/11/2026) |
| `admin_role_set_permissions(p_role_id, p_permission_codes text[], p_reason)` | `admin.roles.manage` | Ghi đè toàn bộ ma trận; trả `{added[], removed[], conflicts[]}`; cấp được cho cả `sys_admin` (admin-relax 10/11/2026) |
| `admin_role_deactivate(p_role_id)` | `admin.roles.manage` | Không xóa vật lý; vẫn chặn `sys_admin` (`ERR_SYSTEM_ROLE`) |
| `admin_user_assign_role(p_user_id, p_role_id, p_property_id, p_outlet_ids, p_warehouse_ids, p_valid_from, p_valid_to)` | `admin.users.manage` | Tự gán cho chính mình được phép (admin-relax 10/11/2026); gán được mọi vai trò kể cả `sys_admin` |
| `admin_user_revoke_role(p_assignment_id, p_reason)` | `admin.users.manage` | Đặt `valid_to = hôm nay`; `ERR_LAST_ADMIN` nếu gỡ admin cuối; vẫn chặn tự thu hồi (`ERR_SELF_GRANT`) |
| `admin_permission_override_set(p_user_id, p_property_id, p_permission_code, p_effect, p_valid_to, p_reason)` | `admin.permissions.override` | `allow`/`deny`; lý do bắt buộc; tự cấp cho chính mình được phép (admin-relax 10/11/2026) |
| `admin_user_effective_permissions(p_user_id, p_property_id)` | `admin.users.manage` | Trả mỗi quyền + nguồn (vai trò nào / override nào) |
| `admin_sod_conflict_check(p_user_id \| p_role_id)` | `admin.users.manage` | Trả danh sách cặp quyền xung đột |
| `my_permissions(p_property_id)` | đăng nhập | UI dùng cho `useCan` |

### Edge Function quản trị tài khoản (gọi từ app qua `supabase.functions.invoke`)

| Edge Function | Quyền cần | Ghi chú |
|---|---|---|
| `admin-create-user` | `admin.users.manage` (chuỗi, kiểm tra qua `user_has_perm`) | Tạo tài khoản + gán 1..n vai trò trong 1 lần; body `{employeeCode, fullName, email?, phone?, password?, roles?: [{roleId, propertyId?, outletIds?, warehouseIds?}], roleId?, propertyId?, outletIds?, warehouseIds?, validTo?}`; `password` bỏ trống thì sinh ngẫu nhiên; mật khẩu tạm trả về 1 lần; lỗi trả mã `email_exists` / `employee_code_exists` / `invalid_role` / `invalid_property_for_role` / `assign_role_failed` (UI dịch trong `vi.admin.edgeFunctionErrors`) |
| `admin-reset-password` | `admin.users.manage` (chuỗi, kiểm tra qua `user_has_perm`) | Đặt lại mật khẩu cho tài khoản khác; body `{userId, password?}`; `password` bỏ trống thì sinh ngẫu nhiên; mật khẩu tạm trả về 1 lần; không đặt lại mật khẩu của chính mình (`cannot_reset_own_password` — tự đổi ở `/settings/password`); ghi `audit_log` (`table_name='profiles'`, `new_data={event:'admin_password_reset'}`) |

Tự đổi mật khẩu của chính mình không qua Edge Function: màn `/settings/password` gọi server action `changeOwnPasswordAction` — xác minh mật khẩu hiện tại bằng `signInWithPassword` rồi `updateUser({password})`; phiên hiện tại giữ nguyên.

## 10. Cấu hình nghiệp vụ

Các RPC cấu hình kiểm tra quyền tương ứng, ghi `audit_log` và chỉ cho phép đọc/ghi qua RPC; bảng bật RLS nhưng không cấp quyền truy cập trực tiếp cho client. `p_property_id = null` là cấu hình toàn chuỗi; giá trị `settings` tại khách sạn ghi đè giá trị toàn chuỗi.

| RPC | Quyền cần | Ghi chú |
|---|---|---|
| `admin_settings_list(p_org_id, p_property_id)` | `admin.settings.manage` | Trả giá trị đã lưu hoặc mặc định; nguồn ghi rõ `default` / `organization` / `property` |
| `admin_setting_save(p_org_id, p_property_id, p_key, p_value text)` | `admin.settings.manage` | Lưu ngưỡng đã kiểm tra miền giá trị |
| `admin_approval_rules_list(p_org_id, p_property_id)` | `admin.approval_rules.manage` | Danh sách quy tắc theo phạm vi |
| `admin_approval_approvers_list(p_org_id, p_property_id)` | `admin.approval_rules.manage` | Chỉ trả vai trò hoạt động và người dùng thuộc tổ chức |
| `admin_approval_rule_save(p_rule jsonb)` / `admin_approval_rule_delete(p_rule_id)` | `admin.approval_rules.manage` | Mỗi bước có đúng một vai trò hoặc người duyệt; vai trò phải có quyền cần duyệt; khi chuyển phạm vi phải có quyền ở cả phạm vi hiện tại và đích |
| `admin_alert_rules_list(p_org_id, p_property_id)` | `admin.alert_rules.manage` | Danh sách quy tắc theo phạm vi |
| `admin_alert_rule_save(p_rule jsonb)` / `admin_alert_rule_delete(p_rule_id)` | `admin.alert_rules.manage` | Ngưỡng là JSON object; kênh hợp lệ: `app`, `email`, `webpush`, `zalo`; khi chuyển phạm vi phải có quyền ở cả phạm vi hiện tại và đích |

Khởi tạo production trước khi có quản trị viên là ngoại lệ vận hành một lần: `bootstrap_initial_org(...)` chỉ được gọi từ Edge Function bằng `service_role`, chỉ chạy khi chưa có tổ chức, và tạo hai tài khoản `sys_admin` cùng một tài khoản kiểm thử bị giới hạn ở khách sạn đầu tiên. Tài khoản kiểm thử không nhận quyền quản trị hoặc quyền `critical`. Sau bootstrap, tạo và quản lý người dùng theo các RPC quản trị ở trên; không cấp `service_role` cho client.

## 11. Mã lỗi (UI dịch trong `errors.vi.ts`)

| Mã | Nghĩa |
|---|---|
| `ERR_FORBIDDEN:<ma.quyen>` | Không có quyền (kèm mã quyền thiếu để UI báo rõ) |
| `ERR_CONFIG_INVALID` | Cấu hình sai định dạng hoặc ngoài giới hạn |
| `ERR_CONFIG_SCOPE` | Phạm vi cấu hình không thuộc tổ chức |
| `ERR_CONFIG_ITEM_GROUP` | Nhóm hàng không tồn tại hoặc không thuộc tổ chức của quy tắc duyệt |
| `ERR_CONFIG_APPROVER` | Vai trò/người duyệt không hợp lệ hoặc thiếu quyền |
| `ERR_SELF_GRANT` | Không được tự thu hồi vai trò / tự khóa tài khoản của chính mình (tự CẤP đã được phép từ admin-relax 10/11/2026) |
| `ERR_LAST_ADMIN` | Phải còn ít nhất 2 người quản trị |
| `ERR_SYSTEM_ROLE` | Không ngừng dùng vai trò hệ thống (sửa/sao chép/cấp quyền cho `sys_admin` đã được phép từ admin-relax 10/11/2026) |
| `ERR_SOD_<RULE>` | Vi phạm tách biệt nhiệm vụ (mã quy tắc ở `04-SECURITY-RLS.md`) |
| `ERR_IMMUTABLE_LEDGER` | Cố sửa/xóa sổ cái |
| `ERR_DOC_POSTED` | Chứng từ đã ghi sổ |
| `ERR_INVALID_STATUS` | Sai trạng thái cho thao tác |
| `ERR_NEGATIVE_STOCK` | Không đủ tồn |
| `ERR_PERIOD_CLOSED` / `ERR_DAY_LOCKED` | Kỳ/ngày đã khóa |
| `ERR_COUNT_FREEZE` | Kho đang kiểm kê |
| `ERR_COUNT_NOT_LOCKED` | Kỳ chưa đóng được vì có kho chưa có đợt kiểm kê tháng ở trạng thái `locked`/`adjusted` |
| `ERR_COUNT_ALREADY_OPEN` | Đã có đợt kiểm kê tháng đang mở cho kho này |
| `ERR_COUNT_INCOMPLETE` | Có dòng chưa đủ 2 lượt đếm khi nộp đợt |
| `ERR_PO_UNRESOLVED` | Còn PO `partially_received` quá hạn >30 ngày, kỳ chưa đóng được |
| `ERR_ADVANCE_OVERDUE` | Còn tạm ứng `overdue`, kỳ chưa đóng được |
| `ERR_SOD_COUNT_INDEPENDENT` | Đội đếm kiểm kê tháng không có người độc lập (không đếm ở ca) |
| `ERR_REASON_CODE_INVALID` | Mã lý do chênh lệch không nằm trong danh sách chuẩn |
| `ERR_PERIOD_ALREADY_CLOSED` | Kỳ đã đóng rồi |
| `ERR_DAY_LOCKED` | Ngày đã khóa (theo kho) |
| `ERR_LOCK_NOT_FOUND` | Không tìm thấy bản ghi khóa ngày |
| `ERR_OVER_CEILING_NO_REASON` | Vượt giá trần chưa có lý do |
| `ERR_PHOTO_REQUIRED` | Thiếu ảnh bắt buộc |
| `ERR_PIN_INVALID` | Sai PIN |
| `ERR_INVALID_PIN` | Mã PIN mới không đúng định dạng 4–6 chữ số |
| `ERR_REASON_REQUIRED` | Thao tác quản trị thiếu lý do bắt buộc |
| `ERR_ADVANCE_OVERDUE_BLOCK` | Có tạm ứng quá hạn, không được ứng mới |
| `ERR_TEMP_ITEM_EXPIRED` | Mã tạm quá 72h |
| `ERR_POS_IMPORT_REQUIRED` | Chưa tải file POS của ca |
| `ERR_SERVICE_NOT_ACCEPTED` | Kỳ dịch vụ chưa nghiệm thu |
| `ERR_UOM_UNKNOWN` | Đơn vị chưa khai báo quy đổi |

| `ERR_SUPPLIER_NOT_FOUND` | Không tìm thấy nhà cung cấp (scorecard NCC) |
| `ERR_QUOTE_NOT_FOUND` | Không tìm thấy báo giá |
| `ERR_QUOTE_LOCKED` | Báo giá đã chọn/đã rút hoặc không phải hôm nay |
| `ERR_QUOTE_NOT_OWNER` | Sửa giá báo giá do người khác nhập |
| `ERR_QUOTE_MIN_SUPPLIERS` | Chọn báo giá khi chưa đủ 3 NCC mà thiếu lý do |
| `ERR_QUOTE_ALREADY_SELECTED` | Mặt hàng hôm nay đã có báo giá được chọn |
| `ERR_SOD_QUOTE_SELECT` | Người nhập báo giá không được tự chọn báo giá đó |

## Trạng thái phòng (Q308, M-09)

| RPC | Tham số | Trả về |
|---|---|---|
| `room_status_set` | `p_room uuid, p_status text, p_reason text default null` | `{ ok, id, from, to }` — quyền theo bước chuyển (`room.status.update/mark_dirty/inspect/oos`); Hỏng cần lý do ≥ 5 ký tự; SoD `SOD_ROOM_INSPECT` |
| `room_status_board` | `p_property uuid` | `{ ok, counts, rooms:[{id, room_no, floor, room_type, status, status_at, status_by_name, reason, next[]}] }` — cần `room.status.view` |
| `room_status_history` | `p_room uuid, p_limit int default 20` | `{ ok, events:[{from, to, reason, by_name, at}] }` |

Mã lỗi: `ERR_FORBIDDEN:<quyền>`, `ERR_INVALID_VALUE`, `ERR_INVALID_STATUS`, `ERR_ROOM_NOT_FOUND`, `ERR_SOD_ROOM_INSPECT`. Đặc tả: `docs/modules/M07b-room-status.md`.

## Cân rượu quầy bar (Q310, M-08)

| RPC | Tham số | Trả về |
|---|---|---|
| `spirit_weigh_open` | `p_property, p_warehouse` | `{ ok, id }` — mở/trả phiên hôm nay (`spirit.weigh.perform`) |
| `spirit_weigh_today` | `p_property, p_warehouse` | `{ ok, session, items[] }` — tối thiểu, **mù** (không số sổ/lệch) |
| `spirit_weigh_save_line` | `p_session, p_item, p_sealed int, p_open_weights numeric[]` | `{ ok }` — gram từ vỏ đến đầy +5% |
| `spirit_weigh_submit` | `p_session` | `{ ok, status:'recount'\|'submitted', recount_items[] }` — cân lại đúng 1 lần, cảnh báo `SPIRIT_VARIANCE` |
| `spirit_weigh_review_list` | `p_property, p_from, p_to` | `{ ok, sessions[] }` (`spirit.weigh.review`) |
| `spirit_weigh_review_get` | `p_session` | `{ ok, session, lines[] }` đầy đủ số liệu lệch |
| `spirit_weigh_void` | `p_session, p_reason` | `{ ok }` — lý do ≥ 5 ký tự |

Mã lỗi: `ERR_FORBIDDEN:<quyền>` (42501), `ERR_INVALID_VALUE`, `ERR_INVALID_STATUS`, `ERR_SPIRIT_NOT_FOUND`, `ERR_SPIRIT_INCOMPLETE`. Đặc tả: `docs/modules/M06b-bar-spirit-weighing.md`.

## Tặng món (comp, Q314)

| RPC | Tham số | Trả về |
|---|---|---|
| `comp_request` | `p_property, p_recipe, p_qty, p_reason_code, p_note default null, p_date default null` | `{ ok, id }` — cần `restaurant.comp.request`; ngày hôm nay hoặc lùi ≤ 2 ngày; lý do `other` cần ghi chú ≥ 5 ký tự |
| `comp_decide` | `p_comp, p_approve boolean, p_note default null` | `{ ok, status }` — cần `restaurant.comp.approve`; SoD `SOD_COMP_APPROVE`; từ chối cần ghi chú ≥ 5 ký tự |
| `comp_cancel` | `p_comp` | `{ ok }` — người ghi, khi còn `pending` |
| `comp_list` | `p_property, p_from, p_to, p_status default null` | `{ ok, totals, comps[] }` |

Mã lỗi: `ERR_FORBIDDEN:<quyền>` (42501), `ERR_INVALID_VALUE`, `ERR_INVALID_STATUS`, `ERR_COMP_NOT_FOUND`, `ERR_SOD_COMP_APPROVE`. Đặc tả: `docs/modules/M06c-comps.md`. `spirit_weigh_submit` cộng comp đã duyệt vào lý thuyết.

## Chỉ số điện – nước (Q316)

| RPC | Tham số | Trả về |
|---|---|---|
| `meter_save` | `p_property, p_id default null, p_code, p_name, p_utility, p_location, p_multiplier, p_active` | `{ ok, id }` — `meter.manage` |
| `meter_list` | `p_property` | `{ ok, meters[] }` kèm chỉ số gần nhất — `meter.read/view/manage` |
| `meter_record` | `p_meter, p_slot ('morning'\|'evening'), p_reading, p_is_reset default false, p_reason default null` | `{ ok, id, spike }` — `meter.read`; chỉ ngày hôm nay; cảnh báo `WATER_NIGHT_SPIKE` khi chỉ số sáng làm đêm vọt |
| `meter_void` | `p_reading, p_reason` | `{ ok }` — `meter.manage`; chỉ chỉ số hiệu lực mới nhất |
| `meter_usage` | `p_property, p_from, p_to` | `{ ok, meters[{days[{day_usage, night_usage, total, rooms_sold, per_room, night_avg7, spike}]}] }` — `meter.view` |

Mã lỗi: `ERR_FORBIDDEN:<quyền>` (42501), `ERR_INVALID_VALUE`, `ERR_INVALID_STATUS`, `ERR_METER_NOT_FOUND`, `ERR_METER_READING_LOWER`, `ERR_METER_DUPLICATE_SLOT`. Đặc tả: `docs/modules/M10-utility-meters.md`.

## Lịch thanh toán (Q318)

| RPC | Tham số | Trả về |
|---|---|---|
| `payment_schedule` | `p_property, p_weeks default 8 (1–26)` | `{ ok, as_of, weeks, summary:{total_open, overdue, due_7d, due_30d, requested, unrequested, service_forecast}, buckets:[{key, from, to, total, suppliers[]}], requests[], service[] }` — chỉ đọc, cần `ap.view` |

Mã lỗi: `ERR_FORBIDDEN:ap.view` (42501), `ERR_INVALID_VALUE`. Nguồn: `ap_ledger` (phân bổ thanh toán FIFO theo hạn như `export_payables`), `payment_requests` (`submitted`/`approved`), `service_schedules` chưa lập hóa đơn. Đặc tả: `docs/modules/M09b-payment-schedule.md`.

## Bảo trì — phiếu sửa chữa (Q320)

| RPC | Tham số | Trả về / quyền |
|---|---|---|
| `maintenance_report` | `p_property, p_title, p_description, p_location_kind ('room'\|'area'), p_room, p_area, p_priority` | `{ ok, id, doc_no }` — `maintenance.report`; ưu tiên `urgent` sinh cảnh báo `MAINTENANCE_URGENT` |
| `maintenance_claim` | `p_ticket` | `maintenance.work`; chỉ phiếu `open` chưa có người nhận |
| `maintenance_assign` | `p_ticket, p_user` | `maintenance.manage`; người nhận phải có `maintenance.work` |
| `maintenance_complete` | `p_ticket, p_note` | người nhận (`maintenance.work`) hoặc `maintenance.manage`; ghi chú ≥ 5 ký tự |
| `maintenance_close` | `p_ticket, p_note` | `maintenance.manage` hoặc người báo; SoD `SOD_MAINT_CLOSE` (người đóng ≠ người đánh dấu xong) |
| `maintenance_reopen` | `p_ticket, p_reason` | `maintenance.manage` hoặc người báo; `done → in_progress` |
| `maintenance_cancel` | `p_ticket, p_reason` | `maintenance.manage`, hoặc người báo khi `open` |
| `maintenance_list` / `maintenance_get` / `maintenance_assignees` | — | xem phiếu / chi tiết + sự kiện / người nhận được |

Mã lỗi: `ERR_FORBIDDEN:<quyền>` (42501), `ERR_INVALID_VALUE`, `ERR_INVALID_STATUS`, `ERR_MAINT_NOT_FOUND`, `ERR_SOD_MAINT_CLOSE`. Đặc tả: `docs/modules/M11-maintenance.md`.

## Đồ vải giặt (Q322)

| RPC | Tham số | Trả về / quyền |
|---|---|---|
| `linen_form_options` | `p_property` | `{ ok, items }` — `linen.send`; mặt hàng nhóm `linen` đang hoạt động |
| `linen_send` | `p_property, p_laundry, p_note, p_lines [{item_id, qty}]` | `{ ok, id, doc_no }` (`LND-…`) — `linen.send`; 1–50 dòng, không trùng mặt hàng, số lượng > 0 |
| `linen_receive` | `p_batch, p_lines [{item_id, good, damaged}]` | `{ ok, id, has_variance }` — `linen.receive`; **đếm mù**, phải phủ đủ mọi dòng; thiếu = gửi − đạt − hỏng do Postgres tính; SoD `SOD_LINEN_RECEIVE`; thiếu ≥ 3% cảnh báo `LINEN_LOSS` vàng, ≥ 10% đỏ |
| `linen_cancel` | `p_batch, p_reason` | `linen.manage`, hoặc người gửi (`linen.send`); chỉ phiếu `sent`; lý do ≥ 5 ký tự |
| `linen_list` / `linen_get` | — | Người chỉ có `linen.receive` **không thấy số đã gửi** cho tới khi phiếu `received` |
| `linen_summary` | `p_property, p_from, p_to` | hao hụt theo mặt hàng (phiếu đã nhận); `linen.send`/`manage`/`view` |

Mã lỗi: `ERR_FORBIDDEN:<quyền>` (42501), `ERR_INVALID_VALUE`, `ERR_INVALID_STATUS`, `ERR_ITEM_NOT_FOUND`, `ERR_LINEN_NOT_FOUND`, `ERR_LINEN_OVER` (đạt + hỏng > đã gửi), `ERR_SOD_LINEN_RECEIVE`. Đặc tả: `docs/modules/M07c-linen-laundry.md`.

## AvT hằng ngày (Q334)

| RPC | Tham số | Trả về / quyền |
|---|---|---|
| `avt_daily` | `p_property, p_date` (mặc định hôm qua) | `avt.view`: `{ ok, date, rows, totals{loss_value, gain_value, net_value, over_count, unknown_cost_count, lines} }` |
| `breakdown_items` | `p_property` | `breakdown.record` hoặc xem: `{ ok, items[{item_id, code, name, uom}] }` (không lộ chuẩn yield) |
| `breakdown_create` | `p_property, p_warehouse, p_raw_item, p_raw_qty, p_lines[{item_id, qty}], p_note` | `breakdown.record`: tạo biên bản `submitted`, chặn tổng thành phẩm > thô (`ERR_BREAKDOWN_MASS_EXCEEDED`), khác đơn vị (`ERR_BREAKDOWN_UOM`); trả `{ ok, id, doc_no, loss_qty }` |
| `garbage_record` | `p_property, p_date, p_category, p_weight_kg, p_fee, p_collector, p_note` | `garbage.record`: ghi một dòng (loại `food|recyclable|general|hazardous|other`, kg > 0, phí ≥ 0; ngày không tương lai, lùi tối đa 7 ngày) → `{ ok, id }` |
| `garbage_void` | `p_property, p_id, p_reason` | người ghi hủy dòng của mình trong ngày ghi, hoặc `garbage.manage` hủy dòng bất kỳ; lý do ≥ 3 ký tự; dòng hủy giữ lại, không tính vào tổng |
| `garbage_list` | `p_property, p_from, p_to` | `garbage.view` thấy tất cả; chỉ `garbage.record` thấy dòng của mình; trả `can_record, can_see_all, can_void_any, rows[]` |
| `garbage_report` | `p_property, p_from, p_to` | `garbage.view`: theo loại, theo ngày, tổng kg/phí, kg và phí trên đêm phòng bán, so kỳ liền trước cùng độ dài |
| `laundry_record` | `p_property, p_date, p_load_type, p_weight_kg, p_cycles, p_chemical_cost, p_energy_cost, p_note` | `laundry.record`: ghi một mẻ giặt nội bộ (loại `room_linen|fnb_linen|spa_pool|uniform|other`, kg > 0, lượt 1–99, chi phí ≥ 0; ngày không tương lai, lùi tối đa 7 ngày) → `{ ok, id }` |
| `laundry_void` | `p_property, p_id, p_reason` | người ghi hủy mẻ của mình trong ngày ghi, hoặc `laundry.manage` hủy mẻ bất kỳ; lý do ≥ 3 ký tự; mẻ hủy giữ lại, không tính vào tổng |
| `laundry_list` | `p_property, p_from, p_to` | `laundry.view` thấy tất cả; chỉ `laundry.record` thấy mẻ của mình |
| `laundry_report` | `p_property, p_from, p_to, p_external_price` | `laundry.view`: theo loại, theo ngày, kg, chi phí (hóa chất + năng lượng), giá/kg, kg và chi phí trên đêm phòng bán, so kỳ liền trước; có `p_external_price` thì trả `external_cost` và `saving_vs_external` |
| `uniform_issue` | `p_property, p_employee_code, p_employee_name, p_department, p_item_name, p_size, p_qty, p_unit_value, p_date, p_note` | `uniform.issue`: cấp đồng phục (mã NV chuẩn hóa chữ hoa; SL 1–20; ngày không tương lai, lùi tối đa 7 ngày) → `{ ok, id }` |
| `uniform_return` | `p_property, p_id, p_note` | `uniform.issue`: ghi nhận trả lại (`issued → returned`) |
| `uniform_mark_lost` | `p_property, p_id, p_deduction, p_reason` | `uniform.manage`: `issued → lost`, khoản trừ ≤ SL × giá trị (`ERR_UNIFORM_DEDUCTION_OVER`), lý do bắt buộc |
| `uniform_void` | `p_property, p_id, p_reason` | người cấp hủy phiếu của mình trong ngày cấp, hoặc `uniform.manage`; lý do ≥ 3 ký tự |
| `uniform_list` / `uniform_report` | `p_property, p_status, p_search` / `p_property, p_from, p_to` | `uniform.view` thấy tất cả, chỉ `uniform.issue` thấy phiếu của mình / báo cáo đang giữ theo nhân viên và mất trong kỳ (cần `uniform.view`) |
| `mrp_plan` | `p_property, p_days (1–30), p_safety_pct (0–100)` | `mrp.view`, chỉ ĐỌC: nhu cầu nguyên liệu từ tiệc confirmed/in_progress + buffet planned/open + trung bình bán lẻ 28 ngày; trừ tồn khả dụng (kho main/outlet/transit, bỏ lô hết hạn) và đơn mua chưa nhận (approved/sent/partially_received); trả `items[need, safety, on_hand, expired, incoming, shortfall, est_value]`, `recipes`, `recipes_without_version`, `unconvertible`, `tentative_banquets`, `est_shortfall_value` |
| `GET /api/export/mgmt/{mrp,usali,chain,garbage,laundry,uniform,interco,interco-margin}` (route, Q352/Q353/Q376) | mrp: `property, days, safety`; usali: `property, month`; chain: `from, to`; garbage, laundry, interco, interco-margin: `property, from, to`; uniform: `property, status, q` | xuất .xlsx bằng phiên người dùng, quyền do RPC tương ứng (`mrp_plan`, `usali_report`, `chain_compare`) kiểm; 400/401/403/404; không ghi `export_batches` |
| `interco_save_draft` | `p_transfer {id?, from_warehouse_id, to_warehouse_id, note, lines[{item_id, qty_stock, lot_id?}]}` | `interco.send` tại kho gửi: nháp điều chuyển liên khách sạn (cùng tổ chức, KHÁC pháp nhân; hàng theo lô bắt buộc chọn lô) → `{ ok, id, doc_no }`; lỗi `ERR_INTERCO_SAME_ENTITY`, `ERR_INTERCO_OTHER_ORG` |
| `price_compare` | `p_from, p_to` | đối chiếu giá nhập từng mặt hàng giữa các khách sạn (chỉ đọc, ≤ 366 ngày): chỉ khách sạn người gọi có CẢ `chain.compare.view` và `stock.view_value`; giá = bình quân gia quyền dòng nhập `receipt` theo đơn vị kho; trả `properties`, `rows[{min_price, max_price, spread_pct, cheapest_property_id, cells}]`; không có khách sạn nào thỏa → `ERR_FORBIDDEN:chain.compare.view` (Q375) |
| `interco_margin_report` | `p_property, p_from, p_to` | lãi/lỗ chuyển nội bộ của pháp nhân gửi (cần `interco.view`, ≤ 366 ngày): `pairs` theo pháp nhân nhận và `docs` theo phiếu — doanh thu = Σ thực nhận × giá chuyển, giá vốn = Σ thực nhận × giá vốn chốt lúc gửi, ghi nhận theo ngày nhận; chỉ đọc (Q374) |
| `interco_submit` / `interco_approve` / `interco_reject` | `p_id` / `p_id` / `p_id, p_reason` | gửi duyệt (giá trị ước tính ≥ 5.000.000 đ → `pending_approval`, ngược lại `approved`); duyệt cần `interco.approve`, người duyệt ≠ người lập (`ERR_SOD_INTERCO_SEND`); từ chối → về nháp; `interco_submit` chốt `markup_pct` từ khóa cấu hình `interco_markup_pct` (Q373) và trả `markup_pct` |
| `interco_send` | `p_id` | `interco.send`: xuất khỏi kho gửi sang kho trung chuyển của KS đi (hàng vẫn thuộc pháp nhân đi); chốt `unit_cost` = giá vốn bình quân, `unit_price` = giá chuyển |
| `interco_receive` | `p_id, p_lines[{line_id, qty_received}], p_client_uuid?` (cùng khóa gửi lại → `duplicate: true`) | `interco.receive` tại KS nhận, nhận MÙ, phải đủ mọi dòng, ≤ số gửi (`ERR_INTERCO_OVER_RECEIVED`): pháp nhân đi ghi `interco_out`, pháp nhân nhận ghi `interco_in` theo giá chuyển (tạo lô tương ứng), sinh `interco_ledger` (phải thu/phải trả, hạn 30 ngày); thiếu → `short_pending` |
| `interco_close_short` / `interco_cancel` | `p_id, p_reason` | `interco.close`: phần thiếu về kho đi; hủy phiếu chưa gửi |
| `interco_get` / `interco_list` / `interco_destinations` / `interco_stock` / `interco_ledger_report` | xem mã nguồn | `interco_get` che số lượng gửi, giá vốn, giá chuyển với bên nhận thuần cho đến khi nhận xong; `interco_ledger_report` cần `interco.view`; Q360 thêm cột đã thu/đã trả/còn phải thu/còn phải trả và `GET /api/export/mgmt/interco` |
| `interco_settle_create` / `interco_settle_confirm` / `interco_settle_reject` / `interco_settle_list` | `p_property, p_counterparty, p_amount, p_paid_date, p_reference, p_note` / `p_property, p_id` / `p_property, p_id, p_reason` / `p_property` | `interco.settle` (Q360): bên TRẢ ghi nhận đã chuyển khoản (≤ số còn phải trả, `ERR_INTERCO_SETTLE_OVER`), bên THU xác nhận (người xác nhận ≠ người ghi nhận, `ERR_SOD_INTERCO_SETTLE`) → ghi sổ `paid`/`collected`; hệ thống không chuyển tiền |
| `ops_interco_alert_scan` | `p_property, p_date` | quét định kỳ (trong `ops_alerts_scan_all`): phiếu `in_transit` quá 3 ngày → cảnh báo `INTERCO_STALE` (vàng, 1/phiếu); quyền nhận `alert.receive.interco_stale` |
| `central_pending` | `p_property` (khách sạn neo quyền) | `central.purchase`: dòng đề nghị mua loại `stock` đã duyệt còn số lượng chưa chuyển, ở MỌI khách sạn cùng tổ chức mà người gọi có `central.purchase` + `po.create` (Q361) |
| `central_po_create` | `p_anchor, p_pr_line_ids[] (≤ 200), p_supplier, p_channel` | `central.purchase` ở mỗi khách sạn có dòng được chọn: gọi `po_create_from_pr` cho từng khách sạn → MỘT đơn mua NHÁP mỗi khách sạn, cùng nhà cung cấp/kênh, tất cả hoặc không gì; lỗi `ERR_INVALID_STATUS` (dòng chưa duyệt/đã chuyển/NCC khác tổ chức), `ERR_FORBIDDEN:central.purchase` |
| `price_tiers_set` | `p_property, p_line_id, p_tiers[{min_qty, unit_price}]` | `price.agreement.manage`; thay toàn bộ bậc giá của một dòng hợp đồng khung (tối đa 10 bậc; giá thấp hơn giá dòng và giảm dần khi `min_qty` tăng). Kênh `contract` của `central_po_create` áp bậc cao nhất đạt được theo TỔNG số lượng cả chuỗi (Q372); trả thêm `tier_lines`. |
| `usali_allocation_list` | `p_property` | `report.view.rpt_opex`: `{ ok, editable, departments[], sources[{source_department, targets[{target_department, pct}]}] }` |
| `usali_allocation_save` | `p_property, p_source, p_lines[{target_department, pct}]` | `usali.allocation.manage`: thay toàn bộ quy tắc của một bộ phận nguồn (rỗng = xóa); lỗi `ERR_USALI_ALLOCATION_OVER_100` (tổng > 100%), `ERR_USALI_DEPARTMENT_UNKNOWN`, `ERR_USALI_ALLOCATION_CHAIN` (chỉ một cấp), `ERR_INVALID_VALUE` (trùng/0/tự phân bổ) |
| `usali_report` | `p_property, p_month` (YYYY-MM, mặc định tháng này) | `report.view.rpt_opex`: `{ ok, month, prev_month, rooms_sold, rows[{department, total_cost, share_pct, prev_cost, change_pct, cpor, categories[{name,total_cost}]}], totals }`; tháng sai định dạng → `ERR_INVALID_VALUE` |
| `chain_compare` | `p_from, p_to` | `chain.compare.view` kiểm từng khách sạn (chỉ trả khách sạn có quyền; không có → `ERR_FORBIDDEN`; khoảng > 366 ngày hoặc đảo ngày → `ERR_INVALID_VALUE`): `{ ok, from, to, rows[{property_id, code, name, occupancy_pct, rooms_sold, fnb_revenue, fnb_cost_pct, fnb_est_actual_pct, avt_net, purchase, purchase_per_room_sold, waste, waste_pct_of_fnb, red_alerts_unacked, ...}], totals }` |
| `breakdown_approve` | `p_property, p_id, p_note` | `breakdown.approve`, SoD `SOD_YIELD`: ghi sổ `production_out` thô + `production_in` thành phẩm (giá vốn thô chia theo khối lượng thành phẩm), cảnh báo `BREAKDOWN_YIELD_LOW`; trả `{ ok, actual_pct, std_pct, alert, unit_cost }` |
| `breakdown_reject` / `breakdown_reverse` | `p_property, p_id, p_reason` | `breakdown.approve`: từ chối biên bản chờ duyệt / đảo biên bản đã ghi sổ (bút toán đảo) |
| `breakdown_list` / `breakdown_get` | `p_property, p_from, p_to, p_status` / `p_property, p_id` | người xem thấy tất cả + chênh lệch so với chuẩn; người lập chỉ thấy biên bản của mình, không thấy chuẩn |
| `breakdown_standard_list` / `breakdown_standard_save` | `p_property` / `p_property, p_raw_item, p_tolerance, p_lines[{output_item_id, yield_pct}]` | xem / `breakdown.standard.manage`: thay toàn bộ chuẩn của một nguyên liệu thô (tổng ≤ 100%, cùng đơn vị) |
| `breakdown_report` | `p_property, p_from, p_to` | `breakdown.view`: theo nguyên liệu thô — yield thực tế, chuẩn, chênh lệch điểm %, giá trị hao hụt |
| `production_items` | `p_property` | `production.record` hoặc xem: `{ ok, items[{item_id, code, name, uom}] }` (không lộ định mức) |
| `production_create` | `p_property, p_warehouse, p_output_item, p_output_qty, p_lines[{item_id, qty}], p_note` | `production.record`: tạo phiếu `submitted` (nguyên liệu không trùng nhau, không trùng thành phẩm); trả `{ ok, id, doc_no }` |
| `production_approve` | `p_property, p_id, p_note` | `production.approve`, SoD `SOD_PRODUCTION`: ghi sổ `production_out` từng nguyên liệu (giá bình quân) + `production_in` thành phẩm (giá = tổng giá trị nguyên liệu ÷ số lượng), cảnh báo `PRODUCTION_OVERUSE`; trả `{ ok, input_value, unit_cost, expected_value, alert }` |
| `production_reject` / `production_reverse` | `p_property, p_id, p_reason` | `production.approve`: từ chối phiếu chờ duyệt / đảo phiếu đã ghi sổ (bút toán đảo thành phẩm trước) |
| `production_list` / `production_get` | `p_property, p_from, p_to, p_status` / `p_property, p_id` | người xem thấy tất cả + giá trị/giá vốn + chênh lệch so với định mức; người lập chỉ thấy phiếu của mình, không thấy giá trị và định mức |
| `production_standard_list` / `production_standard_save` | `p_property` / `p_property, p_output_item, p_tolerance, p_lines[{input_item_id, qty_per_unit}]` | xem / `production.standard.manage`: thay toàn bộ định mức của một thành phẩm (rỗng = xóa) |
| `production_report` | `p_property, p_from, p_to` | `production.view`: theo thành phẩm — giá thành thực tế/đơn vị, giá thành theo định mức hiện hành, chênh lệch % |
| `avt_trend` | `p_property, p_days` (1–60) | `avt.view`: `{ ok, days[{date, loss_value, gain_value, net_value, over_count, lines}] }` |

Mã lỗi: `ERR_FORBIDDEN:avt.view` (42501), `ERR_INVALID_VALUE`.

## Đồ vải: par + đếm tồn (Q331)

| RPC | Tham số | Trả về / quyền |
|---|---|---|
| `linen_par_list` | `p_property` | xem báo cáo (`linen.manage/view/send`, `linen.par.manage`): `{ ok, editable, items }` |
| `linen_par_save` | `p_property, p_lines [{item_id, par_qty\|null}]` | `linen.par.manage`: `{ ok, saved, deleted }` |
| `linen_count_form` | `p_property` | `linen.count`: `{ ok, done_today, items }` — mù, không par/số cũ |
| `linen_count_submit` | `p_property, p_lines [{item_id, qty}], p_note` | `linen.count`: `{ ok, id, lines }`; 1 lần/ngày |
| `linen_count_void` | `p_count, p_reason` | `linen.manage`: `{ ok, id }`; lý do ≥ 5 ký tự |
| `linen_stock_report` | `p_property` | xem báo cáo: `{ ok, last_count_date, last_count_id, can_void, items }` |

Mã lỗi: `ERR_FORBIDDEN:<quyền>` (42501), `ERR_INVALID_VALUE`, `ERR_INVALID_STATUS`, `ERR_ITEM_NOT_FOUND`, `ERR_LINEN_COUNT_EXISTS`.

## Ngân sách chi phí (Q330)

| RPC | Tham số | Trả về / quyền |
|---|---|---|
| `budget_get` | `p_property, p_month 'YYYY-MM'` | `budget.manage`/`budget.view`: `{ ok, month, editable, is_current_month, rows, categories, totals }` — thực tế lấy từ `RPT_OPEX` |
| `budget_save` | `p_property, p_month, p_lines [{expense_category_id, amount\|null}]` | `budget.manage`: `{ ok, saved, deleted }`; chỉ từ tháng hiện tại, tối đa +12 tháng |
| `budget_copy` | `p_property, p_from, p_to` | `budget.manage`: `{ ok, copied }`; chỉ điền khoản mục chưa có |

Mã lỗi: `ERR_FORBIDDEN:<quyền>` (42501), `ERR_INVALID_VALUE`, `ERR_BUDGET_LOCKED`.

## Phân phòng buồng phòng (Q328)

| RPC | Tham số | Trả về / quyền |
|---|---|---|
| `hk_assign_board` | `p_property, p_date` | `hk.assign.manage`: `{ ok, date, today, editable, attendants, rooms }` |
| `hk_assign_save` | `p_property, p_date, p_lines [{room_id, attendant_id\|null}]` | `hk.assign.manage`: `{ ok, assigned, cleared }`; chỉ hôm nay/ngày mai |
| `hk_my_rooms` | `p_property, p_date default hôm nay` | `room.status.update`: phòng được giao cho người gọi |
| `hk_assign_reconcile` | `p_property, p_date` | `hk.assign.manage`/`hk.assign.view`: `{ ok, date, rows, unassigned_cleaned, cleaned_by_other }` |

Mã lỗi: `ERR_FORBIDDEN:<quyền>` (42501), `ERR_INVALID_VALUE`, `ERR_ROOM_NOT_FOUND`, `ERR_HK_ATTENDANT_INVALID`.

## FEFO + hạn dùng (Q326)

| RPC | Tham số | Trả về / quyền |
|---|---|---|
| `stock_expiry_report` | `p_property_id, p_days default 30 (1–365), p_warehouse_id default null` | `stock.view_qty`: `{ ok, days, today, expired_count, near_count, rows }` — lô tồn > 0, có hạn, hạn ≤ hôm nay + N; `is_next` = lô FEFO tiếp theo của kho + mặt hàng |
| `stock_fefo_suggest` | `p_property_id, p_warehouse_id, p_item_id, p_qty` | `stock.view_qty`: `{ ok, requested, suggested, shortage, expired_qty, unlotted_qty, lines }` — hạn sớm trước, lô chưa ghi hạn cuối, bỏ lô quá hạn |

Mã lỗi: `ERR_FORBIDDEN:stock.view_qty` (42501), `ERR_INVALID_VALUE`.

## Buffet theo mẻ (Q325)

| RPC | Tham số | Trả về / quyền |
|---|---|---|
| `buffet_batch_record` | `p_property_id, p_session_id, p_recipe_id, p_portions numeric (null = số phần/mẻ của món), p_note` | `{ ok, id, portions }` — `restaurant.buffet.manage`; phiên `planned`/`open` (mẻ đầu đổi `planned` → `open`); món phải thuộc thực đơn phiên |
| `buffet_batch_void` | `p_property_id, p_batch_id, p_reason` | `{ ok, id }` — `restaurant.buffet.manage`; lý do bắt buộc; chỉ khi phiên chưa đóng |
| `buffet_leftover_save` | `p_property_id, p_session_id, p_lines jsonb [{recipe_id, leftover_portions, note}]` | `{ ok, lines }` — `restaurant.buffet.manage`; upsert theo món; không vượt phần đã nấu; không khi phiên đã hủy |
| `buffet_session_batches_get` | `p_property_id, p_session_id` | `restaurant.view`: từng món (đã nấu, mẻ, thừa, ăn hết, giá vốn), danh sách mẻ, tổng giá vốn/bỏ phí/mỗi khách |

Mã lỗi: `ERR_FORBIDDEN:<quyền>` (42501), `ERR_INVALID_VALUE`, `ERR_INVALID_STATUS`, `ERR_BUFFET_DISH_NOT_IN_SESSION`, `ERR_BUFFET_LEFTOVER_OVER`.

## Kiểm kê cuối ngày Key Items (Q324)

| RPC | Tham số | Trả về / quyền |
|---|---|---|
| `keyitem_count_open` | `p_property, p_warehouse` | `{ ok, id }` — `keycount.perform`; kho `outlet`; tạo hoặc trả phiếu hôm nay, chốt danh sách đếm (Key Items + ≤ 3 mã ngẫu nhiên); phiếu đã nộp → `ERR_INVALID_STATUS` |
| `keyitem_count_today` | `p_property, p_warehouse` | cho người đếm: `{ session, items:[{id,code,name,uom,counted_qty,needs_recount,needs_reason,reason_code}] }` (không số sổ/lý thuyết/lệch) |
| `keyitem_count_save_line` | `p_session, p_item, p_qty numeric` | `{ ok }`; khi `recount` chỉ dòng bị đánh dấu |
| `keyitem_count_set_reason` | `p_session, p_item, p_reason, p_note` | `{ ok }`; chỉ khi `need_reason` và dòng đang lệch |
| `keyitem_count_submit` | `p_session` | `{ ok, status: 'recount'\|'need_reason'\|'submitted', over_items }` |
| `keyitem_count_review_list` / `_review_get` / `_void` | — | `keycount.review`: danh sách / dòng đầy đủ (đầu kỳ, nhập, thực dùng, lý thuyết, lệch, lý do) / hủy phiếu |

Mã lỗi: `ERR_FORBIDDEN:<quyền>` (42501), `ERR_INVALID_VALUE`, `ERR_INVALID_STATUS`, `ERR_KEYCOUNT_NOT_FOUND`, `ERR_KEYCOUNT_NO_ITEMS`, `ERR_KEYCOUNT_INCOMPLETE`, `ERR_KEYCOUNT_REASON_REQUIRED`. Đặc tả: `docs/modules/M06d-keyitem-count.md`.
