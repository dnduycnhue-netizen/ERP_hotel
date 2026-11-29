-- Q301 (29/11/2026, Duy duyet): ke toan truong xem duoc dot kiem ke va chenh lech
-- (bao cao Muse M-04). Chi XEM: khong cap count.lock / count.adjust.approve.
insert into public.role_permissions (role_id, permission_code)
select r.id, 'count.view_variance'
from public.roles r
where r.code = 'chief_accountant'
on conflict do nothing;
