-- ============================================================================
-- Q343 — Quyền nhận cảnh báo cho BREAKDOWN_YIELD_LOW (Q339) và PRODUCTION_OVERUSE (Q341)
--   Lỗi Muse BKD-03: cảnh báo được tạo nhưng RLS `alerts_select` chỉ cho xem mã có quyền
--   `alert.receive.<mã thường>` — hai mã mới chưa có quyền nên không ai thấy trên /alerts và chuông.
--   Cấp quyền cho người duyệt/kiểm soát (cùng nhóm duyệt phiếu): owner, gm, sm_manager, cost_controller, outlet_head.
-- ============================================================================

insert into public.permissions (code, module, name_vi, description_vi, risk_level, sort_order)
values
  ('alert.receive.breakdown_yield_low', 'Cảnh báo', 'Nhận cảnh báo pha lóc yield thấp',
   'Nhận cảnh báo khi biên bản pha lóc có yield thấp hơn chuẩn quá dung sai.', 'normal', 1541),
  ('alert.receive.production_overuse', 'Cảnh báo', 'Nhận cảnh báo sản xuất lô dùng quá định mức',
   'Nhận cảnh báo khi phiếu sản xuất lô dùng nguyên liệu vượt định mức quá dung sai.', 'normal', 1542)
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_code)
select r.id, g.code
from public.roles r
join (values
  ('owner', 'alert.receive.breakdown_yield_low'), ('gm', 'alert.receive.breakdown_yield_low'),
  ('sm_manager', 'alert.receive.breakdown_yield_low'), ('cost_controller', 'alert.receive.breakdown_yield_low'),
  ('outlet_head', 'alert.receive.breakdown_yield_low'),
  ('owner', 'alert.receive.production_overuse'), ('gm', 'alert.receive.production_overuse'),
  ('sm_manager', 'alert.receive.production_overuse'), ('cost_controller', 'alert.receive.production_overuse'),
  ('outlet_head', 'alert.receive.production_overuse')
) as g(role_code, code) on g.role_code = r.code
where r.is_system
on conflict do nothing;
