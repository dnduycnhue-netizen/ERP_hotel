-- Q318 pgTAP: lich thanh toan (chi doc) — cong no mo FIFO theo tuan den han.
-- NCC A: HD1 1.000.000 han today-10; HD2 500.000 han today+3; HD3 700.000 han today+10; da tra 1.200.000
--   => FIFO: HD1 het, HD2 con 300.000, HD3 con 700.000. NCC B: HD 400.000 han today+40.
-- De nghi thanh toan da duyet cua A: 900.000. Hop dong dich vu 2.000.000/ky, den han today+5 (chua hoa don).
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(14);

insert into public.organizations (id, name) values ('e0318000-0000-4000-8000-000000000001', 'Q318 Org');
insert into public.legal_entities (id, org_id, code, name) values ('e0318000-0000-4000-8000-000000000101', 'e0318000-0000-4000-8000-000000000001', 'Q318', 'Entity Q318');
insert into public.properties (id, org_id, legal_entity_id, code, name, sod_profile) values ('e0318000-0000-4000-8000-000000000201', 'e0318000-0000-4000-8000-000000000001', 'e0318000-0000-4000-8000-000000000101', 'P3181', 'Property Q318', 'with_cc');
insert into public.suppliers (id, org_id, code, name, kind, status) values
  ('e0318000-0000-4000-8000-000000000701', 'e0318000-0000-4000-8000-000000000001', 'NCC_A', 'NCC A', 'company', 'active'),
  ('e0318000-0000-4000-8000-000000000702', 'e0318000-0000-4000-8000-000000000001', 'NCC_B', 'NCC B', 'company', 'active');
insert into public.cost_centers (id, org_id, code, name) values ('e0318000-0000-4000-8000-000000000901', 'e0318000-0000-4000-8000-000000000001', 'FB', 'F&B');
insert into public.expense_categories (id, org_id, code, name) values ('e0318000-0000-4000-8000-000000000902', 'e0318000-0000-4000-8000-000000000001', 'SVC', 'Dịch vụ');
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data) values
  ('e0318000-0000-4000-8000-000000002561', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'acc-q318@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('e0318000-0000-4000-8000-000000002562', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'non-q318@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb);
insert into public.profiles (id, employee_code, full_name) values
  ('e0318000-0000-4000-8000-000000002561', 'NV31801', 'Kế toán'), ('e0318000-0000-4000-8000-000000002562', 'NV31802', 'Không quyền')
on conflict (id) do update set employee_code = excluded.employee_code, full_name = excluded.full_name;
insert into public.roles (id, org_id, code, name_vi) values
  ('e0318000-0000-4000-8000-000000000601', 'e0318000-0000-4000-8000-000000000001', 'r_acc318', 'Kế toán'), ('e0318000-0000-4000-8000-000000000602', 'e0318000-0000-4000-8000-000000000001', 'r_none318', 'Không quyền');
insert into public.role_permissions (role_id, permission_code) values
  ('e0318000-0000-4000-8000-000000000601', 'ap.view'), ('e0318000-0000-4000-8000-000000000602', 'supplier.score.view');
insert into public.user_property_roles (user_id, role_id, property_id) values
  ('e0318000-0000-4000-8000-000000002561', 'e0318000-0000-4000-8000-000000000601', 'e0318000-0000-4000-8000-000000000201'), ('e0318000-0000-4000-8000-000000002562', 'e0318000-0000-4000-8000-000000000602', 'e0318000-0000-4000-8000-000000000201');

