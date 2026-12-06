-- Q320 pgTAP: phieu sua chua (bao tri).
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(27);

insert into public.organizations (id, name) values ('e0320000-0000-4000-8000-000000000001', 'Q320 Org');
insert into public.legal_entities (id, org_id, code, name) values ('e0320000-0000-4000-8000-000000000101', 'e0320000-0000-4000-8000-000000000001', 'Q320', 'Entity Q320');
insert into public.properties (id, org_id, legal_entity_id, code, name, sod_profile) values ('e0320000-0000-4000-8000-000000000201', 'e0320000-0000-4000-8000-000000000001', 'e0320000-0000-4000-8000-000000000101', 'P3201', 'Property Q320', 'with_cc');
insert into public.room_types (id, property_id, code, name) values ('e0320000-0000-4000-8000-000000000301', 'e0320000-0000-4000-8000-000000000201', 'STD', 'Standard');
insert into public.rooms (id, property_id, room_type_id, room_no, floor) values
  ('e0320000-0000-4000-8000-000000000401', 'e0320000-0000-4000-8000-000000000201', 'e0320000-0000-4000-8000-000000000301', '101', '1'), ('e0320000-0000-4000-8000-000000000402', 'e0320000-0000-4000-8000-000000000201', 'e0320000-0000-4000-8000-000000000301', '102', '1');
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data) values
  ('e0320000-0000-4000-8000-000000002561', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rep-q320@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('e0320000-0000-4000-8000-000000002562', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'eng-q320@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('e0320000-0000-4000-8000-000000002563', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'eng2-q320@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('e0320000-0000-4000-8000-000000002564', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'mgr-q320@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('e0320000-0000-4000-8000-000000002565', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'vw-q320@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('e0320000-0000-4000-8000-000000002566', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'non-q320@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb);
insert into public.profiles (id, employee_code, full_name) values ('e0320000-0000-4000-8000-000000002561', 'NV32001', 'User rep'), ('e0320000-0000-4000-8000-000000002562', 'NV32002', 'User eng'), ('e0320000-0000-4000-8000-000000002563', 'NV32003', 'User eng2'), ('e0320000-0000-4000-8000-000000002564', 'NV32004', 'User mgr'), ('e0320000-0000-4000-8000-000000002565', 'NV32005', 'User vw'), ('e0320000-0000-4000-8000-000000002566', 'NV32006', 'User non')
on conflict (id) do update set employee_code = excluded.employee_code, full_name = excluded.full_name;
insert into public.roles (id, org_id, code, name_vi) values
  ('e0320000-0000-4000-8000-000000000601', 'e0320000-0000-4000-8000-000000000001', 'r_rep320', 'Báo sự cố'), ('e0320000-0000-4000-8000-000000000602', 'e0320000-0000-4000-8000-000000000001', 'r_eng320', 'Kỹ thuật'), ('e0320000-0000-4000-8000-000000000603', 'e0320000-0000-4000-8000-000000000001', 'r_eng2_320', 'Kỹ thuật 2'),
  ('e0320000-0000-4000-8000-000000000604', 'e0320000-0000-4000-8000-000000000001', 'r_mgr320', 'Quản lý'), ('e0320000-0000-4000-8000-000000000605', 'e0320000-0000-4000-8000-000000000001', 'r_vw320', 'Xem'), ('e0320000-0000-4000-8000-000000000606', 'e0320000-0000-4000-8000-000000000001', 'r_none320', 'Không quyền');
insert into public.role_permissions (role_id, permission_code) values
  ('e0320000-0000-4000-8000-000000000601', 'maintenance.report'), ('e0320000-0000-4000-8000-000000000602', 'maintenance.work'), ('e0320000-0000-4000-8000-000000000603', 'maintenance.work'),
  ('e0320000-0000-4000-8000-000000000604', 'maintenance.manage'), ('e0320000-0000-4000-8000-000000000604', 'maintenance.work'), ('e0320000-0000-4000-8000-000000000605', 'maintenance.view'), ('e0320000-0000-4000-8000-000000000606', 'supplier.score.view');
insert into public.user_property_roles (user_id, role_id, property_id) values
  ('e0320000-0000-4000-8000-000000002561', 'e0320000-0000-4000-8000-000000000601', 'e0320000-0000-4000-8000-000000000201'), ('e0320000-0000-4000-8000-000000002562', 'e0320000-0000-4000-8000-000000000602', 'e0320000-0000-4000-8000-000000000201'), ('e0320000-0000-4000-8000-000000002563', 'e0320000-0000-4000-8000-000000000603', 'e0320000-0000-4000-8000-000000000201'),
  ('e0320000-0000-4000-8000-000000002564', 'e0320000-0000-4000-8000-000000000604', 'e0320000-0000-4000-8000-000000000201'), ('e0320000-0000-4000-8000-000000002565', 'e0320000-0000-4000-8000-000000000605', 'e0320000-0000-4000-8000-000000000201'), ('e0320000-0000-4000-8000-000000002566', 'e0320000-0000-4000-8000-000000000606', 'e0320000-0000-4000-8000-000000000201');

-- Khong quyen
select set_config('request.jwt.claims', '{"sub":"e0320000-0000-4000-8000-000000002566","role":"authenticated"}', true);
select throws_ok($$select public.maintenance_report('e0320000-0000-4000-8000-000000000201', 'Sự cố', null, 'area', null, 'Sảnh')$$, '42501', 'ERR_FORBIDDEN:maintenance.report', 'khong quyen bao su co');
select throws_ok($$select public.maintenance_list('e0320000-0000-4000-8000-000000000201')$$, '42501', 'ERR_FORBIDDEN:maintenance.report', 'khong quyen xem danh sach');

-- Bao su co
select set_config('request.jwt.claims', '{"sub":"e0320000-0000-4000-8000-000000002561","role":"authenticated"}', true);
select throws_ok($$select public.maintenance_report('e0320000-0000-4000-8000-000000000201', 'Thiếu phòng', null, 'room', null)$$, 'P0001', 'ERR_INVALID_VALUE', 'vi tri phong can chon phong');
select throws_ok($$select public.maintenance_report('e0320000-0000-4000-8000-000000000201', 'Khu ngắn', null, 'area', null, 'a')$$, 'P0001', 'ERR_INVALID_VALUE', 'khu vuc >= 2 ky tu');
select throws_ok($$select public.maintenance_report('e0320000-0000-4000-8000-000000000201', 'Sai ưu tiên', null, 'area', null, 'Sảnh', 'khan')$$, 'P0001', 'ERR_INVALID_VALUE', 'uu tien la bi chan');
select is((public.maintenance_report('e0320000-0000-4000-8000-000000000201', 'Máy lạnh phòng 101 không mát', 'Nóng suốt đêm', 'room', 'e0320000-0000-4000-8000-000000000401', null, 'high'))->>'ok', 'true', 'bao su co phong');
select ok((select doc_no from public.maintenance_tickets where title = 'Máy lạnh phòng 101 không mát') like 'MNT-%', 'ma phieu co tien to MNT');
select is((public.maintenance_report('e0320000-0000-4000-8000-000000000201', 'Vòi nước sảnh rò', null, 'area', null, 'Sảnh lễ tân', 'urgent'))->>'ok', 'true', 'bao su co khu vuc khan');
select is((select count(*)::int from (select * from public.alerts where property_id = 'e0320000-0000-4000-8000-000000000201') as alerts where code = 'MAINTENANCE_URGENT'), 1, 'su co khan co dung 1 canh bao');
select is((public.maintenance_report('e0320000-0000-4000-8000-000000000201', 'Đèn hành lang tầng 2', null, 'area', null, 'Hành lang tầng 2'))->>'ok', 'true', 'bao su co thuong');
select throws_ok($$select public.maintenance_claim((select id from public.maintenance_tickets where title = 'Máy lạnh phòng 101 không mát'))$$, '42501', 'ERR_FORBIDDEN:maintenance.work', 'nguoi bao khong nhan viec');

-- Ky thuat nhan va hoan thanh
select set_config('request.jwt.claims', '{"sub":"e0320000-0000-4000-8000-000000002562","role":"authenticated"}', true);
select is((public.maintenance_claim((select id from public.maintenance_tickets where title = 'Máy lạnh phòng 101 không mát')))->>'ok', 'true', 'ky thuat nhan viec');
select set_config('request.jwt.claims', '{"sub":"e0320000-0000-4000-8000-000000002563","role":"authenticated"}', true);
select throws_ok($$select public.maintenance_claim((select id from public.maintenance_tickets where title = 'Máy lạnh phòng 101 không mát'))$$, 'P0001', 'ERR_INVALID_STATUS', 'phieu da co nguoi nhan');
select throws_ok($$select public.maintenance_complete((select id from public.maintenance_tickets where title = 'Máy lạnh phòng 101 không mát'), 'Đã sửa xong máy lạnh')$$, '42501', 'ERR_FORBIDDEN:maintenance.work', 'nguoi khong duoc giao khong hoan thanh duoc');
select set_config('request.jwt.claims', '{"sub":"e0320000-0000-4000-8000-000000002562","role":"authenticated"}', true);
select throws_ok($$select public.maintenance_complete((select id from public.maintenance_tickets where title = 'Máy lạnh phòng 101 không mát'), 'ab')$$, 'P0001', 'ERR_INVALID_VALUE', 'ket qua can >= 5 ky tu');
select is((public.maintenance_complete((select id from public.maintenance_tickets where title = 'Máy lạnh phòng 101 không mát'), 'Đã nạp gas và vệ sinh máy lạnh'))->>'ok', 'true', 'hoan thanh phieu');

-- Nguoi bao mo lai roi dong
select set_config('request.jwt.claims', '{"sub":"e0320000-0000-4000-8000-000000002561","role":"authenticated"}', true);
select throws_ok($$select public.maintenance_reopen((select id from public.maintenance_tickets where title = 'Máy lạnh phòng 101 không mát'), 'ab')$$, 'P0001', 'ERR_INVALID_VALUE', 'mo lai can ly do');
select is((public.maintenance_reopen((select id from public.maintenance_tickets where title = 'Máy lạnh phòng 101 không mát'), 'Vẫn chưa mát, nhờ kiểm tra lại'))->>'ok', 'true', 'nguoi bao mo lai phieu');
select set_config('request.jwt.claims', '{"sub":"e0320000-0000-4000-8000-000000002562","role":"authenticated"}', true);
select public.maintenance_complete((select id from public.maintenance_tickets where title = 'Máy lạnh phòng 101 không mát'), 'Đã thay tụ máy nén');
select set_config('request.jwt.claims', '{"sub":"e0320000-0000-4000-8000-000000002561","role":"authenticated"}', true);
select is((public.maintenance_close((select id from public.maintenance_tickets where title = 'Máy lạnh phòng 101 không mát')))->>'ok', 'true', 'nguoi bao dong phieu sau khi ky thuat xong');
select throws_ok($$select public.maintenance_close((select id from public.maintenance_tickets where title = 'Máy lạnh phòng 101 không mát'))$$, 'P0001', 'ERR_INVALID_STATUS', 'khong dong hai lan');

-- SoD: quan ly vua lam xong vua dong
select set_config('request.jwt.claims', '{"sub":"e0320000-0000-4000-8000-000000002564","role":"authenticated"}', true);
select throws_ok($$select public.maintenance_assign((select id from public.maintenance_tickets where title = 'Vòi nước sảnh rò'), 'e0320000-0000-4000-8000-000000002561')$$, 'P0001', 'ERR_INVALID_VALUE', 'giao cho nguoi khong co quyen work bi chan');
select public.maintenance_assign((select id from public.maintenance_tickets where title = 'Vòi nước sảnh rò'), 'e0320000-0000-4000-8000-000000002564');
select public.maintenance_complete((select id from public.maintenance_tickets where title = 'Vòi nước sảnh rò'), 'Đã thay gioăng vòi nước');
select throws_ok($$select public.maintenance_close((select id from public.maintenance_tickets where title = 'Vòi nước sảnh rò'))$$, 'P0001', 'ERR_SOD_MAINT_CLOSE', 'SoD: nguoi danh dau xong khong tu dong');

-- Huy phieu
select set_config('request.jwt.claims', '{"sub":"e0320000-0000-4000-8000-000000002561","role":"authenticated"}', true);
select throws_ok($$select public.maintenance_cancel((select id from public.maintenance_tickets where title = 'Vòi nước sảnh rò'), 'Không cần nữa')$$, '42501', 'ERR_FORBIDDEN:maintenance.manage', 'nguoi bao khong huy phieu da duoc nhan');
select is((public.maintenance_cancel((select id from public.maintenance_tickets where title = 'Đèn hành lang tầng 2'), 'Đã tự thay bóng đèn'))->>'ok', 'true', 'nguoi bao huy phieu cua minh khi con open');

-- Xem va RLS
select set_config('request.jwt.claims', '{"sub":"e0320000-0000-4000-8000-000000002565","role":"authenticated"}', true);
select is((select jsonb_array_length(public.maintenance_list('e0320000-0000-4000-8000-000000000201')->'tickets')), 3, 'nguoi chi xem thay ca 3 phieu');
select is((select jsonb_array_length(public.maintenance_get((select id from public.maintenance_tickets where title = 'Máy lạnh phòng 101 không mát'))->'events')), 6, 'phieu A co 6 su kien (open, nhan, xong, mo lai, xong, dong)');
select set_config('request.jwt.claims', '{"sub":"e0320000-0000-4000-8000-000000002566","role":"authenticated"}', true);
set local role authenticated;
select is((select count(*)::int from public.maintenance_tickets), 0, 'khong quyen khong SELECT duoc bang phieu');
reset role;

select * from finish();
rollback;
