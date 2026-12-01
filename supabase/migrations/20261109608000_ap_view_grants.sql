-- Q319 (01/12/2026, Duy duyet theo bao cao Muse Q318-01): cap ap.view (xem cong no / lich thanh toan)
-- cho ke toan truong (chief_accountant), quan ly (sm_manager) va tong quan ly (gm). Chi XEM; khong cap
-- quyen ghi (invoice.manage, payment.request, payment.mark_paid). ke toan va chu da co san ap.view.
insert into public.role_permissions (role_id, permission_code)
select r.id, 'ap.view'
from public.roles r
where r.is_system and r.code in ('chief_accountant', 'sm_manager', 'gm')
on conflict do nothing;