select set_config('app.finance_guard_bypass', 'on', true);
insert into public.ap_ledger (org_id, legal_entity_id, property_id, supplier_id, doc_type, doc_id, amount, due_date, entry_date) values
  ('e0318000-0000-4000-8000-000000000001', 'e0318000-0000-4000-8000-000000000101', 'e0318000-0000-4000-8000-000000000201', 'e0318000-0000-4000-8000-000000000701', 'supplier_invoice', 'e0318000-0000-4000-8000-000000000801', 1000000, (now() at time zone 'Asia/Ho_Chi_Minh')::date - 10, (now() at time zone 'Asia/Ho_Chi_Minh')::date - 30),
  ('e0318000-0000-4000-8000-000000000001', 'e0318000-0000-4000-8000-000000000101', 'e0318000-0000-4000-8000-000000000201', 'e0318000-0000-4000-8000-000000000701', 'supplier_invoice', 'e0318000-0000-4000-8000-000000000802', 500000, (now() at time zone 'Asia/Ho_Chi_Minh')::date + 3, (now() at time zone 'Asia/Ho_Chi_Minh')::date - 20),
  ('e0318000-0000-4000-8000-000000000001', 'e0318000-0000-4000-8000-000000000101', 'e0318000-0000-4000-8000-000000000201', 'e0318000-0000-4000-8000-000000000701', 'supplier_invoice', 'e0318000-0000-4000-8000-000000000803', 700000, (now() at time zone 'Asia/Ho_Chi_Minh')::date + 10, (now() at time zone 'Asia/Ho_Chi_Minh')::date - 5),
  ('e0318000-0000-4000-8000-000000000001', 'e0318000-0000-4000-8000-000000000101', 'e0318000-0000-4000-8000-000000000201', 'e0318000-0000-4000-8000-000000000701', 'payment_request', 'e0318000-0000-4000-8000-000000000804', -1200000, null, (now() at time zone 'Asia/Ho_Chi_Minh')::date - 2),
  ('e0318000-0000-4000-8000-000000000001', 'e0318000-0000-4000-8000-000000000101', 'e0318000-0000-4000-8000-000000000201', 'e0318000-0000-4000-8000-000000000702', 'supplier_invoice', 'e0318000-0000-4000-8000-000000000805', 400000, (now() at time zone 'Asia/Ho_Chi_Minh')::date + 40, (now() at time zone 'Asia/Ho_Chi_Minh')::date - 1);
insert into public.payment_requests (org_id, legal_entity_id, property_id, supplier_id, doc_no, total, due_date, status) values
  ('e0318000-0000-4000-8000-000000000001', 'e0318000-0000-4000-8000-000000000101', 'e0318000-0000-4000-8000-000000000201', 'e0318000-0000-4000-8000-000000000701', 'PP-Q318-1', 900000, (now() at time zone 'Asia/Ho_Chi_Minh')::date + 3, 'approved'),
  ('e0318000-0000-4000-8000-000000000001', 'e0318000-0000-4000-8000-000000000101', 'e0318000-0000-4000-8000-000000000201', 'e0318000-0000-4000-8000-000000000701', 'PP-Q318-2', 100000, (now() at time zone 'Asia/Ho_Chi_Minh')::date - 1, 'paid');
select set_config('app.service_guard_bypass', 'on', true);
insert into public.service_contracts (id, org_id, legal_entity_id, property_id, supplier_id, expense_category_id, cost_center_id, title, start_date, billing_cycle, amount_per_cycle)
values ('e0318000-0000-4000-8000-000000000951', 'e0318000-0000-4000-8000-000000000001', 'e0318000-0000-4000-8000-000000000101', 'e0318000-0000-4000-8000-000000000201', 'e0318000-0000-4000-8000-000000000702', 'e0318000-0000-4000-8000-000000000902', 'e0318000-0000-4000-8000-000000000901', 'Diệt côn trùng', (now() at time zone 'Asia/Ho_Chi_Minh')::date - 60, 'monthly', 2000000);
insert into public.service_schedules (org_id, legal_entity_id, property_id, contract_id, period_start, period_end, due_date, status) values
  ('e0318000-0000-4000-8000-000000000001', 'e0318000-0000-4000-8000-000000000101', 'e0318000-0000-4000-8000-000000000201', 'e0318000-0000-4000-8000-000000000951', (now() at time zone 'Asia/Ho_Chi_Minh')::date, (now() at time zone 'Asia/Ho_Chi_Minh')::date + 29, (now() at time zone 'Asia/Ho_Chi_Minh')::date + 5, 'scheduled'),
  ('e0318000-0000-4000-8000-000000000001', 'e0318000-0000-4000-8000-000000000101', 'e0318000-0000-4000-8000-000000000201', 'e0318000-0000-4000-8000-000000000951', (now() at time zone 'Asia/Ho_Chi_Minh')::date - 31, (now() at time zone 'Asia/Ho_Chi_Minh')::date - 1, (now() at time zone 'Asia/Ho_Chi_Minh')::date - 3, 'invoiced');
