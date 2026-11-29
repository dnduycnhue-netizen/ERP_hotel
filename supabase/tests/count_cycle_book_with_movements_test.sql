-- Q299 pgTAP (O-03): _count_book_for_submit — so so khi nop kiem ke = so chup luc mo vong + bien dong da ghi so
-- tu luc mo vong (chi kiem ke chu ky; monthly_full dong bang kho nen giu so chup).
-- Kich ban: so chup luc mo vong 25 kg; vong mo luc T.
--   +10 (nhap) truoc T     -> khong tinh (da nam trong so chup)
--   +8 (nhap) sau T        -> tinh
--   -3 (xuat) sau T        -> tinh
--   adjust_count cua CHINH dot nay sau T (+100) -> khong tinh
--   adjust_count cua dot KHAC sau T (+1)        -> tinh (la bien dong that)
--   Ky vong cycle = 25 + 8 - 3 + 1 = 31; monthly_full = 25; kho khac / mat hang khac khong anh huong.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(6);

-- 0. Fixture
insert into public.organizations (id, name) values
  ('e0299000-0000-4000-8000-000000000001', 'Q299 Org');

insert into public.legal_entities (id, org_id, code, name) values
  ('e0299000-0000-4000-8000-000000000101', 'e0299000-0000-4000-8000-000000000001', 'Q299', 'Entity Q299');

insert into public.properties (id, org_id, legal_entity_id, code, name, sod_profile) values
  ('e0299000-0000-4000-8000-000000000201', 'e0299000-0000-4000-8000-000000000001', 'e0299000-0000-4000-8000-000000000101', 'P2991', 'Property Q299', 'with_cc');

insert into public.uoms (code, name_vi) values ('kg', 'Kilôgam') on conflict do nothing;

insert into public.item_groups (id, org_id, code_prefix, name, kind) values
  ('e0299000-0000-4000-8000-000000000401', 'e0299000-0000-4000-8000-000000000001', 'GAO', 'Gạo', 'food');

insert into public.items (id, org_id, code, name, group_id, stock_uom, is_key_item, track_lot, shelf_life_days, allowed_channels) values
  ('e0299000-0000-4000-8000-000000000501', 'e0299000-0000-4000-8000-000000000001', 'ITM_GAO', 'Gạo ST25', 'e0299000-0000-4000-8000-000000000401', 'kg', true, false, null, array['contract', 'market']);

insert into public.suppliers (id, org_id, code, name, kind, status) values
  ('e0299000-0000-4000-8000-000000000701', 'e0299000-0000-4000-8000-000000000001', 'NCC_S1', 'NCC Tốt', 'company', 'active'),
  ('e0299000-0000-4000-8000-000000000702', 'e0299000-0000-4000-8000-000000000001', 'NCC_S2', 'NCC Ít giao', 'company', 'active');

insert into public.warehouses (id, property_id, code, name, kind, outlet_id) values
  ('e0299000-0000-4000-8000-000000000301', 'e0299000-0000-4000-8000-000000000201', 'WH_MAIN', 'Kho chính', 'main', null);

insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
values
  ('e0299000-0000-4000-8000-000000000a01', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'u1-bk299@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('e0299000-0000-4000-8000-000000000a02', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'u2-bk299@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb);

insert into public.profiles (id, employee_code, full_name) values
  ('e0299000-0000-4000-8000-000000000a01', 'NV29901', 'Người xem điểm'),
  ('e0299000-0000-4000-8000-000000000a02', 'NV29902', 'Người nhận hàng (mù)')
on conflict (id) do update set
  employee_code = excluded.employee_code,
  full_name = excluded.full_name;

insert into public.roles (id, org_id, code, name_vi) values
  ('e0299000-0000-4000-8000-000000000601', 'e0299000-0000-4000-8000-000000000001', 'r_bk299', 'Xem điểm NCC'),
  ('e0299000-0000-4000-8000-000000000602', 'e0299000-0000-4000-8000-000000000001', 'r_bk299b', 'Nhận hàng mù');

insert into public.role_permissions (role_id, permission_code) values
  ('e0299000-0000-4000-8000-000000000601', 'supplier.score.view'),
  ('e0299000-0000-4000-8000-000000000602', 'receiving.perform');

insert into public.user_property_roles (user_id, role_id, property_id) values
  ('e0299000-0000-4000-8000-000000000a01', 'e0299000-0000-4000-8000-000000000601', 'e0299000-0000-4000-8000-000000000201'),
  ('e0299000-0000-4000-8000-000000000a02', 'e0299000-0000-4000-8000-000000000602', 'e0299000-0000-4000-8000-000000000201');

insert into public.warehouses (id, property_id, code, name, kind, outlet_id) values
  ('e0299000-0000-4000-8000-000000000302', 'e0299000-0000-4000-8000-000000000201', 'WH_OTHER', 'Kho khác', 'main', null);

