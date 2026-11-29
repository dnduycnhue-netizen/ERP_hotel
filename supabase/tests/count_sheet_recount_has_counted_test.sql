-- Q298 pgTAP (M-03): v_count_sheet khong con coi dong "dem lai" la chua dem sau khi nguoi dem da luu so moi.
-- Kich ban: vong chu ky o trang thai 'recount', 2 nguoi dem u1/u2:
--   dong A (flag recount): u1 da luu so dem lai 25  -> u1 thay has_counted = true, my_counted_qty = 25; u2 thay false
--   dong B (flag recount): chua ai dem lai            -> has_counted = false
--   dong C (flag ok):      u1 da dem 10               -> has_counted = true
-- Tien do cua u1 = 2/3 dong.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(7);

-- 0. Fixture
insert into public.organizations (id, name) values
  ('e0298000-0000-4000-8000-000000000001', 'Q298 Org');

insert into public.legal_entities (id, org_id, code, name) values
  ('e0298000-0000-4000-8000-000000000101', 'e0298000-0000-4000-8000-000000000001', 'Q298', 'Entity Q298');

insert into public.properties (id, org_id, legal_entity_id, code, name, sod_profile) values
  ('e0298000-0000-4000-8000-000000000201', 'e0298000-0000-4000-8000-000000000001', 'e0298000-0000-4000-8000-000000000101', 'P2981', 'Property Q298', 'with_cc');

insert into public.uoms (code, name_vi) values ('kg', 'Kilôgam') on conflict do nothing;

insert into public.item_groups (id, org_id, code_prefix, name, kind) values
  ('e0298000-0000-4000-8000-000000000401', 'e0298000-0000-4000-8000-000000000001', 'GAO', 'Gạo', 'food');

insert into public.items (id, org_id, code, name, group_id, stock_uom, is_key_item, track_lot, shelf_life_days, allowed_channels) values
  ('e0298000-0000-4000-8000-000000000501', 'e0298000-0000-4000-8000-000000000001', 'ITM_GAO', 'Gạo ST25', 'e0298000-0000-4000-8000-000000000401', 'kg', true, false, null, array['contract', 'market']);

insert into public.suppliers (id, org_id, code, name, kind, status) values
  ('e0298000-0000-4000-8000-000000000701', 'e0298000-0000-4000-8000-000000000001', 'NCC_S1', 'NCC Tốt', 'company', 'active'),
  ('e0298000-0000-4000-8000-000000000702', 'e0298000-0000-4000-8000-000000000001', 'NCC_S2', 'NCC Ít giao', 'company', 'active');

insert into public.warehouses (id, property_id, code, name, kind, outlet_id) values
  ('e0298000-0000-4000-8000-000000000301', 'e0298000-0000-4000-8000-000000000201', 'WH_MAIN', 'Kho chính', 'main', null);

insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
values
  ('e0298000-0000-4000-8000-000000000a01', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'u1-cnt298@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('e0298000-0000-4000-8000-000000000a02', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'u2-cnt298@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb);

insert into public.profiles (id, employee_code, full_name) values
  ('e0298000-0000-4000-8000-000000000a01', 'NV29801', 'Người xem điểm'),
  ('e0298000-0000-4000-8000-000000000a02', 'NV29802', 'Người nhận hàng (mù)')
on conflict (id) do update set
  employee_code = excluded.employee_code,
  full_name = excluded.full_name;

insert into public.roles (id, org_id, code, name_vi) values
  ('e0298000-0000-4000-8000-000000000601', 'e0298000-0000-4000-8000-000000000001', 'r_cnt298', 'Xem điểm NCC'),
  ('e0298000-0000-4000-8000-000000000602', 'e0298000-0000-4000-8000-000000000001', 'r_cnt298b', 'Nhận hàng mù');

insert into public.role_permissions (role_id, permission_code) values
  ('e0298000-0000-4000-8000-000000000601', 'supplier.score.view'),
  ('e0298000-0000-4000-8000-000000000602', 'receiving.perform');

insert into public.user_property_roles (user_id, role_id, property_id) values
  ('e0298000-0000-4000-8000-000000000a01', 'e0298000-0000-4000-8000-000000000601', 'e0298000-0000-4000-8000-000000000201'),
  ('e0298000-0000-4000-8000-000000000a02', 'e0298000-0000-4000-8000-000000000602', 'e0298000-0000-4000-8000-000000000201');

