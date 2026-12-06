-- Q310 pgTAP (M-08): can ruou quay bar.
-- Kich ban: 3 kho quay bar, moi kho co phien chuan (hom qua) mo dau 700 ml vodka; hom nay ban 10 phan x 40 ml = 400 ml ly thuyet.
--   BAR1: dem 300 ml -> thuc dung 400 = ly thuyet -> nop thang.
--   BAR2: dem 350 ml -> lech -12,5% -> recount; can lai 300 ml -> nop, khong canh bao.
--   BAR3: dem 350 ml, can lai 310,5 ml -> van lech -2,6% -> nop + canh bao SPIRIT_VARIANCE.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(26);

insert into public.organizations (id, name) values ('e0310000-0000-4000-8000-000000000001', 'Q310 Org');
insert into public.legal_entities (id, org_id, code, name) values ('e0310000-0000-4000-8000-000000000101', 'e0310000-0000-4000-8000-000000000001', 'Q310', 'Entity Q310');
insert into public.properties (id, org_id, legal_entity_id, code, name, sod_profile) values
  ('e0310000-0000-4000-8000-000000000201', 'e0310000-0000-4000-8000-000000000001', 'e0310000-0000-4000-8000-000000000101', 'P3101', 'Property Q310', 'with_cc');
insert into public.uoms (code, name_vi) values ('ml', 'Mililit'), ('chai', 'Chai'), ('kg', 'Kilôgam') on conflict do nothing;
insert into public.item_groups (id, org_id, code_prefix, name, kind) values ('e0310000-0000-4000-8000-000000000401', 'e0310000-0000-4000-8000-000000000001', 'RUOU', 'Rượu', 'beverage');
insert into public.items (id, org_id, code, name, group_id, stock_uom, recipe_uom, stock_to_recipe, tare_g, density_g_ml, is_key_item, track_lot, shelf_life_days, allowed_channels) values
  ('e0310000-0000-4000-8000-000000000501', 'e0310000-0000-4000-8000-000000000001', 'RUOU_VODKA', 'Vodka', 'e0310000-0000-4000-8000-000000000401', 'chai', 'ml', 700, 450, 0.95, true, false, null, array['contract','market']),
  ('e0310000-0000-4000-8000-000000000502', 'e0310000-0000-4000-8000-000000000001', 'RUOU_WHISKY', 'Whisky', 'e0310000-0000-4000-8000-000000000401', 'chai', 'ml', 700, 450, 0.95, true, false, null, array['contract','market']),
  ('e0310000-0000-4000-8000-000000000503', 'e0310000-0000-4000-8000-000000000001', 'MUOI', 'Muối', 'e0310000-0000-4000-8000-000000000401', 'kg', null, null, null, null, false, false, null, array['contract','market']);
insert into public.outlet_types (id, org_id, code, name) values ('e0310000-0000-4000-8000-000000000801', 'e0310000-0000-4000-8000-000000000001', 'BAR', 'Quầy bar');
insert into public.outlets (id, property_id, outlet_type_id, code, name) values ('e0310000-0000-4000-8000-000000000802', 'e0310000-0000-4000-8000-000000000201', 'e0310000-0000-4000-8000-000000000801', 'BAR', 'Quầy bar');
insert into public.warehouses (id, property_id, code, name, kind, outlet_id) values
  ('e0310000-0000-4000-8000-000000000301', 'e0310000-0000-4000-8000-000000000201', 'BAR1', 'Quầy bar 1', 'outlet', 'e0310000-0000-4000-8000-000000000802'),
  ('e0310000-0000-4000-8000-000000000302', 'e0310000-0000-4000-8000-000000000201', 'BAR2', 'Quầy bar 2', 'outlet', 'e0310000-0000-4000-8000-000000000802'),
  ('e0310000-0000-4000-8000-000000000303', 'e0310000-0000-4000-8000-000000000201', 'BAR3', 'Quầy bar 3', 'outlet', 'e0310000-0000-4000-8000-000000000802');

insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data) values
  ('e0310000-0000-4000-8000-000000002561', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'bar-q310@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('e0310000-0000-4000-8000-000000002562', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'mgr-q310@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('e0310000-0000-4000-8000-000000002563', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'non-q310@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb);
insert into public.profiles (id, employee_code, full_name) values
  ('e0310000-0000-4000-8000-000000002561', 'NV31001', 'Bartender'), ('e0310000-0000-4000-8000-000000002562', 'NV31002', 'Quản lý'), ('e0310000-0000-4000-8000-000000002563', 'NV31003', 'Không quyền')
on conflict (id) do update set employee_code = excluded.employee_code, full_name = excluded.full_name;
insert into public.roles (id, org_id, code, name_vi) values
  ('e0310000-0000-4000-8000-000000000601', 'e0310000-0000-4000-8000-000000000001', 'r_bar310', 'Bartender'), ('e0310000-0000-4000-8000-000000000602', 'e0310000-0000-4000-8000-000000000001', 'r_mgr310', 'Quản lý'), ('e0310000-0000-4000-8000-000000000603', 'e0310000-0000-4000-8000-000000000001', 'r_none310', 'Không quyền');
insert into public.role_permissions (role_id, permission_code) values
  ('e0310000-0000-4000-8000-000000000601', 'spirit.weigh.perform'), ('e0310000-0000-4000-8000-000000000602', 'spirit.weigh.review'), ('e0310000-0000-4000-8000-000000000603', 'supplier.score.view');
insert into public.user_property_roles (user_id, role_id, property_id) values
  ('e0310000-0000-4000-8000-000000002561', 'e0310000-0000-4000-8000-000000000601', 'e0310000-0000-4000-8000-000000000201'), ('e0310000-0000-4000-8000-000000002562', 'e0310000-0000-4000-8000-000000000602', 'e0310000-0000-4000-8000-000000000201'), ('e0310000-0000-4000-8000-000000002563', 'e0310000-0000-4000-8000-000000000603', 'e0310000-0000-4000-8000-000000000201');

-- Cong thuc: 1 phan = 40 ml vodka; ban hom nay 10 phan.
select set_config('app.restaurant_guard_bypass', 'on', true);
insert into public.recipes (id, org_id, code, name, kind) values ('e0310000-0000-4000-8000-000000000701', 'e0310000-0000-4000-8000-000000000001', 'COCKTAIL1', 'Vodka tonic', 'dish');
insert into public.recipe_versions (id, org_id, recipe_id, version_no, valid_from, status) values
  ('e0310000-0000-4000-8000-000000000702', 'e0310000-0000-4000-8000-000000000001', 'e0310000-0000-4000-8000-000000000701', 1, current_date - 30, 'active');
insert into public.recipe_lines (org_id, version_id, item_id, qty, uom) values ('e0310000-0000-4000-8000-000000000001', 'e0310000-0000-4000-8000-000000000702', 'e0310000-0000-4000-8000-000000000501', 40, 'ml');
insert into public.dish_sales (org_id, legal_entity_id, property_id, business_date, recipe_id, source, qty, unit_price, amount) values
  ('e0310000-0000-4000-8000-000000000001', 'e0310000-0000-4000-8000-000000000101', 'e0310000-0000-4000-8000-000000000201', (now() at time zone 'Asia/Ho_Chi_Minh')::date, 'e0310000-0000-4000-8000-000000000701', 'manual', 10, 100000, 1000000);
select set_config('app.restaurant_guard_bypass', 'off', true);

-- Phien chuan hom qua cho 3 kho: vodka 1 chai nguyen = 700 ml.
insert into public.spirit_weigh_sessions (id, org_id, legal_entity_id, property_id, warehouse_id, business_date, status, is_baseline, submitted_at, submitted_by) values
  ('e0310000-0000-4000-8000-000000000901', 'e0310000-0000-4000-8000-000000000001', 'e0310000-0000-4000-8000-000000000101', 'e0310000-0000-4000-8000-000000000201', 'e0310000-0000-4000-8000-000000000301', (now() at time zone 'Asia/Ho_Chi_Minh')::date - 1, 'submitted', true, now() - interval '1 day', 'e0310000-0000-4000-8000-000000002561'),
  ('e0310000-0000-4000-8000-000000000902', 'e0310000-0000-4000-8000-000000000001', 'e0310000-0000-4000-8000-000000000101', 'e0310000-0000-4000-8000-000000000201', 'e0310000-0000-4000-8000-000000000302', (now() at time zone 'Asia/Ho_Chi_Minh')::date - 1, 'submitted', true, now() - interval '1 day', 'e0310000-0000-4000-8000-000000002561'),
  ('e0310000-0000-4000-8000-000000000903', 'e0310000-0000-4000-8000-000000000001', 'e0310000-0000-4000-8000-000000000101', 'e0310000-0000-4000-8000-000000000201', 'e0310000-0000-4000-8000-000000000303', (now() at time zone 'Asia/Ho_Chi_Minh')::date - 1, 'submitted', true, now() - interval '1 day', 'e0310000-0000-4000-8000-000000002561');
insert into public.spirit_weigh_lines (org_id, session_id, item_id, sealed_count, counted_ml) values
  ('e0310000-0000-4000-8000-000000000001', 'e0310000-0000-4000-8000-000000000901', 'e0310000-0000-4000-8000-000000000501', 1, 700), ('e0310000-0000-4000-8000-000000000001', 'e0310000-0000-4000-8000-000000000902', 'e0310000-0000-4000-8000-000000000501', 1, 700), ('e0310000-0000-4000-8000-000000000001', 'e0310000-0000-4000-8000-000000000903', 'e0310000-0000-4000-8000-000000000501', 1, 700);

-- Khong quyen
select set_config('request.jwt.claims', '{"sub":"e0310000-0000-4000-8000-000000002563","role":"authenticated"}', true);
select throws_ok($$select public.spirit_weigh_open('e0310000-0000-4000-8000-000000000201', 'e0310000-0000-4000-8000-000000000301')$$, '42501', 'ERR_FORBIDDEN:spirit.weigh.perform', 'khong co quyen can: khong mo phien');
select throws_ok($$select public.spirit_weigh_review_list('e0310000-0000-4000-8000-000000000201', null, null)$$, '42501', 'ERR_FORBIDDEN:spirit.weigh.review', 'khong co quyen xem ket qua');

-- Bartender: BAR1 (khop)
select set_config('request.jwt.claims', '{"sub":"e0310000-0000-4000-8000-000000002561","role":"authenticated"}', true);
select ok((public.spirit_weigh_open('e0310000-0000-4000-8000-000000000201', 'e0310000-0000-4000-8000-000000000301'))->>'id' is not null, 'mo phien hom nay');
select is((public.spirit_weigh_open('e0310000-0000-4000-8000-000000000201', 'e0310000-0000-4000-8000-000000000301'))->>'id', (select id::text from public.spirit_weigh_sessions where warehouse_id = 'e0310000-0000-4000-8000-000000000301' and status = 'open'), 'mo lai tra cung phien (idempotent)');
select throws_ok($$select public.spirit_weigh_save_line((select id from public.spirit_weigh_sessions where warehouse_id = 'e0310000-0000-4000-8000-000000000301' and status = 'open'), 'e0310000-0000-4000-8000-000000000501', 0, array[400]::numeric[])$$, 'P0001', 'ERR_INVALID_VALUE', 'can nhe hon vo chai: sai');
select throws_ok($$select public.spirit_weigh_save_line((select id from public.spirit_weigh_sessions where warehouse_id = 'e0310000-0000-4000-8000-000000000301' and status = 'open'), 'e0310000-0000-4000-8000-000000000503', 0, array[]::numeric[])$$, 'P0001', 'ERR_INVALID_VALUE', 'mat hang khong can duoc: sai');
select lives_ok($$select public.spirit_weigh_save_line((select id from public.spirit_weigh_sessions where warehouse_id = 'e0310000-0000-4000-8000-000000000301' and status = 'open'), 'e0310000-0000-4000-8000-000000000501', 0, array[735]::numeric[])$$, 'luu dong vodka (735 g)');
select is((select counted_ml from public.spirit_weigh_lines where session_id = (select id from public.spirit_weigh_sessions where warehouse_id = 'e0310000-0000-4000-8000-000000000301' and status = 'open') and item_id = 'e0310000-0000-4000-8000-000000000501'), 300.0000::numeric, '(735-450)/0,95 = 300 ml');
select throws_ok($$select public.spirit_weigh_submit((select id from public.spirit_weigh_sessions where warehouse_id = 'e0310000-0000-4000-8000-000000000301' and status = 'open'))$$, 'P0001', 'ERR_SPIRIT_INCOMPLETE', 'thieu dong whisky: chua nop duoc');
select lives_ok($$select public.spirit_weigh_save_line((select id from public.spirit_weigh_sessions where warehouse_id = 'e0310000-0000-4000-8000-000000000301' and status = 'open'), 'e0310000-0000-4000-8000-000000000502', 1, array[]::numeric[])$$, 'luu dong whisky (1 chai nguyen)');
select is((public.spirit_weigh_submit((select id from public.spirit_weigh_sessions where warehouse_id = 'e0310000-0000-4000-8000-000000000301' and status = 'open')))->>'status', 'submitted', 'BAR1: thuc dung = ly thuyet -> nop thang');
select throws_ok($$select public.spirit_weigh_save_line((select id from public.spirit_weigh_sessions where warehouse_id = 'e0310000-0000-4000-8000-000000000301' and business_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date), 'e0310000-0000-4000-8000-000000000501', 0, array[735]::numeric[])$$, 'P0001', 'ERR_INVALID_STATUS', 'phien da nop khong sua duoc');

-- BAR2: lech -> can lai
select public.spirit_weigh_open('e0310000-0000-4000-8000-000000000201', 'e0310000-0000-4000-8000-000000000302');
select public.spirit_weigh_save_line((select id from public.spirit_weigh_sessions where warehouse_id = 'e0310000-0000-4000-8000-000000000302' and business_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date), 'e0310000-0000-4000-8000-000000000501', 0, array[782.5]::numeric[]);
select public.spirit_weigh_save_line((select id from public.spirit_weigh_sessions where warehouse_id = 'e0310000-0000-4000-8000-000000000302' and business_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date), 'e0310000-0000-4000-8000-000000000502', 1, array[]::numeric[]);
select is((public.spirit_weigh_submit((select id from public.spirit_weigh_sessions where warehouse_id = 'e0310000-0000-4000-8000-000000000302' and business_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date)))->'recount_items', jsonb_build_array('e0310000-0000-4000-8000-000000000501'), 'BAR2: lech vuot nguong -> can lai vodka');
select ok(not ((public.spirit_weigh_today('e0310000-0000-4000-8000-000000000201', 'e0310000-0000-4000-8000-000000000302'))->'items'->0 ? 'variance_ml') and ((public.spirit_weigh_today('e0310000-0000-4000-8000-000000000201', 'e0310000-0000-4000-8000-000000000302'))->'items'->0->>'needs_recount')::boolean, 'man can lai: bao can lai, khong lo so lech');
select throws_ok($$select public.spirit_weigh_save_line((select id from public.spirit_weigh_sessions where warehouse_id = 'e0310000-0000-4000-8000-000000000302' and business_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date), 'e0310000-0000-4000-8000-000000000502', 2, array[]::numeric[])$$, 'P0001', 'ERR_INVALID_STATUS', 'khi can lai chi sua dong bi yeu cau');
select lives_ok($$select public.spirit_weigh_save_line((select id from public.spirit_weigh_sessions where warehouse_id = 'e0310000-0000-4000-8000-000000000302' and business_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date), 'e0310000-0000-4000-8000-000000000501', 0, array[735]::numeric[])$$, 'can lai vodka 735 g');
select is((public.spirit_weigh_submit((select id from public.spirit_weigh_sessions where warehouse_id = 'e0310000-0000-4000-8000-000000000302' and business_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date)))->>'status', 'submitted', 'BAR2: sau can lai khop -> nop');

-- BAR3: van lech sau can lai -> canh bao
select public.spirit_weigh_open('e0310000-0000-4000-8000-000000000201', 'e0310000-0000-4000-8000-000000000303');
select public.spirit_weigh_save_line((select id from public.spirit_weigh_sessions where warehouse_id = 'e0310000-0000-4000-8000-000000000303' and business_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date), 'e0310000-0000-4000-8000-000000000501', 0, array[782.5]::numeric[]);
select public.spirit_weigh_save_line((select id from public.spirit_weigh_sessions where warehouse_id = 'e0310000-0000-4000-8000-000000000303' and business_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date), 'e0310000-0000-4000-8000-000000000502', 1, array[]::numeric[]);
select public.spirit_weigh_submit((select id from public.spirit_weigh_sessions where warehouse_id = 'e0310000-0000-4000-8000-000000000303' and business_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date));
select public.spirit_weigh_save_line((select id from public.spirit_weigh_sessions where warehouse_id = 'e0310000-0000-4000-8000-000000000303' and business_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date), 'e0310000-0000-4000-8000-000000000501', 0, array[760]::numeric[]);
select is((public.spirit_weigh_submit((select id from public.spirit_weigh_sessions where warehouse_id = 'e0310000-0000-4000-8000-000000000303' and business_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date)))->>'status', 'submitted', 'BAR3: nop sau lan can lai thu hai');
select is((select count(*)::int from (select * from public.alerts where property_id = 'e0310000-0000-4000-8000-000000000201') as alerts where code = 'SPIRIT_VARIANCE'), 1, 'BAR3: co dung 1 canh bao SPIRIT_VARIANCE (BAR1/BAR2 khong co)');

-- Quan ly xem va huy
select set_config('request.jwt.claims', '{"sub":"e0310000-0000-4000-8000-000000002562","role":"authenticated"}', true);
select is(
  (select (l->>'variance_pct')::numeric from jsonb_array_elements(public.spirit_weigh_review_get((select id from public.spirit_weigh_sessions where warehouse_id = 'e0310000-0000-4000-8000-000000000302' and business_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date))->'lines') l where l->>'item_code' = 'RUOU_VODKA'),
  0.00::numeric, 'BAR2: lech sau can lai = 0%');
select is(
  (select (l->>'first_counted_ml')::numeric from jsonb_array_elements(public.spirit_weigh_review_get((select id from public.spirit_weigh_sessions where warehouse_id = 'e0310000-0000-4000-8000-000000000302' and business_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date))->'lines') l where l->>'item_code' = 'RUOU_VODKA'),
  350.0000::numeric, 'luu lan can dau tien (350 ml) o first_counted_ml');
select is((select jsonb_array_length(public.spirit_weigh_review_list('e0310000-0000-4000-8000-000000000201', null, null)->'sessions') from (select 1) x), 6, 'danh sach co 6 phien (3 chuan + 3 hom nay)');
select throws_ok($$select public.spirit_weigh_void((select id from public.spirit_weigh_sessions where warehouse_id = 'e0310000-0000-4000-8000-000000000301' and business_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date), 'ab')$$, 'P0001', 'ERR_INVALID_VALUE', 'huy thieu ly do');
select is((public.spirit_weigh_void((select id from public.spirit_weigh_sessions where warehouse_id = 'e0310000-0000-4000-8000-000000000301' and business_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date), 'Can nham chai'))->>'ok', 'true', 'huy phien co ly do');
select throws_ok($$select public.spirit_weigh_void((select id from public.spirit_weigh_sessions where warehouse_id = 'e0310000-0000-4000-8000-000000000301' and business_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date and status = 'voided'), 'Huy lan hai')$$, 'P0001', 'ERR_INVALID_STATUS', 'khong huy hai lan');

-- RLS: bartender khong doc truc tiep bang dong can
select set_config('request.jwt.claims', '{"sub":"e0310000-0000-4000-8000-000000002561","role":"authenticated"}', true);
set local role authenticated;
select is((select count(*)::int from public.spirit_weigh_lines), 0, 'bartender khong SELECT duoc bang dong can (mu)');
reset role;

select * from finish();
rollback;
