-- Q314 pgTAP: tang mon (comp) co duyet + noi vao ly thuyet can ruou.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(20);

insert into public.organizations (id, name) values ('e0314000-0000-4000-8000-000000000001', 'Q314 Org');
insert into public.legal_entities (id, org_id, code, name) values ('e0314000-0000-4000-8000-000000000101', 'e0314000-0000-4000-8000-000000000001', 'Q314', 'Entity Q314');
insert into public.properties (id, org_id, legal_entity_id, code, name, sod_profile) values ('e0314000-0000-4000-8000-000000000201', 'e0314000-0000-4000-8000-000000000001', 'e0314000-0000-4000-8000-000000000101', 'P3141', 'Property Q314', 'with_cc');
insert into public.uoms (code, name_vi) values ('ml', 'Mililit'), ('chai', 'Chai') on conflict do nothing;
insert into public.item_groups (id, org_id, code_prefix, name, kind) values ('e0314000-0000-4000-8000-000000000401', 'e0314000-0000-4000-8000-000000000001', 'RUOU', 'Rượu', 'beverage');
insert into public.items (id, org_id, code, name, group_id, stock_uom, recipe_uom, stock_to_recipe, tare_g, density_g_ml, is_key_item, track_lot, shelf_life_days, allowed_channels) values
  ('e0314000-0000-4000-8000-000000000501', 'e0314000-0000-4000-8000-000000000001', 'RUOU_VODKA', 'Vodka', 'e0314000-0000-4000-8000-000000000401', 'chai', 'ml', 700, 450, 0.95, true, false, null, array['contract','market']);
insert into public.outlet_types (id, org_id, code, name) values ('e0314000-0000-4000-8000-000000000801', 'e0314000-0000-4000-8000-000000000001', 'BAR', 'Quầy bar');
insert into public.outlets (id, property_id, outlet_type_id, code, name) values ('e0314000-0000-4000-8000-000000000802', 'e0314000-0000-4000-8000-000000000201', 'e0314000-0000-4000-8000-000000000801', 'BAR', 'Quầy bar');
insert into public.warehouses (id, property_id, code, name, kind, outlet_id) values ('e0314000-0000-4000-8000-000000000301', 'e0314000-0000-4000-8000-000000000201', 'BAR1', 'Quầy bar 1', 'outlet', 'e0314000-0000-4000-8000-000000000802');

insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data) values
  ('e0314000-0000-4000-8000-000000002561', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'bar-q314@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('e0314000-0000-4000-8000-000000002562', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'mgr-q314@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('e0314000-0000-4000-8000-000000002563', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'both-q314@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('e0314000-0000-4000-8000-000000002564', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'non-q314@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb);
insert into public.profiles (id, employee_code, full_name) values
  ('e0314000-0000-4000-8000-000000002561', 'NV31401', 'Bartender'), ('e0314000-0000-4000-8000-000000002562', 'NV31402', 'Quản lý'), ('e0314000-0000-4000-8000-000000002563', 'NV31403', 'Trưởng bộ phận'), ('e0314000-0000-4000-8000-000000002564', 'NV31404', 'Không quyền')
on conflict (id) do update set employee_code = excluded.employee_code, full_name = excluded.full_name;
insert into public.roles (id, org_id, code, name_vi) values
  ('e0314000-0000-4000-8000-000000000601', 'e0314000-0000-4000-8000-000000000001', 'r_bar314', 'Bartender'), ('e0314000-0000-4000-8000-000000000602', 'e0314000-0000-4000-8000-000000000001', 'r_mgr314', 'Quản lý'),
  ('e0314000-0000-4000-8000-000000000603', 'e0314000-0000-4000-8000-000000000001', 'r_both314', 'Trưởng BP'), ('e0314000-0000-4000-8000-000000000604', 'e0314000-0000-4000-8000-000000000001', 'r_none314', 'Không quyền');
insert into public.role_permissions (role_id, permission_code) values
  ('e0314000-0000-4000-8000-000000000601', 'restaurant.comp.request'), ('e0314000-0000-4000-8000-000000000601', 'spirit.weigh.perform'),
  ('e0314000-0000-4000-8000-000000000602', 'restaurant.comp.approve'),
  ('e0314000-0000-4000-8000-000000000603', 'restaurant.comp.request'), ('e0314000-0000-4000-8000-000000000603', 'restaurant.comp.approve'),
  ('e0314000-0000-4000-8000-000000000604', 'supplier.score.view');
insert into public.user_property_roles (user_id, role_id, property_id) values
  ('e0314000-0000-4000-8000-000000002561', 'e0314000-0000-4000-8000-000000000601', 'e0314000-0000-4000-8000-000000000201'), ('e0314000-0000-4000-8000-000000002562', 'e0314000-0000-4000-8000-000000000602', 'e0314000-0000-4000-8000-000000000201'), ('e0314000-0000-4000-8000-000000002563', 'e0314000-0000-4000-8000-000000000603', 'e0314000-0000-4000-8000-000000000201'), ('e0314000-0000-4000-8000-000000002564', 'e0314000-0000-4000-8000-000000000604', 'e0314000-0000-4000-8000-000000000201');

select set_config('app.restaurant_guard_bypass', 'on', true);
insert into public.recipes (id, org_id, code, name, kind, sale_price) values
  ('e0314000-0000-4000-8000-000000000701', 'e0314000-0000-4000-8000-000000000001', 'COCKTAIL1', 'Vodka tonic', 'dish', 50000),
  ('e0314000-0000-4000-8000-000000000703', 'e0314000-0000-4000-8000-000000000001', 'OFF1', 'Món ngừng bán', 'dish', 10000);
update public.recipes set is_active = false where id = 'e0314000-0000-4000-8000-000000000703';
insert into public.recipe_versions (id, org_id, recipe_id, version_no, valid_from, status) values
  ('e0314000-0000-4000-8000-000000000702', 'e0314000-0000-4000-8000-000000000001', 'e0314000-0000-4000-8000-000000000701', 1, current_date - 30, 'active');
insert into public.recipe_lines (org_id, version_id, item_id, qty, uom) values ('e0314000-0000-4000-8000-000000000001', 'e0314000-0000-4000-8000-000000000702', 'e0314000-0000-4000-8000-000000000501', 40, 'ml');
select set_config('app.restaurant_guard_bypass', 'off', true);

-- Khong quyen
select set_config('request.jwt.claims', '{"sub":"e0314000-0000-4000-8000-000000002564","role":"authenticated"}', true);
select throws_ok($$select public.comp_request('e0314000-0000-4000-8000-000000000201', 'e0314000-0000-4000-8000-000000000701', 1, 'vip')$$, '42501', 'ERR_FORBIDDEN:restaurant.comp.request', 'khong co quyen ghi comp');
select throws_ok($$select public.comp_list('e0314000-0000-4000-8000-000000000201', null, null)$$, '42501', 'ERR_FORBIDDEN:restaurant.comp.request', 'khong co quyen xem danh sach');

-- Bartender ghi comp
select set_config('request.jwt.claims', '{"sub":"e0314000-0000-4000-8000-000000002561","role":"authenticated"}', true);
select is((select (public.comp_request('e0314000-0000-4000-8000-000000000201', 'e0314000-0000-4000-8000-000000000701', 3, 'vip', 'Khach VIP'))->>'ok'), 'true', 'ghi comp hop le');
select is((select value_amount from (select * from public.dish_comps where property_id = 'e0314000-0000-4000-8000-000000000201') as dish_comps where recipe_id = 'e0314000-0000-4000-8000-000000000701' order by requested_at limit 1), 150000.00::numeric, 'gia tri = 3 x 50.000');
select throws_ok($$select public.comp_request('e0314000-0000-4000-8000-000000000201', 'e0314000-0000-4000-8000-000000000701', 0, 'vip')$$, 'P0001', 'ERR_INVALID_VALUE', 'so luong 0 bi chan');
select throws_ok($$select public.comp_request('e0314000-0000-4000-8000-000000000201', 'e0314000-0000-4000-8000-000000000701', 1, 'other')$$, 'P0001', 'ERR_INVALID_VALUE', 'ly do Khac can ghi chu');
select throws_ok($$select public.comp_request('e0314000-0000-4000-8000-000000000201', 'e0314000-0000-4000-8000-000000000701', 1, 'vip', null, (now() at time zone 'Asia/Ho_Chi_Minh')::date + 1)$$, 'P0001', 'ERR_INVALID_VALUE', 'khong ghi ngay tuong lai');
select throws_ok($$select public.comp_request('e0314000-0000-4000-8000-000000000201', 'e0314000-0000-4000-8000-000000000701', 1, 'vip', null, (now() at time zone 'Asia/Ho_Chi_Minh')::date - 3)$$, 'P0001', 'ERR_INVALID_VALUE', 'khong lui qua 2 ngay');
select throws_ok($$select public.comp_request('e0314000-0000-4000-8000-000000000201', 'e0314000-0000-4000-8000-000000000703', 1, 'vip')$$, 'P0001', 'ERR_INVALID_VALUE', 'mon ngung ban bi chan');
select throws_ok($$select public.comp_decide((select id from (select * from public.dish_comps where property_id = 'e0314000-0000-4000-8000-000000000201') as dish_comps limit 1), true)$$, '42501', 'ERR_FORBIDDEN:restaurant.comp.approve', 'nguoi ghi khong co quyen duyet');

-- Quan ly duyet / tu choi
select set_config('request.jwt.claims', '{"sub":"e0314000-0000-4000-8000-000000002562","role":"authenticated"}', true);
select throws_ok($$select public.comp_decide((select id from (select * from public.dish_comps where property_id = 'e0314000-0000-4000-8000-000000000201') as dish_comps order by requested_at limit 1), false)$$, 'P0001', 'ERR_INVALID_VALUE', 'tu choi can ly do >= 5 ky tu');
select is((public.comp_decide((select id from (select * from public.dish_comps where property_id = 'e0314000-0000-4000-8000-000000000201') as dish_comps order by requested_at limit 1), true))->>'status', 'approved', 'quan ly duyet comp');
select throws_ok($$select public.comp_decide((select id from (select * from public.dish_comps where property_id = 'e0314000-0000-4000-8000-000000000201') as dish_comps order by requested_at limit 1), true)$$, 'P0001', 'ERR_INVALID_STATUS', 'khong duyet hai lan');
select is((public.comp_list('e0314000-0000-4000-8000-000000000201', null, null)->'totals'->>'approved_value')::numeric, 150000::numeric, 'tong gia tri tang da duyet');

-- SoD: nguoi ghi khong tu duyet
select set_config('request.jwt.claims', '{"sub":"e0314000-0000-4000-8000-000000002563","role":"authenticated"}', true);
select public.comp_request('e0314000-0000-4000-8000-000000000201', 'e0314000-0000-4000-8000-000000000701', 1, 'tasting');
select throws_ok($$select public.comp_decide((select id from (select * from public.dish_comps where property_id = 'e0314000-0000-4000-8000-000000000201') as dish_comps where requested_by = 'e0314000-0000-4000-8000-000000002563' limit 1), true)$$, 'P0001', 'ERR_SOD_COMP_APPROVE', 'SoD: nguoi ghi khong tu duyet');
select is((public.comp_cancel((select id from (select * from public.dish_comps where property_id = 'e0314000-0000-4000-8000-000000000201') as dish_comps where requested_by = 'e0314000-0000-4000-8000-000000002563' limit 1)))->>'ok', 'true', 'nguoi ghi huy comp cua minh khi con cho duyet');

-- Bartender khong huy comp da duyet
select set_config('request.jwt.claims', '{"sub":"e0314000-0000-4000-8000-000000002561","role":"authenticated"}', true);
select throws_ok($$select public.comp_cancel((select id from (select * from public.dish_comps where property_id = 'e0314000-0000-4000-8000-000000000201') as dish_comps where status = 'approved' limit 1))$$, 'P0001', 'ERR_INVALID_STATUS', 'khong huy comp da duyet');

-- Tich hop can ruou: comp da duyet hom nay = 3 + 10 phan x 40 ml = 520 ml ly thuyet
insert into public.spirit_weigh_sessions (id, org_id, legal_entity_id, property_id, warehouse_id, business_date, status, is_baseline, submitted_at, submitted_by) values
  ('e0314000-0000-4000-8000-000000000901', 'e0314000-0000-4000-8000-000000000001', 'e0314000-0000-4000-8000-000000000101', 'e0314000-0000-4000-8000-000000000201', 'e0314000-0000-4000-8000-000000000301', (now() at time zone 'Asia/Ho_Chi_Minh')::date - 1, 'submitted', true, now() - interval '1 day', 'e0314000-0000-4000-8000-000000002561');
insert into public.spirit_weigh_lines (org_id, session_id, item_id, sealed_count, counted_ml) values ('e0314000-0000-4000-8000-000000000001', 'e0314000-0000-4000-8000-000000000901', 'e0314000-0000-4000-8000-000000000501', 1, 700);
select public.comp_request('e0314000-0000-4000-8000-000000000201', 'e0314000-0000-4000-8000-000000000701', 10, 'marketing');
select set_config('request.jwt.claims', '{"sub":"e0314000-0000-4000-8000-000000002562","role":"authenticated"}', true);
select public.comp_decide((select id from (select * from public.dish_comps where property_id = 'e0314000-0000-4000-8000-000000000201') as dish_comps where qty = 10 limit 1), true);
select set_config('request.jwt.claims', '{"sub":"e0314000-0000-4000-8000-000000002561","role":"authenticated"}', true);
select public.spirit_weigh_open('e0314000-0000-4000-8000-000000000201', 'e0314000-0000-4000-8000-000000000301');
select public.spirit_weigh_save_line((select id from public.spirit_weigh_sessions where warehouse_id = 'e0314000-0000-4000-8000-000000000301' and business_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date), 'e0314000-0000-4000-8000-000000000501', 0, array[(450 + 180 * 0.95)::numeric]);
select is((public.spirit_weigh_submit((select id from public.spirit_weigh_sessions where warehouse_id = 'e0314000-0000-4000-8000-000000000301' and business_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date)))->>'status', 'submitted', 'can ruou: comp da duyet 520 ml khop thuc dung 520 ml -> nop thang (khong can lai)');
select is((select theoretical_ml from public.spirit_weigh_lines where session_id = (select id from public.spirit_weigh_sessions where warehouse_id = 'e0314000-0000-4000-8000-000000000301' and business_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date) and item_id = 'e0314000-0000-4000-8000-000000000501'), 520.0000::numeric, 'ly thuyet = (3 + 10) phan comp x 40 ml');

-- RLS
select set_config('request.jwt.claims', '{"sub":"e0314000-0000-4000-8000-000000002564","role":"authenticated"}', true);
set local role authenticated;
select is((select count(*)::int from (select * from public.dish_comps where property_id = 'e0314000-0000-4000-8000-000000000201') as dish_comps), 0, 'khong co quyen khong SELECT duoc bang comp');
reset role;

select * from finish();
rollback;
