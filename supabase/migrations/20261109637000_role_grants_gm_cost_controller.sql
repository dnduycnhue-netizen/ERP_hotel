-- ============================================================================
-- Q357 — Cấp quyền theo quyết định của Duy (07/12/2026), sau báo cáo Muse kiểm live Wave-2:
--   * gm và cost_controller: stock.view_value  → xem giá nhập, giá trị tồn, trang Biến động giá nhập (Q335).
--   * cost_controller: restaurant.view         → tab Bếp, Menu Engineering, Flash cost, Tặng món...
--   * cost_controller: report.view.rpt_opex    → báo cáo Chi phí vận hành, USALI, quy tắc phân bổ chi phí chung.
--   Giữ nguyên: người nhận hàng / đếm kho / buồng phòng KHÔNG có quyền xem giá trị (đếm mù). Không đổi quyền
--   của vai trò nào khác. Chỉ gán vào vai trò hệ thống đã tồn tại; tổ chức tạo MỚI sau này cần seed riêng.
-- ============================================================================
insert into public.role_permissions (role_id, permission_code)
select r.id, g.code
from public.roles r
join (values
  ('gm', 'stock.view_value'),
  ('cost_controller', 'stock.view_value'),
  ('cost_controller', 'restaurant.view'),
  ('cost_controller', 'report.view.rpt_opex')
) as g(role_code, code) on g.role_code = r.code
where r.is_system
  and exists (select 1 from public.permissions p where p.code = g.code)
on conflict do nothing;