insert into public.items (id, org_id, code, name, group_id, stock_uom, is_key_item, track_lot, shelf_life_days, allowed_channels) values
  ('e0298000-0000-4000-8000-000000000502', 'e0298000-0000-4000-8000-000000000001', 'ITM_MUOI', 'Muối hạt', 'e0298000-0000-4000-8000-000000000401', 'kg', false, false, null, array['contract', 'market']),
  ('e0298000-0000-4000-8000-000000000503', 'e0298000-0000-4000-8000-000000000001', 'ITM_X3', 'Hàng C', 'e0298000-0000-4000-8000-000000000401', 'kg', false, false, null, array['contract', 'market']);

select set_config('app.count_guard_bypass', 'on', true);
insert into public.stock_counts (id, org_id, legal_entity_id, property_id, warehouse_id, kind, business_date, status, counter_ids, doc_no, opened_by, created_by) values
  ('e0298000-0000-4000-8000-000000000d01', 'e0298000-0000-4000-8000-000000000001', 'e0298000-0000-4000-8000-000000000101', 'e0298000-0000-4000-8000-000000000201', 'e0298000-0000-4000-8000-000000000301', 'cycle', current_date, 'recount',
   array['e0298000-0000-4000-8000-000000000a01'::uuid, 'e0298000-0000-4000-8000-000000000a02'::uuid], 'CNT-298-1', 'e0298000-0000-4000-8000-000000000a01', 'e0298000-0000-4000-8000-000000000a01');
insert into public.stock_count_lines (id, count_id, org_id, item_id, flag, counted_qty_1, counted_by_1, count_detail, count_detail_by, book_qty) values
  ('e0298000-0000-4000-8000-000000000e01', 'e0298000-0000-4000-8000-000000000d01', 'e0298000-0000-4000-8000-000000000001', 'e0298000-0000-4000-8000-000000000501', 'recount', 25, 'e0298000-0000-4000-8000-000000000a01', '{"kg": 25}'::jsonb, 'e0298000-0000-4000-8000-000000000a01', 25),
  ('e0298000-0000-4000-8000-000000000e02', 'e0298000-0000-4000-8000-000000000d01', 'e0298000-0000-4000-8000-000000000001', 'e0298000-0000-4000-8000-000000000502', 'recount', null, null, '{}'::jsonb, null, 203),
  ('e0298000-0000-4000-8000-000000000e03', 'e0298000-0000-4000-8000-000000000d01', 'e0298000-0000-4000-8000-000000000001', 'e0298000-0000-4000-8000-000000000503', 'ok', 10, 'e0298000-0000-4000-8000-000000000a01', '{"kg": 10}'::jsonb, 'e0298000-0000-4000-8000-000000000a01', 10);
select set_config('app.count_guard_bypass', 'off', true);

create temp table t298_resp (key text primary key, n int, ok boolean, qty numeric);
grant all on t298_resp to authenticated;

create or replace function public._t298_as(p_user uuid)
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', p_user::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_user::text, 'role', 'authenticated')::text, true);
end;
$$;

set local role authenticated;

-- u1: da luu so dem lai cho dong A.
select public._t298_as('e0298000-0000-4000-8000-000000000a01');
select is((select has_counted from public.v_count_sheet where item_code = 'ITM_GAO'), true, 'u1: dong dem lai da luu so moi -> has_counted = true (truoc: false mai mai)');
select is((select my_counted_qty from public.v_count_sheet where item_code = 'ITM_GAO'), 25::numeric, 'u1: my_counted_qty hien so dem lai vua luu');
select is((select has_counted from public.v_count_sheet where item_code = 'ITM_MUOI'), false, 'u1: dong dem lai chua dem -> has_counted = false');
select is((select has_counted from public.v_count_sheet where item_code = 'ITM_X3'), true, 'u1: dong da dat (flag ok) da dem -> has_counted = true');
select is((select count(*)::int from public.v_count_sheet where has_counted), 2, 'u1: tien do 2/3 dong');

-- u2: chua dem gi o dong A.
select public._t298_as('e0298000-0000-4000-8000-000000000a02');
select is((select has_counted from public.v_count_sheet where item_code = 'ITM_GAO'), false, 'u2: chua luu so o dong A -> has_counted = false (mu: khong thay so cua nguoi khac)');
select is((select my_counted_qty from public.v_count_sheet where item_code = 'ITM_GAO'), null, 'u2: khong thay so dem cua nguoi khac');

select * from finish();
rollback;