select set_config('app.service_guard_bypass', 'off', true);
select set_config('app.finance_guard_bypass', 'off', true);

-- Khong quyen
select set_config('request.jwt.claims', '{"sub":"e0318000-0000-4000-8000-000000002562","role":"authenticated"}', true);
select throws_ok($$select public.payment_schedule('e0318000-0000-4000-8000-000000000201')$$, '42501', 'ERR_FORBIDDEN:ap.view', 'khong co ap.view khong xem duoc lich');

-- Ke toan
select set_config('request.jwt.claims', '{"sub":"e0318000-0000-4000-8000-000000002561","role":"authenticated"}', true);
select throws_ok($$select public.payment_schedule('e0318000-0000-4000-8000-000000000201', 0)$$, 'P0001', 'ERR_INVALID_VALUE', 'so tuan ngoai 1-26 bi chan');
select is((public.payment_schedule('e0318000-0000-4000-8000-000000000201')->'summary'->>'total_open')::numeric, 1400000::numeric, 'tong cong no mo = 300.000 + 700.000 + 400.000 (FIFO tru 1.200.000 vao HD cu nhat)');
select is((public.payment_schedule('e0318000-0000-4000-8000-000000000201')->'summary'->>'overdue')::numeric, 0::numeric, 'khong con khoan qua han (HD1 da tra het)');
select is((public.payment_schedule('e0318000-0000-4000-8000-000000000201')->'summary'->>'due_7d')::numeric, 300000::numeric, 'den han 7 ngay = HD2 con 300.000');
select is((public.payment_schedule('e0318000-0000-4000-8000-000000000201')->'summary'->>'due_30d')::numeric, 1000000::numeric, 'den han 30 ngay = 300.000 + 700.000');
select is((public.payment_schedule('e0318000-0000-4000-8000-000000000201')->'summary'->>'requested')::numeric, 900000::numeric, 'de nghi dang cho = 900.000 (de nghi da chi khong tinh)');
select is((public.payment_schedule('e0318000-0000-4000-8000-000000000201')->'summary'->>'unrequested')::numeric, 500000::numeric, 'chua co de nghi = 1.400.000 - 900.000');
select is((select (b->>'total')::numeric from jsonb_array_elements(public.payment_schedule('e0318000-0000-4000-8000-000000000201')->'buckets') b where b->>'key' = 'w1'), 300000::numeric, 'tuan 1 = 300.000');
select is((select (b->>'total')::numeric from jsonb_array_elements(public.payment_schedule('e0318000-0000-4000-8000-000000000201')->'buckets') b where b->>'key' = 'w2'), 700000::numeric, 'tuan 2 = 700.000 (han +10 ngay)');
select is((select (b->>'total')::numeric from jsonb_array_elements(public.payment_schedule('e0318000-0000-4000-8000-000000000201')->'buckets') b where b->>'key' = 'w6'), 400000::numeric, 'tuan 6 = 400.000 (han +40 ngay)');
select is((select (b->>'total')::numeric from jsonb_array_elements(public.payment_schedule('e0318000-0000-4000-8000-000000000201', 4)->'buckets') b where b->>'key' = 'later'), 400000::numeric, 'lich 4 tuan: han +40 ngay roi vao nhom Xa hon');
select is((public.payment_schedule('e0318000-0000-4000-8000-000000000201')->'summary'->>'service_forecast')::numeric, 2000000::numeric, 'du bao dich vu = 2.000.000 (chi ky scheduled trong cua so; ky da lap hoa don khong tinh)');
select is((select jsonb_array_length(public.payment_schedule('e0318000-0000-4000-8000-000000000201')->'requests')), 1, 'danh sach de nghi dang cho = 1 (de nghi da chi khong liet ke)');

select * from finish();
rollback;
