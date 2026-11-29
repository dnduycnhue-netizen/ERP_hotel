-- ============================================================================
-- Q299 (M-07) — 20261109598000_bartender_sale_record
--   Quyet dinh Duy 29/11/2026 (theo de xuat Claude Code): quay bar tu ghi doanh thu do uong,
--   bep khong phai ghi ho. Vai tro he thong `bartender` truoc day chi co restaurant.view nen
--   man Ban hang chi xem. Cap them restaurant.sale.record (cung ma quyen sm_kitchen/sm_frontdesk
--   dang giu). KHONG cap restaurant.* khac (mon an, cong thuc, buffet, tiec).
-- ============================================================================
insert into public.role_permissions (role_id, permission_code)
select r.id, 'restaurant.sale.record'
from public.roles r
where r.is_system and r.code = 'bartender'
on conflict do nothing;