select set_config('app.inventory_guard_bypass', 'on', true);
insert into public.stock_moves (org_id, legal_entity_id, property_id, warehouse_id, item_id, move_type, qty, unit_cost, amount, business_date, posted_at, posted_by, source_doc_type, source_doc_id) values
  ('e0299000-0000-4000-8000-000000000001', 'e0299000-0000-4000-8000-000000000101', 'e0299000-0000-4000-8000-000000000201', 'e0299000-0000-4000-8000-000000000301', 'e0299000-0000-4000-8000-000000000501', 'receipt', 10, 10000, 100000, current_date, now() - interval '3 hours', 'e0299000-0000-4000-8000-000000000a01', 'goods_receipt', 'e0299000-0000-4000-8000-000000000f01'),
  ('e0299000-0000-4000-8000-000000000001', 'e0299000-0000-4000-8000-000000000101', 'e0299000-0000-4000-8000-000000000201', 'e0299000-0000-4000-8000-000000000301', 'e0299000-0000-4000-8000-000000000501', 'receipt', 8, 10000, 80000, current_date, now() - interval '1 hour', 'e0299000-0000-4000-8000-000000000a01', 'goods_receipt', 'e0299000-0000-4000-8000-000000000f02'),
  ('e0299000-0000-4000-8000-000000000001', 'e0299000-0000-4000-8000-000000000101', 'e0299000-0000-4000-8000-000000000201', 'e0299000-0000-4000-8000-000000000301', 'e0299000-0000-4000-8000-000000000501', 'issue_out', -3, 10000, -30000, current_date, now() - interval '30 minutes', 'e0299000-0000-4000-8000-000000000a01', 'requisition', 'e0299000-0000-4000-8000-000000000f03'),
  ('e0299000-0000-4000-8000-000000000001', 'e0299000-0000-4000-8000-000000000101', 'e0299000-0000-4000-8000-000000000201', 'e0299000-0000-4000-8000-000000000301', 'e0299000-0000-4000-8000-000000000501', 'adjust_count', 100, 10000, 1000000, current_date, now() - interval '20 minutes', 'e0299000-0000-4000-8000-000000000a01', 'stock_count', 'e0299000-0000-4000-8000-000000000d01'),
  ('e0299000-0000-4000-8000-000000000001', 'e0299000-0000-4000-8000-000000000101', 'e0299000-0000-4000-8000-000000000201', 'e0299000-0000-4000-8000-000000000301', 'e0299000-0000-4000-8000-000000000501', 'adjust_count', 1, 10000, 10000, current_date, now() - interval '15 minutes', 'e0299000-0000-4000-8000-000000000a01', 'stock_count', 'e0299000-0000-4000-8000-000000000d02'),
  ('e0299000-0000-4000-8000-000000000001', 'e0299000-0000-4000-8000-000000000101', 'e0299000-0000-4000-8000-000000000201', 'e0299000-0000-4000-8000-000000000302', 'e0299000-0000-4000-8000-000000000501', 'receipt', 500, 10000, 5000000, current_date, now() - interval '10 minutes', 'e0299000-0000-4000-8000-000000000a01', 'goods_receipt', 'e0299000-0000-4000-8000-000000000f04');
select set_config('app.inventory_guard_bypass', 'off', true);

-- Vong mo cach day 2 gio (T = now() - 2h): chi cac bien dong SAU T moi tinh.
select is(
  public._count_book_for_submit('e0299000-0000-4000-8000-000000000d01', 'cycle', 'e0299000-0000-4000-8000-000000000301', now() - interval '2 hours', 'e0299000-0000-4000-8000-000000000501', 25),
  31::numeric, 'cycle: 25 + 8 - 3 + 1 (adjust dot khac) = 31; khong tinh nhap truoc luc mo, khong tinh adjust cua chinh dot nay'
);
select is(
  public._count_book_for_submit('e0299000-0000-4000-8000-000000000d01', 'monthly_full', 'e0299000-0000-4000-8000-000000000301', now() - interval '2 hours', 'e0299000-0000-4000-8000-000000000501', 25),
  25::numeric, 'monthly_full: giu nguyen so chup (kho dong bang)'
);
select is(
  public._count_book_for_submit('e0299000-0000-4000-8000-000000000d01', 'cycle', 'e0299000-0000-4000-8000-000000000301', now(), 'e0299000-0000-4000-8000-000000000501', 25),
  25::numeric, 'cycle: khong co bien dong sau luc mo -> giu so chup'
);
select is(
  public._count_book_for_submit('e0299000-0000-4000-8000-000000000d01', 'cycle', 'e0299000-0000-4000-8000-000000000302', now() - interval '2 hours', 'e0299000-0000-4000-8000-000000000501', 40),
  540::numeric, 'cycle: chi tinh bien dong cua DUNG kho dang dem (kho khac +500)'
);
select is(
  public._count_book_for_submit('e0299000-0000-4000-8000-000000000d01', 'cycle', 'e0299000-0000-4000-8000-000000000301', now() - interval '2 hours', 'e0299000-0000-4000-8000-000000000503', 7),
  7::numeric, 'cycle: mat hang khac khong anh huong'
);
select is(
  public._count_book_for_submit('e0299000-0000-4000-8000-000000000d01', 'cycle', 'e0299000-0000-4000-8000-000000000301', now() - interval '2 hours', 'e0299000-0000-4000-8000-000000000501', null),
  6::numeric, 'cycle: so chup null coi nhu 0 (0 + 8 - 3 + 1 = 6)'
);

select * from finish();
rollback;
