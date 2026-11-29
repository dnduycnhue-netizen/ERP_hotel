-- Q299 pgTAP (M-05 / Q274): duong mien anh cho xac nhan tra NCC (supplier_return_confirm) va
-- gui duyet huy hang (waste_submit). Kiem tra: thieu bang chung va thieu/ngan ly do mien -> ERR_PHOTO_REQUIRED;
-- ly do >= 5 ky tu -> thanh cong + ghi vet doc_photo_waivers; co anh/chu ky thi KHONG ghi vet;
-- RLS bang vet; khong ghi truc tiep tu client.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(10);

insert into public.organizations (id, name) values ('e0299100-0000-4000-8000-000000000001', 'Q299 Waiver Org');
insert into public.legal_entities (id, org_id, code, name) values
  ('e0299100-0000-4000-8000-000000000101', 'e0299100-0000-4000-8000-000000000001', 'Q299W', 'Entity Q299W');
insert into public.properties (id, org_id, legal_entity_id, code, name, sod_profile) values
  ('e0299100-0000-4000-8000-000000000201', 'e0299100-0000-4000-8000-000000000001', 'e0299100-0000-4000-8000-000000000101', 'P299W', 'Property Q299W', 'with_cc');
insert into public.uoms (code, name_vi) values ('kg', 'Kilôgam') on conflict do nothing;
insert into public.item_groups (id, org_id, code_prefix, name, kind) values
  ('e0299100-0000-4000-8000-000000000401', 'e0299100-0000-4000-8000-000000000001', 'GAO', 'Gạo', 'food');
insert into public.items (id, org_id, code, name, group_id, stock_uom, is_key_item, track_lot, shelf_life_days, allowed_channels) values
  ('e0299100-0000-4000-8000-000000000501', 'e0299100-0000-4000-8000-000000000001', 'ITM_W1', 'Gạo W', 'e0299100-0000-4000-8000-000000000401', 'kg', false, false, null, array['contract', 'market']);
insert into public.suppliers (id, org_id, code, name, kind, status) values
  ('e0299100-0000-4000-8000-000000000701', 'e0299100-0000-4000-8000-000000000001', 'NCC_W', 'NCC W', 'company', 'active');
insert into public.warehouses (id, property_id, code, name, kind, outlet_id) values
  ('e0299100-0000-4000-8000-000000000301', 'e0299100-0000-4000-8000-000000000201', 'WH_MAIN', 'Kho chính', 'main', null);

insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
values
  ('e0299100-0000-4000-8000-000000000a01', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'u1-wv299@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('e0299100-0000-4000-8000-000000000a02', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'u2-wv299@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb);
insert into public.profiles (id, employee_code, full_name) values
  ('e0299100-0000-4000-8000-000000000a01', 'NV29911', 'Thủ kho'),
  ('e0299100-0000-4000-8000-000000000a02', 'NV29912', 'Không quyền')
on conflict (id) do update set employee_code = excluded.employee_code, full_name = excluded.full_name;
insert into public.roles (id, org_id, code, name_vi) values
  ('e0299100-0000-4000-8000-000000000601', 'e0299100-0000-4000-8000-000000000001', 'r_wv299', 'Thủ kho'),
  ('e0299100-0000-4000-8000-000000000602', 'e0299100-0000-4000-8000-000000000001', 'r_wv299b', 'Khác');
insert into public.role_permissions (role_id, permission_code) values
  ('e0299100-0000-4000-8000-000000000601', 'supplier_return.post'),
  ('e0299100-0000-4000-8000-000000000601', 'waste.propose'),
  ('e0299100-0000-4000-8000-000000000602', 'item.view');
insert into public.user_property_roles (user_id, role_id, property_id) values
  ('e0299100-0000-4000-8000-000000000a01', 'e0299100-0000-4000-8000-000000000601', 'e0299100-0000-4000-8000-000000000201'),
  ('e0299100-0000-4000-8000-000000000a02', 'e0299100-0000-4000-8000-000000000602', 'e0299100-0000-4000-8000-000000000201');

-- Phieu tra o trang thai 'recorded' (3 phieu: ngan/khong ly do, ly do du, co chu ky) — chen truc tiep (bypass guard nhan hang).
select set_config('app.receiving_guard_bypass', 'on', true);
insert into public.supplier_returns (id, org_id, legal_entity_id, property_id, supplier_id, doc_no, status) values
  ('e0299100-0000-4000-8000-000000000d01', 'e0299100-0000-4000-8000-000000000001', 'e0299100-0000-4000-8000-000000000101', 'e0299100-0000-4000-8000-000000000201', 'e0299100-0000-4000-8000-000000000701', 'RET-299-1', 'recorded'),
  ('e0299100-0000-4000-8000-000000000d02', 'e0299100-0000-4000-8000-000000000001', 'e0299100-0000-4000-8000-000000000101', 'e0299100-0000-4000-8000-000000000201', 'e0299100-0000-4000-8000-000000000701', 'RET-299-2', 'recorded');
