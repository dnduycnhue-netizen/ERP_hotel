-- Q316 pgTAP: chi so dien - nuoc + canh bao WATER_NIGHT_SPIKE.
-- Lich su 5 ngay cho 2 dong ho nuoc: ngay dung 5, dem dung 2 (toi -> sang hom sau). Hom nay ghi sang:
--   mw  : +2 (binh thuong, khong canh bao); mw2: +4 (> 150% x 2 va >= 0,5 -> canh bao).
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(25);

insert into public.organizations (id, name) values ('e0316000-0000-4000-8000-000000000001', 'Q316 Org');
insert into public.legal_entities (id, org_id, code, name) values ('e0316000-0000-4000-8000-000000000101', 'e0316000-0000-4000-8000-000000000001', 'Q316', 'Entity Q316');
insert into public.properties (id, org_id, legal_entity_id, code, name, sod_profile) values ('e0316000-0000-4000-8000-000000000201', 'e0316000-0000-4000-8000-000000000001', 'e0316000-0000-4000-8000-000000000101', 'P3161', 'Property Q316', 'with_cc');
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data) values
  ('e0316000-0000-4000-8000-000000002561', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'eng-q316@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('e0316000-0000-4000-8000-000000002562', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'mgr-q316@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('e0316000-0000-4000-8000-000000002563', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'non-q316@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb);
insert into public.profiles (id, employee_code, full_name) values
  ('e0316000-0000-4000-8000-000000002561', 'NV31601', 'Kỹ thuật'), ('e0316000-0000-4000-8000-000000002562', 'NV31602', 'Quản lý'), ('e0316000-0000-4000-8000-000000002563', 'NV31603', 'Không quyền')
on conflict (id) do update set employee_code = excluded.employee_code, full_name = excluded.full_name;
insert into public.roles (id, org_id, code, name_vi) values
  ('e0316000-0000-4000-8000-000000000601', 'e0316000-0000-4000-8000-000000000001', 'r_eng316', 'Kỹ thuật'), ('e0316000-0000-4000-8000-000000000602', 'e0316000-0000-4000-8000-000000000001', 'r_mgr316', 'Quản lý'), ('e0316000-0000-4000-8000-000000000603', 'e0316000-0000-4000-8000-000000000001', 'r_none316', 'Không quyền');
insert into public.role_permissions (role_id, permission_code) values
  ('e0316000-0000-4000-8000-000000000601', 'meter.read'), ('e0316000-0000-4000-8000-000000000601', 'meter.view'),
  ('e0316000-0000-4000-8000-000000000602', 'meter.view'), ('e0316000-0000-4000-8000-000000000602', 'meter.manage'),
  ('e0316000-0000-4000-8000-000000000603', 'supplier.score.view');
insert into public.user_property_roles (user_id, role_id, property_id) values
  ('e0316000-0000-4000-8000-000000002561', 'e0316000-0000-4000-8000-000000000601', 'e0316000-0000-4000-8000-000000000201'), ('e0316000-0000-4000-8000-000000002562', 'e0316000-0000-4000-8000-000000000602', 'e0316000-0000-4000-8000-000000000201'), ('e0316000-0000-4000-8000-000000002563', 'e0316000-0000-4000-8000-000000000603', 'e0316000-0000-4000-8000-000000000201');

insert into public.utility_meters (id, org_id, legal_entity_id, property_id, code, name, utility, unit, multiplier) values
  ('e0316000-0000-4000-8000-000000000301', 'e0316000-0000-4000-8000-000000000001', 'e0316000-0000-4000-8000-000000000101', 'e0316000-0000-4000-8000-000000000201', 'W1', 'Nước tổng', 'water', 'm3', 1),
  ('e0316000-0000-4000-8000-000000000302', 'e0316000-0000-4000-8000-000000000001', 'e0316000-0000-4000-8000-000000000101', 'e0316000-0000-4000-8000-000000000201', 'W2', 'Nước khu B', 'water', 'm3', 1),
  ('e0316000-0000-4000-8000-000000000303', 'e0316000-0000-4000-8000-000000000001', 'e0316000-0000-4000-8000-000000000101', 'e0316000-0000-4000-8000-000000000201', 'E1', 'Điện tổng', 'electric', 'kWh', 1);
insert into public.utility_readings (org_id, property_id, meter_id, business_date, slot, reading) values
  ('e0316000-0000-4000-8000-000000000001', 'e0316000-0000-4000-8000-000000000201', 'e0316000-0000-4000-8000-000000000301', (now() at time zone 'Asia/Ho_Chi_Minh')::date - 5, 'morning', 1000.0),
  ('e0316000-0000-4000-8000-000000000001', 'e0316000-0000-4000-8000-000000000201', 'e0316000-0000-4000-8000-000000000301', (now() at time zone 'Asia/Ho_Chi_Minh')::date - 5, 'evening', 1005.0),
  ('e0316000-0000-4000-8000-000000000001', 'e0316000-0000-4000-8000-000000000201', 'e0316000-0000-4000-8000-000000000301', (now() at time zone 'Asia/Ho_Chi_Minh')::date - 4, 'morning', 1007.0),
  ('e0316000-0000-4000-8000-000000000001', 'e0316000-0000-4000-8000-000000000201', 'e0316000-0000-4000-8000-000000000301', (now() at time zone 'Asia/Ho_Chi_Minh')::date - 4, 'evening', 1012.0),
  ('e0316000-0000-4000-8000-000000000001', 'e0316000-0000-4000-8000-000000000201', 'e0316000-0000-4000-8000-000000000301', (now() at time zone 'Asia/Ho_Chi_Minh')::date - 3, 'morning', 1014.0),
  ('e0316000-0000-4000-8000-000000000001', 'e0316000-0000-4000-8000-000000000201', 'e0316000-0000-4000-8000-000000000301', (now() at time zone 'Asia/Ho_Chi_Minh')::date - 3, 'evening', 1019.0),
  ('e0316000-0000-4000-8000-000000000001', 'e0316000-0000-4000-8000-000000000201', 'e0316000-0000-4000-8000-000000000301', (now() at time zone 'Asia/Ho_Chi_Minh')::date - 2, 'morning', 1021.0),
  ('e0316000-0000-4000-8000-000000000001', 'e0316000-0000-4000-8000-000000000201', 'e0316000-0000-4000-8000-000000000301', (now() at time zone 'Asia/Ho_Chi_Minh')::date - 2, 'evening', 1026.0),
  ('e0316000-0000-4000-8000-000000000001', 'e0316000-0000-4000-8000-000000000201', 'e0316000-0000-4000-8000-000000000301', (now() at time zone 'Asia/Ho_Chi_Minh')::date - 1, 'morning', 1028.0),
  ('e0316000-0000-4000-8000-000000000001', 'e0316000-0000-4000-8000-000000000201', 'e0316000-0000-4000-8000-000000000301', (now() at time zone 'Asia/Ho_Chi_Minh')::date - 1, 'evening', 1033.0),
  ('e0316000-0000-4000-8000-000000000001', 'e0316000-0000-4000-8000-000000000201', 'e0316000-0000-4000-8000-000000000302', (now() at time zone 'Asia/Ho_Chi_Minh')::date - 5, 'morning', 1000.0),
  ('e0316000-0000-4000-8000-000000000001', 'e0316000-0000-4000-8000-000000000201', 'e0316000-0000-4000-8000-000000000302', (now() at time zone 'Asia/Ho_Chi_Minh')::date - 5, 'evening', 1005.0),
  ('e0316000-0000-4000-8000-000000000001', 'e0316000-0000-4000-8000-000000000201', 'e0316000-0000-4000-8000-000000000302', (now() at time zone 'Asia/Ho_Chi_Minh')::date - 4, 'morning', 1007.0),
  ('e0316000-0000-4000-8000-000000000001', 'e0316000-0000-4000-8000-000000000201', 'e0316000-0000-4000-8000-000000000302', (now() at time zone 'Asia/Ho_Chi_Minh')::date - 4, 'evening', 1012.0),
  ('e0316000-0000-4000-8000-000000000001', 'e0316000-0000-4000-8000-000000000201', 'e0316000-0000-4000-8000-000000000302', (now() at time zone 'Asia/Ho_Chi_Minh')::date - 3, 'morning', 1014.0),
  ('e0316000-0000-4000-8000-000000000001', 'e0316000-0000-4000-8000-000000000201', 'e0316000-0000-4000-8000-000000000302', (now() at time zone 'Asia/Ho_Chi_Minh')::date - 3, 'evening', 1019.0),
  ('e0316000-0000-4000-8000-000000000001', 'e0316000-0000-4000-8000-000000000201', 'e0316000-0000-4000-8000-000000000302', (now() at time zone 'Asia/Ho_Chi_Minh')::date - 2, 'morning', 1021.0),
  ('e0316000-0000-4000-8000-000000000001', 'e0316000-0000-4000-8000-000000000201', 'e0316000-0000-4000-8000-000000000302', (now() at time zone 'Asia/Ho_Chi_Minh')::date - 2, 'evening', 1026.0),
  ('e0316000-0000-4000-8000-000000000001', 'e0316000-0000-4000-8000-000000000201', 'e0316000-0000-4000-8000-000000000302', (now() at time zone 'Asia/Ho_Chi_Minh')::date - 1, 'morning', 1028.0),
  ('e0316000-0000-4000-8000-000000000001', 'e0316000-0000-4000-8000-000000000201', 'e0316000-0000-4000-8000-000000000302', (now() at time zone 'Asia/Ho_Chi_Minh')::date - 1, 'evening', 1033.0);
select set_config('app.pms_daily_guard_bypass', 'on', true);
insert into public.pms_daily_stats (org_id, legal_entity_id, property_id, business_date, rooms_available, rooms_sold, guests, breakfast_pax, extra_beds, checkouts, created_by)
values ('e0316000-0000-4000-8000-000000000001', 'e0316000-0000-4000-8000-000000000101', 'e0316000-0000-4000-8000-000000000201', (now() at time zone 'Asia/Ho_Chi_Minh')::date - 3, 30, 7, 12, 10, 0, 3, 'e0316000-0000-4000-8000-000000002561');
select set_config('app.pms_daily_guard_bypass', 'off', true);

-- Quan ly: tao/sua dong ho
select set_config('request.jwt.claims', '{"sub":"e0316000-0000-4000-8000-000000002562","role":"authenticated"}', true);
select throws_ok($$select public.meter_save('e0316000-0000-4000-8000-000000000201', null, 'X1', 'Sai loai', 'steam')$$, 'P0001', 'ERR_INVALID_VALUE', 'loai dong ho la bi chan');
select is((public.meter_save('e0316000-0000-4000-8000-000000000201', null, 'E2', 'Điện khu B', 'electric', 'Phòng máy', 2))->>'ok', 'true', 'tao dong ho dien');
select is((select unit from public.utility_meters where code = 'E2'), 'kWh', 'don vi dien = kWh');
select throws_ok($$select public.meter_save('e0316000-0000-4000-8000-000000000201', null, 'E2', 'Trung ma', 'electric')$$, 'P0001', 'ERR_INVALID_VALUE', 'trung ma dong ho bi chan');

-- Ky thuat ghi chi so
select set_config('request.jwt.claims', '{"sub":"e0316000-0000-4000-8000-000000002561","role":"authenticated"}', true);
select throws_ok($$select public.meter_save('e0316000-0000-4000-8000-000000000201', null, 'E9', 'Khong quyen', 'electric')$$, '42501', 'ERR_FORBIDDEN:meter.manage', 'ky thuat khong quan ly dong ho');
select throws_ok($$select public.meter_record('e0316000-0000-4000-8000-000000000301', 'noon', 1100)$$, 'P0001', 'ERR_INVALID_VALUE', 'buoi la bi chan');
select throws_ok($$select public.meter_record('e0316000-0000-4000-8000-000000000301', 'morning', 10)$$, 'P0001', 'ERR_METER_READING_LOWER', 'chi so thap hon lan truoc');
select throws_ok($$select public.meter_record('e0316000-0000-4000-8000-000000000301', 'morning', 10, true)$$, 'P0001', 'ERR_INVALID_VALUE', 'thay dong ho can ly do');
select is((public.meter_record('e0316000-0000-4000-8000-000000000301', 'morning', 1035.0))->>'spike', 'false', 'dem 2 m3 binh thuong: khong canh bao');
select throws_ok($$select public.meter_record('e0316000-0000-4000-8000-000000000301', 'morning', 1036.0)$$, 'P0001', 'ERR_METER_DUPLICATE_SLOT', 'trung buoi trong ngay');
select is((public.meter_record('e0316000-0000-4000-8000-000000000301', 'evening', 1040.0))->>'ok', 'true', 'ghi chi so toi');
select is((public.meter_record('e0316000-0000-4000-8000-000000000303', 'evening', 500))->>'ok', 'true', 'dong ho dien: ghi toi truoc');
select throws_ok($$select public.meter_record('e0316000-0000-4000-8000-000000000303', 'morning', 510)$$, 'P0001', 'ERR_INVALID_VALUE', 'khong ghi buoi sang sau buoi toi cung ngay');
select is((public.meter_record('e0316000-0000-4000-8000-000000000302', 'morning', 1037.0))->>'spike', 'true', 'dem 4 m3 > 150% x 2 va >= 0,5: canh bao');
select is((select count(*)::int from public.alerts where code = 'WATER_NIGHT_SPIKE'), 1, 'co dung 1 canh bao WATER_NIGHT_SPIKE (dong ho thuong khong sinh)');

-- Khong quyen
select set_config('request.jwt.claims', '{"sub":"e0316000-0000-4000-8000-000000002563","role":"authenticated"}', true);
select throws_ok($$select public.meter_record('e0316000-0000-4000-8000-000000000301', 'evening', 99999)$$, '42501', 'ERR_FORBIDDEN:meter.read', 'khong quyen ghi chi so');
select throws_ok($$select public.meter_usage('e0316000-0000-4000-8000-000000000201', null, null)$$, '42501', 'ERR_FORBIDDEN:meter.view', 'khong quyen xem tieu thu');

-- Xem tieu thu
select set_config('request.jwt.claims', '{"sub":"e0316000-0000-4000-8000-000000002562","role":"authenticated"}', true);
select is(
  (select (d->>'total')::numeric from jsonb_array_elements((select m->'days' from jsonb_array_elements(public.meter_usage('e0316000-0000-4000-8000-000000000201', null, null)->'meters') m where m->>'code' = 'W1')) d where d->>'date' = ((now() at time zone 'Asia/Ho_Chi_Minh')::date - 3)::text),
  7.000::numeric, 'W1: ngay today-3 = 5 (ngay) + 2 (dem) = 7 m3');
select is(
  (select (d->>'per_room')::numeric from jsonb_array_elements((select m->'days' from jsonb_array_elements(public.meter_usage('e0316000-0000-4000-8000-000000000201', null, null)->'meters') m where m->>'code' = 'W1')) d where d->>'date' = ((now() at time zone 'Asia/Ho_Chi_Minh')::date - 3)::text),
  1.000::numeric, 'W1: 7 m3 / 7 phong ban = 1 m3 moi phong-dem');
select is(
  (select (d->>'spike')::boolean from jsonb_array_elements((select m->'days' from jsonb_array_elements(public.meter_usage('e0316000-0000-4000-8000-000000000201', null, null)->'meters') m where m->>'code' = 'W2')) d where d->>'date' = ((now() at time zone 'Asia/Ho_Chi_Minh')::date - 1)::text),
  true, 'W2: dem today-1 = 4 m3 -> co dem vot');
select is(
  (select (d->>'spike')::boolean from jsonb_array_elements((select m->'days' from jsonb_array_elements(public.meter_usage('e0316000-0000-4000-8000-000000000201', null, null)->'meters') m where m->>'code' = 'W1')) d where d->>'date' = ((now() at time zone 'Asia/Ho_Chi_Minh')::date - 1)::text),
  false, 'W1: dem today-1 = 2 m3 -> khong vot');

-- Huy chi so
select set_config('request.jwt.claims', '{"sub":"e0316000-0000-4000-8000-000000002561","role":"authenticated"}', true);
select throws_ok($$select public.meter_void((select id from public.utility_readings where meter_id = 'e0316000-0000-4000-8000-000000000301' and business_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date and slot = 'evening'), 'Ghi nham chi so')$$, '42501', 'ERR_FORBIDDEN:meter.manage', 'ky thuat khong huy chi so');
select set_config('request.jwt.claims', '{"sub":"e0316000-0000-4000-8000-000000002562","role":"authenticated"}', true);
select throws_ok($$select public.meter_void((select id from public.utility_readings where meter_id = 'e0316000-0000-4000-8000-000000000301' and business_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date and slot = 'morning'), 'Ghi nham chi so')$$, 'P0001', 'ERR_INVALID_STATUS', 'chi huy duoc chi so moi nhat');
select throws_ok($$select public.meter_void((select id from public.utility_readings where meter_id = 'e0316000-0000-4000-8000-000000000301' and business_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date and slot = 'evening'), 'ab')$$, 'P0001', 'ERR_INVALID_VALUE', 'huy thieu ly do');
select is((public.meter_void((select id from public.utility_readings where meter_id = 'e0316000-0000-4000-8000-000000000301' and business_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date and slot = 'evening'), 'Ghi nham chi so toi'))->>'ok', 'true', 'huy chi so moi nhat');

select * from finish();
rollback;
