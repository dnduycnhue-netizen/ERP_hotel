-- Q327 (02/12/2026, Duy duyet theo bao cao Muse BF-04): cap restaurant.view (chi XEM nha hang: mon,
-- buffet, gia von, ban hang, tiec) cho chu dau tu (owner, sm_owner). Dac ta M06 ghi owner co quyen nay
-- nhung ban gan luc do khong toi production. Khong cap quyen ghi (dish.manage, sale.record,
-- buffet.manage, banquet.manage).
insert into public.role_permissions (role_id, permission_code)
select r.id, 'restaurant.view'
from public.roles r
where r.is_system and r.code in ('owner', 'sm_owner')
on conflict do nothing;
