-- Q322 pgTAP: do vai / giat la (gui giat, nhan lai mu, SoD, canh bao thieu).
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(42);

insert into public.organizations (id, name) values ('f0322000-0000-4000-8000-000000000001', 'Q322 Org');
insert into public.legal_entities (id, org_id, code, name) values ('f0322000-0000-4000-8000-000000000101', 'f0322000-0000-4000-8000-000000000001', 'Q322', 'Entity Q322');
insert into public.properties (id, org_id, legal_entity_id, code, name, sod_profile) values ('f0322000-0000-4000-8000-000000000201', 'f0322000-0000-4000-8000-000000000001', 'f0322000-0000-4000-8000-000000000101', 'P3221', 'Property Q322', 'with_cc');
insert into public.uoms (code, name_vi) values ('cai', 'Cái') on conflict do nothing;
insert into public.item_groups (id, org_id, code_prefix, name, kind) values ('f0322000-0000-4000-8000-000000000401', 'f0322000-0000-4000-8000-000000000001', 'VAI', 'Đồ vải', 'linen'), ('f0322000-0000-4000-8000-000000000402', 'f0322000-0000-4000-8000-000000000001', 'GAO', 'Gạo', 'food');
insert into public.items (id, org_id, code, name, group_id, stock_uom) values ('f0322000-0000-4000-8000-000000000411', 'f0322000-0000-4000-8000-000000000001', 'KHAN', 'Khăn tắm', 'f0322000-0000-4000-8000-000000000401', 'cai'), ('f0322000-0000-4000-8000-000000000412', 'f0322000-0000-4000-8000-000000000001', 'GA', 'Ga giường', 'f0322000-0000-4000-8000-000000000401', 'cai'), ('f0322000-0000-4000-8000-000000000413', 'f0322000-0000-4000-8000-000000000001', 'GAO1', 'Gạo', 'f0322000-0000-4000-8000-000000000402', 'cai');
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data) values
  ('f0322000-0000-4000-8000-000000002561', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'snd-q322@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('f0322000-0000-4000-8000-000000002562', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rcv-q322@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('f0322000-0000-4000-8000-000000002563', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'both-q322@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('f0322000-0000-4000-8000-000000002564', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'mgr-q322@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('f0322000-0000-4000-8000-000000002565', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'vw-q322@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('f0322000-0000-4000-8000-000000002566', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'non-q322@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb);
insert into public.profiles (id, employee_code, full_name) values ('f0322000-0000-4000-8000-000000002561', 'NV32201', 'User snd'), ('f0322000-0000-4000-8000-000000002562', 'NV32202', 'User rcv'), ('f0322000-0000-4000-8000-000000002563', 'NV32203', 'User both'), ('f0322000-0000-4000-8000-000000002564', 'NV32204', 'User mgr'), ('f0322000-0000-4000-8000-000000002565', 'NV32205', 'User vw'), ('f0322000-0000-4000-8000-000000002566', 'NV32206', 'User non')
on conflict (id) do update set employee_code = excluded.employee_code, full_name = excluded.full_name;
insert into public.roles (id, org_id, code, name_vi) values ('f0322000-0000-4000-8000-000000000601', 'f0322000-0000-4000-8000-000000000001', 'r_snd322', 'Vai snd'), ('f0322000-0000-4000-8000-000000000602', 'f0322000-0000-4000-8000-000000000001', 'r_rcv322', 'Vai rcv'), ('f0322000-0000-4000-8000-000000000603', 'f0322000-0000-4000-8000-000000000001', 'r_both322', 'Vai both'), ('f0322000-0000-4000-8000-000000000604', 'f0322000-0000-4000-8000-000000000001', 'r_mgr322', 'Vai mgr'), ('f0322000-0000-4000-8000-000000000605', 'f0322000-0000-4000-8000-000000000001', 'r_vw322', 'Vai vw'), ('f0322000-0000-4000-8000-000000000606', 'f0322000-0000-4000-8000-000000000001', 'r_non322', 'Vai non');
insert into public.role_permissions (role_id, permission_code) values ('f0322000-0000-4000-8000-000000000601', 'linen.send'), ('f0322000-0000-4000-8000-000000000602', 'linen.receive'), ('f0322000-0000-4000-8000-000000000603', 'linen.send'), ('f0322000-0000-4000-8000-000000000603', 'linen.receive'), ('f0322000-0000-4000-8000-000000000604', 'linen.manage'), ('f0322000-0000-4000-8000-000000000605', 'linen.view'), ('f0322000-0000-4000-8000-000000000606', 'supplier.score.view');
insert into public.user_property_roles (user_id, role_id, property_id) values ('f0322000-0000-4000-8000-000000002561', 'f0322000-0000-4000-8000-000000000601', 'f0322000-0000-4000-8000-000000000201'), ('f0322000-0000-4000-8000-000000002562', 'f0322000-0000-4000-8000-000000000602', 'f0322000-0000-4000-8000-000000000201'), ('f0322000-0000-4000-8000-000000002563', 'f0322000-0000-4000-8000-000000000603', 'f0322000-0000-4000-8000-000000000201'), ('f0322000-0000-4000-8000-000000002564', 'f0322000-0000-4000-8000-000000000604', 'f0322000-0000-4000-8000-000000000201'), ('f0322000-0000-4000-8000-000000002565', 'f0322000-0000-4000-8000-000000000605', 'f0322000-0000-4000-8000-000000000201'), ('f0322000-0000-4000-8000-000000002566', 'f0322000-0000-4000-8000-000000000606', 'f0322000-0000-4000-8000-000000000201');

select set_config('request.jwt.claims', '{"sub":"f0322000-0000-4000-8000-000000002566","role":"authenticated"}', true);
select throws_ok($$select public.linen_send('f0322000-0000-4000-8000-000000000201', 'Giặt A', null, '[{"item_id":"f0322000-0000-4000-8000-000000000411","qty":1}]'::jsonb)$$, '42501', 'ERR_FORBIDDEN:linen.send', 'khong quyen gui giat');
select throws_ok($$select public.linen_list('f0322000-0000-4000-8000-000000000201')$$, '42501', 'ERR_FORBIDDEN:linen.receive', 'khong quyen xem danh sach');
select set_config('request.jwt.claims', '{"sub":"f0322000-0000-4000-8000-000000002561","role":"authenticated"}', true);
select is((select jsonb_array_length(public.linen_form_options('f0322000-0000-4000-8000-000000000201')->'items')), 2, 'danh sach chi gom do vai (khong gom gao)');
select throws_ok($$select public.linen_send('f0322000-0000-4000-8000-000000000201', 'Giặt A', null, '[]'::jsonb)$$, 'P0001', 'ERR_INVALID_VALUE', 'phieu rong');
select throws_ok($$select public.linen_send('f0322000-0000-4000-8000-000000000201', 'Giặt A', null, '[{"item_id":"f0322000-0000-4000-8000-000000000413","qty":5}]'::jsonb)$$, 'P0001', 'ERR_ITEM_NOT_FOUND', 'mat hang khong phai do vai');
select throws_ok($$select public.linen_send('f0322000-0000-4000-8000-000000000201', 'Giặt A', null, '[{"item_id":"f0322000-0000-4000-8000-000000000411","qty":5},{"item_id":"f0322000-0000-4000-8000-000000000411","qty":6}]'::jsonb)$$, 'P0001', 'ERR_INVALID_VALUE', 'trung mat hang');
select throws_ok($$select public.linen_send('f0322000-0000-4000-8000-000000000201', 'Giặt A', null, '[{"item_id":"f0322000-0000-4000-8000-000000000411","qty":0}]'::jsonb)$$, 'P0001', 'ERR_INVALID_VALUE', 'so luong 0');
select throws_ok($$select public.linen_send('f0322000-0000-4000-8000-000000000201', 'G', null, '[{"item_id":"f0322000-0000-4000-8000-000000000411","qty":5}]'::jsonb)$$, 'P0001', 'ERR_INVALID_VALUE', 'ten noi giat qua ngan');
select lives_ok($$select public.linen_send('f0322000-0000-4000-8000-000000000201', 'Giặt Hội An', 'Lô A', '[{"item_id":"f0322000-0000-4000-8000-000000000411","qty":100},{"item_id":"f0322000-0000-4000-8000-000000000412","qty":50}]'::jsonb)$$, 'gui giat lo A');
select is((select count(*)::int from public.linen_batch_lines where batch_id in (select id from public.linen_batches where property_id = 'f0322000-0000-4000-8000-000000000201')), 2, 'lo A co 2 dong');
select ok((select doc_no like 'LND%' from (select * from public.linen_batches where property_id = 'f0322000-0000-4000-8000-000000000201') as linen_batches where note = 'Lô A'), 'so phieu LND');
select set_config('q322.a', (select id::text from (select * from public.linen_batches where property_id = 'f0322000-0000-4000-8000-000000000201') as linen_batches where note = 'Lô A'), true);
select set_config('request.jwt.claims', '{"sub":"f0322000-0000-4000-8000-000000002562","role":"authenticated"}', true);
select is((select (public.linen_get(current_setting('q322.a')::uuid)->'lines'->0->>'qty_sent')), null, 'nguoi nhan mu khong thay so luong gui');
select is((select (public.linen_list('f0322000-0000-4000-8000-000000000201')->'batches'->0->>'total_sent')), null, 'danh sach: tong gui bi che');
set local role authenticated;
select is((select count(*)::int from public.linen_batch_lines), 0, 'nguoi nhan mu khong SELECT duoc dong chi tiet');
reset role;
select throws_ok($$select public.linen_receive(current_setting('q322.a')::uuid, '[{"item_id":"f0322000-0000-4000-8000-000000000411","good":100,"damaged":0}]'::jsonb)$$, 'P0001', 'ERR_INVALID_VALUE', 'nhan thieu dong');
select throws_ok($$select public.linen_receive(current_setting('q322.a')::uuid, '[{"item_id":"f0322000-0000-4000-8000-000000000411","good":99,"damaged":2},{"item_id":"f0322000-0000-4000-8000-000000000412","good":50,"damaged":0}]'::jsonb)$$, 'P0001', 'ERR_LINEN_OVER', 'dem nhieu hon da gui');
select lives_ok($$select public.linen_receive(current_setting('q322.a')::uuid, '[{"item_id":"f0322000-0000-4000-8000-000000000411","good":95,"damaged":2},{"item_id":"f0322000-0000-4000-8000-000000000412","good":50,"damaged":0}]'::jsonb)$$, 'nhan lai lo A (thieu 3/150 = 2%)');
select is((select status || ':' || loss_pct::text from (select * from public.linen_batches where property_id = 'f0322000-0000-4000-8000-000000000201') as linen_batches where id = current_setting('q322.a')::uuid), 'received:2.00', 'lo A da nhan, ty le thieu 2.00');
select is((select (x->>'qty_sent')::numeric from jsonb_array_elements(public.linen_get(current_setting('q322.a')::uuid)->'lines') x where x->>'code' = 'KHAN'), 100.0000, 'nhan xong thi thay so luong gui');
select throws_ok($$select public.linen_receive(current_setting('q322.a')::uuid, '[{"item_id":"f0322000-0000-4000-8000-000000000411","good":95,"damaged":2},{"item_id":"f0322000-0000-4000-8000-000000000412","good":50,"damaged":0}]'::jsonb)$$, 'P0001', 'ERR_INVALID_STATUS', 'khong nhan lai lan hai');
select is((select count(*)::int from (select * from public.alerts where property_id = 'f0322000-0000-4000-8000-000000000201') as alerts where code = 'LINEN_LOSS'), 0, '2% chua canh bao');
select set_config('request.jwt.claims', '{"sub":"f0322000-0000-4000-8000-000000002563","role":"authenticated"}', true);
select lives_ok($$select public.linen_send('f0322000-0000-4000-8000-000000000201', 'Giặt Hội An', 'Lô B', '[{"item_id":"f0322000-0000-4000-8000-000000000411","qty":100}]'::jsonb)$$, 'both gui lo B');
select set_config('q322.b', (select id::text from (select * from public.linen_batches where property_id = 'f0322000-0000-4000-8000-000000000201') as linen_batches where note = 'Lô B'), true);
select throws_ok($$select public.linen_receive(current_setting('q322.b')::uuid, '[{"item_id":"f0322000-0000-4000-8000-000000000411","good":100,"damaged":0}]'::jsonb)$$, 'P0001', 'ERR_SOD_LINEN_RECEIVE', 'nguoi gui khong tu nhan');
select set_config('request.jwt.claims', '{"sub":"f0322000-0000-4000-8000-000000002562","role":"authenticated"}', true);
select lives_ok($$select public.linen_receive(current_setting('q322.b')::uuid, '[{"item_id":"f0322000-0000-4000-8000-000000000411","good":80,"damaged":5}]'::jsonb)$$, 'nguoi khac nhan lo B (thieu 15%)');
select is((select severity from (select * from public.alerts where property_id = 'f0322000-0000-4000-8000-000000000201') as alerts where code = 'LINEN_LOSS'), 'red', 'thieu 15% canh bao do');
select is((select count(*)::int from (select * from public.alerts where property_id = 'f0322000-0000-4000-8000-000000000201') as alerts where code = 'LINEN_LOSS'), 1, 'dung 1 canh bao');
select set_config('request.jwt.claims', '{"sub":"f0322000-0000-4000-8000-000000002561","role":"authenticated"}', true);
select lives_ok($$select public.linen_send('f0322000-0000-4000-8000-000000000201', 'Giặt Hội An', 'Lô C', '[{"item_id":"f0322000-0000-4000-8000-000000000412","qty":20}]'::jsonb)$$, 'gui lo C');
select lives_ok($$select public.linen_send('f0322000-0000-4000-8000-000000000201', 'Giặt Hội An', 'Lô D', '[{"item_id":"f0322000-0000-4000-8000-000000000412","qty":10}]'::jsonb)$$, 'gui lo D');
select set_config('q322.c', (select id::text from (select * from public.linen_batches where property_id = 'f0322000-0000-4000-8000-000000000201') as linen_batches where note = 'Lô C'), true);
select set_config('q322.d', (select id::text from (select * from public.linen_batches where property_id = 'f0322000-0000-4000-8000-000000000201') as linen_batches where note = 'Lô D'), true);
select set_config('request.jwt.claims', '{"sub":"f0322000-0000-4000-8000-000000002562","role":"authenticated"}', true);
select throws_ok($$select public.linen_cancel(current_setting('q322.c')::uuid, 'Nhập sai số lượng')$$, '42501', 'ERR_FORBIDDEN:linen.manage', 'nguoi nhan khong huy duoc');
select set_config('request.jwt.claims', '{"sub":"f0322000-0000-4000-8000-000000002561","role":"authenticated"}', true);
select throws_ok($$select public.linen_cancel(current_setting('q322.c')::uuid, 'sai')$$, 'P0001', 'ERR_INVALID_VALUE', 'ly do huy qua ngan');
select lives_ok($$select public.linen_cancel(current_setting('q322.c')::uuid, 'Nhập sai số lượng')$$, 'nguoi gui huy lo C');
select throws_ok($$select public.linen_cancel(current_setting('q322.c')::uuid, 'Huỷ lần hai')$$, 'P0001', 'ERR_INVALID_STATUS', 'khong huy hai lan');
select throws_ok($$select public.linen_cancel(current_setting('q322.a')::uuid, 'Huỷ phiếu đã nhận')$$, 'P0001', 'ERR_INVALID_STATUS', 'khong huy phieu da nhan');
select set_config('request.jwt.claims', '{"sub":"f0322000-0000-4000-8000-000000002564","role":"authenticated"}', true);
select lives_ok($$select public.linen_cancel(current_setting('q322.d')::uuid, 'Quản lý hủy phiếu')$$, 'quan ly huy lo D');
select set_config('request.jwt.claims', '{"sub":"f0322000-0000-4000-8000-000000002562","role":"authenticated"}', true);
select throws_ok($$select public.linen_receive(current_setting('q322.c')::uuid, '[{"item_id":"f0322000-0000-4000-8000-000000000412","good":20,"damaged":0}]'::jsonb)$$, 'P0001', 'ERR_INVALID_STATUS', 'khong nhan phieu da huy');
select set_config('request.jwt.claims', '{"sub":"f0322000-0000-4000-8000-000000002565","role":"authenticated"}', true);
select is((select jsonb_array_length(public.linen_list('f0322000-0000-4000-8000-000000000201')->'batches')), 4, 'nguoi xem thay ca 4 phieu');
select is((select (x->>'missing')::numeric from jsonb_array_elements(public.linen_summary('f0322000-0000-4000-8000-000000000201')->'items') x where x->>'code' = 'KHAN'), 18.0000, 'bao cao: khan thieu 3 + 15 = 18');
select is((select (x->>'loss_pct')::numeric from jsonb_array_elements(public.linen_summary('f0322000-0000-4000-8000-000000000201')->'items') x where x->>'code' = 'KHAN'), 9.00, 'bao cao: khan thieu 9%');
select is((select jsonb_array_length(public.linen_summary('f0322000-0000-4000-8000-000000000201')->'items')), 2, 'bao cao 2 mat hang (chi phieu da nhan)');
select set_config('request.jwt.claims', '{"sub":"f0322000-0000-4000-8000-000000002562","role":"authenticated"}', true);
select throws_ok($$select public.linen_summary('f0322000-0000-4000-8000-000000000201')$$, '42501', 'ERR_FORBIDDEN:linen.view', 'nguoi nhan mu khong xem bao cao');
select set_config('request.jwt.claims', '{"sub":"f0322000-0000-4000-8000-000000002566","role":"authenticated"}', true);
select throws_ok($$select public.linen_get(current_setting('q322.a')::uuid)$$, 'P0001', 'ERR_LINEN_NOT_FOUND', 'khong quyen khong xem chi tiet');
set local role authenticated;
select is((select count(*)::int from (select * from public.linen_batches where property_id = 'f0322000-0000-4000-8000-000000000201') as linen_batches), 0, 'khong quyen khong SELECT duoc bang phieu');
reset role;

select * from finish();
rollback;
