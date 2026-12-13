-- QA P4 (SEC-01..05) pgTAP: ham noi bo/cron khong goi duoc boi nguoi dung; khong ham "_*" nao lo ra PostgREST.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(9);
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data) values ('f0646000-0000-4000-8000-000000002001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'u1-sec646@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb);
insert into public.profiles (id, employee_code, full_name) values ('f0646000-0000-4000-8000-000000002001', 'NV6461', 'User 1') on conflict (id) do update set employee_code = excluded.employee_code, full_name = excluded.full_name;

select is((select count(*)::int from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like '\_%' and p.proname not in ('_breakdown_can_see', '_production_can_see', '_check_price_agreement_overlap') and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e') and (has_function_privilege('authenticated', p.oid, 'execute') or has_function_privilege('anon', p.oid, 'execute'))), 0, 'khong ham tro giup "_*" nao authenticated/anon goi duoc (tru 3 ham RLS/trigger)');
select is((select count(*)::int from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('report_build_daily','user_has_perm','notification_build_daily_all','notification_dispatch_pending','notification_reconcile_sending','notification_send_digest','notification_send_digest_all','notification_worker','minibar_reconcile_all','advance_overdue_maintenance','service_maintenance','temp_code_maintenance','ops_alerts_scan_all') and (has_function_privilege('authenticated', p.oid, 'execute') or has_function_privilege('anon', p.oid, 'execute'))), 0, 'ham cron/bao tri/bao cao ngay/user_has_perm khong lo cho authenticated/anon');
select ok(has_function_privilege('authenticated', 'public._breakdown_can_see(uuid)'::regprocedure, 'execute') and has_function_privilege('authenticated', 'public._production_can_see(uuid)'::regprocedure, 'execute'), 'giu quyen cho ham dung trong RLS policy');
select ok(has_function_privilege('service_role', 'public.report_build_daily(uuid, date)'::regprocedure, 'execute'), 'service_role van goi duoc report_build_daily');
select is((select n.nspname::text from pg_extension e join pg_namespace n on n.oid = e.extnamespace where e.extname = 'pgtap'), 'extensions', 'pgtap khong nam trong schema public');

select set_config('request.jwt.claims', '{"sub":"f0646000-0000-4000-8000-000000002001","role":"authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.report_build_daily('f0646000-0000-4000-8000-000000000999'::uuid, current_date)$$, '42501', null, 'nguoi dung thuong khong goi duoc report_build_daily (SEC-01)');
select throws_ok($$select * from public._restaurant_foodcost_list('f0646000-0000-4000-8000-000000000999'::uuid)$$, '42501', null, 'nguoi dung thuong khong goi duoc _restaurant_foodcost_list (SEC-02)');
select throws_ok($$select public.user_has_perm('f0646000-0000-4000-8000-000000002001'::uuid, null, 'admin.users.manage', null)$$, '42501', null, 'nguoi dung thuong khong do quyen qua user_has_perm (SEC-04)');
select throws_ok($$select public.notification_worker()$$, '42501', null, 'nguoi dung thuong khong kich hoat notification_worker (SEC-03)');
reset role;
select * from finish();
rollback;
