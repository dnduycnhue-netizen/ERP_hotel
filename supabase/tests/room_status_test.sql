-- Q308 pgTAP (M-09): trang thai phong buong phong.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(20);

insert into public.organizations (id, name) values ('e0308000-0000-4000-8000-000000000001', 'Q308 Org');
insert into public.legal_entities (id, org_id, code, name) values
  ('e0308000-0000-4000-8000-000000000101', 'e0308000-0000-4000-8000-000000000001', 'Q308', 'Entity Q308');
insert into public.properties (id, org_id, legal_entity_id, code, name, sod_profile) values
  ('e0308000-0000-4000-8000-000000000201', 'e0308000-0000-4000-8000-000000000001', 'e0308000-0000-4000-8000-000000000101', 'P3081', 'Property Q308', 'with_cc');
insert into public.room_types (id, property_id, code, name) values
  ('e0308000-0000-4000-8000-000000000301', 'e0308000-0000-4000-8000-000000000201', 'STD', 'Standard');
insert into public.rooms (id, property_id, room_type_id, room_no, floor, hk_status) values
  ('e0308000-0000-4000-8000-000000000401', 'e0308000-0000-4000-8000-000000000201', 'e0308000-0000-4000-8000-000000000301', '101', '1', 'dirty'),
  ('e0308000-0000-4000-8000-000000000402', 'e0308000-0000-4000-8000-000000000201', 'e0308000-0000-4000-8000-000000000301', '102', '1', 'cleaning'),
  ('e0308000-0000-4000-8000-000000000403', 'e0308000-0000-4000-8000-000000000201', 'e0308000-0000-4000-8000-000000000301', '103', '1', 'cleaning'),
  ('e0308000-0000-4000-8000-000000000404', 'e0308000-0000-4000-8000-000000000201', 'e0308000-0000-4000-8000-000000000301', '104', '1', 'clean'),
  ('e0308000-0000-4000-8000-000000000405', 'e0308000-0000-4000-8000-000000000201', 'e0308000-0000-4000-8000-000000000301', '105', '1', 'inspected');

insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data) values
  ('e0308000-0000-4000-8000-000000000a01', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'att-q308@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('e0308000-0000-4000-8000-000000000a02', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sup-q308@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('e0308000-0000-4000-8000-000000000a03', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sup2-q308@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('e0308000-0000-4000-8000-000000000a04', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'fd-q308@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('e0308000-0000-4000-8000-000000000a05', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'none-q308@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb);
insert into public.profiles (id, employee_code, full_name) values
  ('e0308000-0000-4000-8000-000000000a01', 'NV30801', 'Nhân viên buồng'),
  ('e0308000-0000-4000-8000-000000000a02', 'NV30802', 'Giám sát 1'),
  ('e0308000-0000-4000-8000-000000000a03', 'NV30803', 'Giám sát 2'),
  ('e0308000-0000-4000-8000-000000000a04', 'NV30804', 'Lễ tân'),
  ('e0308000-0000-4000-8000-000000000a05', 'NV30805', 'Không quyền')
on conflict (id) do update set employee_code = excluded.employee_code, full_name = excluded.full_name;

insert into public.roles (id, org_id, code, name_vi) values
  ('e0308000-0000-4000-8000-000000000601', 'e0308000-0000-4000-8000-000000000001', 'r_att308', 'NV buồng'),
  ('e0308000-0000-4000-8000-000000000602', 'e0308000-0000-4000-8000-000000000001', 'r_sup308', 'Giám sát'),
  ('e0308000-0000-4000-8000-000000000603', 'e0308000-0000-4000-8000-000000000001', 'r_fd308', 'Lễ tân'),
  ('e0308000-0000-4000-8000-000000000604', 'e0308000-0000-4000-8000-000000000001', 'r_none308', 'Không quyền');
insert into public.role_permissions (role_id, permission_code) values
  ('e0308000-0000-4000-8000-000000000601', 'room.status.view'),
  ('e0308000-0000-4000-8000-000000000601', 'room.status.update'),
  ('e0308000-0000-4000-8000-000000000602', 'room.status.view'),
  ('e0308000-0000-4000-8000-000000000602', 'room.status.update'),
  ('e0308000-0000-4000-8000-000000000602', 'room.status.inspect'),
  ('e0308000-0000-4000-8000-000000000602', 'room.status.oos'),
  ('e0308000-0000-4000-8000-000000000603', 'room.status.view'),
  ('e0308000-0000-4000-8000-000000000603', 'room.status.mark_dirty'),
  ('e0308000-0000-4000-8000-000000000604', 'supplier.score.view');
insert into public.user_property_roles (user_id, role_id, property_id) values
  ('e0308000-0000-4000-8000-000000000a01', 'e0308000-0000-4000-8000-000000000601', 'e0308000-0000-4000-8000-000000000201'),
  ('e0308000-0000-4000-8000-000000000a02', 'e0308000-0000-4000-8000-000000000602', 'e0308000-0000-4000-8000-000000000201'),
  ('e0308000-0000-4000-8000-000000000a03', 'e0308000-0000-4000-8000-000000000602', 'e0308000-0000-4000-8000-000000000201'),
  ('e0308000-0000-4000-8000-000000000a04', 'e0308000-0000-4000-8000-000000000603', 'e0308000-0000-4000-8000-000000000201'),
  ('e0308000-0000-4000-8000-000000000a05', 'e0308000-0000-4000-8000-000000000604', 'e0308000-0000-4000-8000-000000000201');

-- Nhan vien buong (a01)
select set_config('request.jwt.claims', '{"sub":"e0308000-0000-4000-8000-000000000a01","role":"authenticated"}', true);

select is((public.room_status_set('e0308000-0000-4000-8000-000000000401', 'cleaning'))->>'to', 'cleaning', 'NV buong: Bẩn -> Đang dọn');
select is(
  (select r->'next' from jsonb_array_elements(public.room_status_board('e0308000-0000-4000-8000-000000000201')->'rooms') r
    where r->>'room_no' = '101'),
  '["clean", "dirty"]'::jsonb,
  'board: phòng Đang dọn của NV buồng có next = clean, dirty');
select throws_ok($$select public.room_status_set('e0308000-0000-4000-8000-000000000404', 'inspected')$$, 'P0001', 'ERR_FORBIDDEN:room.status.inspect', 'NV buong khong co quyen kiem');
select throws_ok($$select public.room_status_set('e0308000-0000-4000-8000-000000000404', 'out_of_order', 'Hong dieu hoa')$$, 'P0001', 'ERR_FORBIDDEN:room.status.oos', 'NV buong khong dat duoc Hong');
select throws_ok($$select public.room_status_set('e0308000-0000-4000-8000-000000000401', 'cleaning')$$, 'P0001', 'ERR_INVALID_STATUS', 'dat dung trang thai hien tai bi chan');
select throws_ok($$select public.room_status_set('e0308000-0000-4000-8000-000000000401', 'bay_ba')$$, 'P0001', 'ERR_INVALID_VALUE', 'trang thai la bi chan');

-- Giam sat 1 (a02): SoD kiem phong
select set_config('request.jwt.claims', '{"sub":"e0308000-0000-4000-8000-000000000a02","role":"authenticated"}', true);
select is((public.room_status_set('e0308000-0000-4000-8000-000000000403', 'clean'))->>'to', 'clean', 'Giam sat dat Sach');
select throws_ok($$select public.room_status_set('e0308000-0000-4000-8000-000000000403', 'inspected')$$, 'P0001', 'ERR_SOD_ROOM_INSPECT', 'nguoi dat Sach khong tu kiem duoc');
select is((public.room_status_set('e0308000-0000-4000-8000-000000000404', 'inspected'))->>'to', 'inspected', 'phong Sach khong co su kien clean (du lieu cu) kiem duoc');
select throws_ok($$select public.room_status_set('e0308000-0000-4000-8000-000000000405', 'out_of_order', 'ab')$$, 'P0001', 'ERR_INVALID_VALUE', 'Hong thieu ly do (<5 ky tu)');
select is((public.room_status_set('e0308000-0000-4000-8000-000000000405', 'out_of_order', 'Hong dieu hoa'))->>'to', 'out_of_order', 'dat Hong co ly do');
select throws_ok($$select public.room_status_set('e0308000-0000-4000-8000-000000000405', 'clean')$$, 'P0001', 'ERR_INVALID_STATUS', 'Hong khong sang Sach truc tiep');
select is((public.room_status_set('e0308000-0000-4000-8000-000000000405', 'dirty'))->>'to', 'dirty', 'go Hong ve Bẩn');

-- Giam sat 2 (a03) kiem phong do a02 dat Sach
select set_config('request.jwt.claims', '{"sub":"e0308000-0000-4000-8000-000000000a03","role":"authenticated"}', true);
select is((public.room_status_set('e0308000-0000-4000-8000-000000000403', 'inspected'))->>'to', 'inspected', 'nguoi khac kiem duoc');

-- Le tan (a04)
select set_config('request.jwt.claims', '{"sub":"e0308000-0000-4000-8000-000000000a04","role":"authenticated"}', true);
select is((public.room_status_set('e0308000-0000-4000-8000-000000000403', 'dirty'))->>'to', 'dirty', 'le tan danh dau Bẩn sau tra phong');
select throws_ok($$select public.room_status_set('e0308000-0000-4000-8000-000000000403', 'cleaning')$$, 'P0001', 'ERR_INVALID_STATUS', 'le tan khong dan duoc phong');

-- Khong quyen (a05)
select set_config('request.jwt.claims', '{"sub":"e0308000-0000-4000-8000-000000000a05","role":"authenticated"}', true);
select throws_ok($$select public.room_status_board('e0308000-0000-4000-8000-000000000201')$$, 'P0001', 'ERR_FORBIDDEN:room.status.view', 'khong co quyen xem bang phong');

-- Toan ven: sua truc tiep va so cai
select set_config('request.jwt.claims', '', true);
select throws_ok($$update public.rooms set hk_status = 'clean' where id = 'e0308000-0000-4000-8000-000000000401'$$, 'P0001', 'ERR_FORBIDDEN:room.status.update', 'khong sua truc tiep hk_status');
select lives_ok($$update public.rooms set floor = '2' where id = 'e0308000-0000-4000-8000-000000000401'$$, 'sua tang van duoc (form Sua phong)');
select throws_ok($$update public.room_status_events set reason = 'x'$$, null, null, 'su kien khong sua duoc');

select * from finish();
rollback;