select set_config('app.receiving_guard_bypass', 'off', true);

-- Phieu huy nhap (khong anh) + dong: dung qua RPC waste_save_draft cua he thong.
create temp table t299w_resp (key text primary key, resp jsonb);
grant all on t299w_resp to authenticated;
create or replace function public._t299w_as(p_user uuid)
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', p_user::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_user::text, 'role', 'authenticated')::text, true);
end;
$$;

select is((select relrowsecurity from pg_class where relname = 'doc_photo_waivers'), true, 'doc_photo_waivers bat RLS');

set local role authenticated;
select public._t299w_as('e0299100-0000-4000-8000-000000000a01');

-- Tra NCC: khong bang chung + khong ly do / ly do ngan -> ERR_PHOTO_REQUIRED.
select throws_ok($$select public.supplier_return_confirm('e0299100-0000-4000-8000-000000000d01')$$, 'P0001', 'ERR_PHOTO_REQUIRED', 'tra NCC: khong anh/chu ky va khong ly do -> ERR_PHOTO_REQUIRED');
select throws_ok($$select public.supplier_return_confirm('e0299100-0000-4000-8000-000000000d01', null, null, 'abc')$$, 'P0001', 'ERR_PHOTO_REQUIRED', 'tra NCC: ly do mien qua ngan (< 5 ky tu) -> ERR_PHOTO_REQUIRED');

-- Co ly do >= 5 ky tu -> xac nhan duoc, ghi vet.
insert into t299w_resp values ('c1', public.supplier_return_confirm('e0299100-0000-4000-8000-000000000d01', null, null, 'Thiết bị không có camera'));
select is((select resp->>'status' from t299w_resp where key = 'c1'), 'posted', 'tra NCC: co ly do mien anh -> xac nhan thanh posted');
select is((select count(*)::int from public.doc_photo_waivers where doc_type = 'supplier_return' and doc_id = 'e0299100-0000-4000-8000-000000000d01'), 1, 'tra NCC: ghi 1 dong vet mien anh');

-- Co chu ky thi KHONG ghi vet.
insert into t299w_resp values ('c2', public.supplier_return_confirm('e0299100-0000-4000-8000-000000000d02', 'evidence/chu-ky.jpg', null, 'khong can'));
select is((select count(*)::int from public.doc_photo_waivers where doc_type = 'supplier_return' and doc_id = 'e0299100-0000-4000-8000-000000000d02'), 0, 'tra NCC: co chu ky -> khong ghi vet mien anh');

-- Huy hang: khong anh + khong ly do -> ERR_PHOTO_REQUIRED; co ly do -> gui duyet duoc + ghi vet.
insert into t299w_resp values ('w1', public.waste_save_draft(jsonb_build_object(
  'property_id', 'e0299100-0000-4000-8000-000000000201',
  'warehouse_id', 'e0299100-0000-4000-8000-000000000301',
  'reason_code', 'expired',
  'lines', jsonb_build_array(jsonb_build_object('item_id', 'e0299100-0000-4000-8000-000000000501', 'qty_stock', 1)))));
select throws_ok(format($$select public.waste_submit('e0299100-0000-4000-8000-000000000201', %L)$$, (select resp->>'id' from t299w_resp where key = 'w1')), 'P0001', 'ERR_PHOTO_REQUIRED', 'huy hang: khong anh va khong ly do -> ERR_PHOTO_REQUIRED');
select throws_ok(format($$select public.waste_submit('e0299100-0000-4000-8000-000000000201', %L, 'ab')$$, (select resp->>'id' from t299w_resp where key = 'w1')), 'P0001', 'ERR_PHOTO_REQUIRED', 'huy hang: ly do mien qua ngan -> ERR_PHOTO_REQUIRED');
insert into t299w_resp values ('w1s', public.waste_submit('e0299100-0000-4000-8000-000000000201', (select (resp->>'id')::uuid from t299w_resp where key = 'w1'), 'Thiết bị không có camera'));
select is((select count(*)::int from public.doc_photo_waivers where doc_type = 'waste' and doc_id = (select (resp->>'id')::uuid from t299w_resp where key = 'w1')), 1, 'huy hang: co ly do mien anh -> gui duyet duoc va ghi 1 dong vet');

-- Nguoi khong co quyen khong xem duoc bang vet (RLS) va khong ghi truc tiep.
select public._t299w_as('e0299100-0000-4000-8000-000000000a02');
select is((select count(*)::int from public.doc_photo_waivers), 0, 'RLS: nguoi khong co quyen khong thay vet mien anh');

select * from finish();
rollback;
