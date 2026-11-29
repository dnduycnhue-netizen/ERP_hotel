-- Q295 pgTAP (N-13): bao cao "Chat luong nhan hang" tinh so dat theo DONG PO (moi dong mot lan),
-- khong theo dong phieu nhan. PO nhan nhieu dot khong con bi cong trung so dat / bao thieu sai.
-- Kich ban NCC S1 (cua so: hom nay - 30 .. hom nay):
--   PO-A dong qty 100: 3 phieu nhan 40 + 30 + 30 = 100  -> dat 100, nhan 100, thieu 0 (truoc: dat 300, thieu sai)
--   PO-B dong qty  50: 2 phieu nhan 20 + 10 = 30       -> dat  50, nhan  30, thieu 20
--   1 phieu mua cho (khong gan dong PO) nhan 5          -> chi cong vao so nhan
--   Tong: gr_count 6, line_count 6, dat 150, nhan 135, thieu 20, thieu% = 13.33
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(8);

-- 0. Fixture
insert into public.organizations (id, name) values
  ('e0295000-0000-4000-8000-000000000001', 'Q295 Org');

insert into public.legal_entities (id, org_id, code, name) values
  ('e0295000-0000-4000-8000-000000000101', 'e0295000-0000-4000-8000-000000000001', 'Q295', 'Entity Q295');

insert into public.properties (id, org_id, legal_entity_id, code, name, sod_profile) values
  ('e0295000-0000-4000-8000-000000000201', 'e0295000-0000-4000-8000-000000000001', 'e0295000-0000-4000-8000-000000000101', 'P2951', 'Property Q295', 'with_cc');

insert into public.uoms (code, name_vi) values ('kg', 'Kilôgam') on conflict do nothing;

insert into public.item_groups (id, org_id, code_prefix, name, kind) values
  ('e0295000-0000-4000-8000-000000000401', 'e0295000-0000-4000-8000-000000000001', 'GAO', 'Gạo', 'food');

insert into public.items (id, org_id, code, name, group_id, stock_uom, is_key_item, track_lot, shelf_life_days, allowed_channels) values
  ('e0295000-0000-4000-8000-000000000501', 'e0295000-0000-4000-8000-000000000001', 'ITM_GAO', 'Gạo ST25', 'e0295000-0000-4000-8000-000000000401', 'kg', true, false, null, array['contract', 'market']);

insert into public.suppliers (id, org_id, code, name, kind, status) values
  ('e0295000-0000-4000-8000-000000000701', 'e0295000-0000-4000-8000-000000000001', 'NCC_S1', 'NCC Tốt', 'company', 'active'),
  ('e0295000-0000-4000-8000-000000000702', 'e0295000-0000-4000-8000-000000000001', 'NCC_S2', 'NCC Ít giao', 'company', 'active');

insert into public.warehouses (id, property_id, code, name, kind, outlet_id) values
  ('e0295000-0000-4000-8000-000000000301', 'e0295000-0000-4000-8000-000000000201', 'WH_MAIN', 'Kho chính', 'main', null);

insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
values
  ('e0295000-0000-4000-8000-000000000a01', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'u1-view295@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('e0295000-0000-4000-8000-000000000a02', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'u2-blind295@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb);

insert into public.profiles (id, employee_code, full_name) values
  ('e0295000-0000-4000-8000-000000000a01', 'NV02951', 'Người xem điểm'),
  ('e0295000-0000-4000-8000-000000000a02', 'NV02952', 'Người nhận hàng (mù)')
on conflict (id) do update set
  employee_code = excluded.employee_code,
  full_name = excluded.full_name;

insert into public.roles (id, org_id, code, name_vi) values
  ('e0295000-0000-4000-8000-000000000601', 'e0295000-0000-4000-8000-000000000001', 'r_view295', 'Xem điểm NCC'),
  ('e0295000-0000-4000-8000-000000000602', 'e0295000-0000-4000-8000-000000000001', 'r_blind295', 'Nhận hàng mù');

insert into public.role_permissions (role_id, permission_code) values
  ('e0295000-0000-4000-8000-000000000601', 'supplier.score.view'),
  ('e0295000-0000-4000-8000-000000000602', 'receiving.perform');

insert into public.user_property_roles (user_id, role_id, property_id) values
  ('e0295000-0000-4000-8000-000000000a01', 'e0295000-0000-4000-8000-000000000601', 'e0295000-0000-4000-8000-000000000201'),
  ('e0295000-0000-4000-8000-000000000a02', 'e0295000-0000-4000-8000-000000000602', 'e0295000-0000-4000-8000-000000000201');

select set_config('app.pr_po_guard_bypass', 'on', true);
insert into public.purchase_orders (id, org_id, legal_entity_id, property_id, supplier_id, channel, kind, order_date, expected_date, status, created_by, doc_no) values
  ('e0295000-0000-4000-8000-000000000b01', 'e0295000-0000-4000-8000-000000000001', 'e0295000-0000-4000-8000-000000000101', 'e0295000-0000-4000-8000-000000000201', 'e0295000-0000-4000-8000-000000000701', 'contract', 'stock', current_date - 10, current_date - 8, 'received', 'e0295000-0000-4000-8000-000000000a01', 'PO-295-A'),
  ('e0295000-0000-4000-8000-000000000b02', 'e0295000-0000-4000-8000-000000000001', 'e0295000-0000-4000-8000-000000000101', 'e0295000-0000-4000-8000-000000000201', 'e0295000-0000-4000-8000-000000000701', 'contract', 'stock', current_date - 9, current_date - 7, 'partially_received', 'e0295000-0000-4000-8000-000000000a01', 'PO-295-B');
insert into public.purchase_order_lines (id, po_id, org_id, item_id, description, qty, uom, qty_stock, unit_price, price_source, received_qty_stock) values
  ('e0295000-0000-4000-8000-000000000c01', 'e0295000-0000-4000-8000-000000000b01', 'e0295000-0000-4000-8000-000000000001', 'e0295000-0000-4000-8000-000000000501', 'Gạo', 100, 'kg', 100, 10000, 'manual', 100),
  ('e0295000-0000-4000-8000-000000000c02', 'e0295000-0000-4000-8000-000000000b02', 'e0295000-0000-4000-8000-000000000001', 'e0295000-0000-4000-8000-000000000501', 'Gạo', 50, 'kg', 50, 10000, 'manual', 30);
select set_config('app.pr_po_guard_bypass', 'off', true);

select set_config('app.receiving_guard_bypass', 'on', true);
insert into public.goods_receipts (id, org_id, legal_entity_id, property_id, po_id, supplier_id, warehouse_id, doc_no, receiver_id, received_at, status) values
  ('e0295000-0000-4000-8000-000000000e01', 'e0295000-0000-4000-8000-000000000001', 'e0295000-0000-4000-8000-000000000101', 'e0295000-0000-4000-8000-000000000201', 'e0295000-0000-4000-8000-000000000b01', 'e0295000-0000-4000-8000-000000000701', 'e0295000-0000-4000-8000-000000000301', 'GR-295-1', 'e0295000-0000-4000-8000-000000000a02', now() - interval '8 days', 'posted'),
  ('e0295000-0000-4000-8000-000000000e02', 'e0295000-0000-4000-8000-000000000001', 'e0295000-0000-4000-8000-000000000101', 'e0295000-0000-4000-8000-000000000201', 'e0295000-0000-4000-8000-000000000b01', 'e0295000-0000-4000-8000-000000000701', 'e0295000-0000-4000-8000-000000000301', 'GR-295-2', 'e0295000-0000-4000-8000-000000000a02', now() - interval '7 days', 'posted'),
  ('e0295000-0000-4000-8000-000000000e03', 'e0295000-0000-4000-8000-000000000001', 'e0295000-0000-4000-8000-000000000101', 'e0295000-0000-4000-8000-000000000201', 'e0295000-0000-4000-8000-000000000b01', 'e0295000-0000-4000-8000-000000000701', 'e0295000-0000-4000-8000-000000000301', 'GR-295-3', 'e0295000-0000-4000-8000-000000000a02', now() - interval '6 days', 'posted'),
  ('e0295000-0000-4000-8000-000000000e04', 'e0295000-0000-4000-8000-000000000001', 'e0295000-0000-4000-8000-000000000101', 'e0295000-0000-4000-8000-000000000201', 'e0295000-0000-4000-8000-000000000b02', 'e0295000-0000-4000-8000-000000000701', 'e0295000-0000-4000-8000-000000000301', 'GR-295-4', 'e0295000-0000-4000-8000-000000000a02', now() - interval '5 days', 'posted'),
  ('e0295000-0000-4000-8000-000000000e05', 'e0295000-0000-4000-8000-000000000001', 'e0295000-0000-4000-8000-000000000101', 'e0295000-0000-4000-8000-000000000201', 'e0295000-0000-4000-8000-000000000b02', 'e0295000-0000-4000-8000-000000000701', 'e0295000-0000-4000-8000-000000000301', 'GR-295-5', 'e0295000-0000-4000-8000-000000000a02', now() - interval '4 days', 'posted'),
  ('e0295000-0000-4000-8000-000000000e06', 'e0295000-0000-4000-8000-000000000001', 'e0295000-0000-4000-8000-000000000101', 'e0295000-0000-4000-8000-000000000201', null, 'e0295000-0000-4000-8000-000000000701', 'e0295000-0000-4000-8000-000000000301', 'GR-295-6', 'e0295000-0000-4000-8000-000000000a02', now() - interval '3 days', 'posted');
insert into public.goods_receipt_lines (id, gr_id, org_id, property_id, po_line_id, item_id, gross_qty, tare_qty, uom, net_qty_stock, unit_cost, accepted_qty_stock, rejected_qty_stock, qc_status, posted_warehouse_id) values
  ('e0295000-0000-4000-8000-000000000f01', 'e0295000-0000-4000-8000-000000000e01', 'e0295000-0000-4000-8000-000000000001', 'e0295000-0000-4000-8000-000000000201', 'e0295000-0000-4000-8000-000000000c01', 'e0295000-0000-4000-8000-000000000501', 40, 0, 'kg', 40, 10000, 40, 0, 'pass', 'e0295000-0000-4000-8000-000000000301'),
  ('e0295000-0000-4000-8000-000000000f02', 'e0295000-0000-4000-8000-000000000e02', 'e0295000-0000-4000-8000-000000000001', 'e0295000-0000-4000-8000-000000000201', 'e0295000-0000-4000-8000-000000000c01', 'e0295000-0000-4000-8000-000000000501', 30, 0, 'kg', 30, 10000, 30, 0, 'pass', 'e0295000-0000-4000-8000-000000000301'),
  ('e0295000-0000-4000-8000-000000000f03', 'e0295000-0000-4000-8000-000000000e03', 'e0295000-0000-4000-8000-000000000001', 'e0295000-0000-4000-8000-000000000201', 'e0295000-0000-4000-8000-000000000c01', 'e0295000-0000-4000-8000-000000000501', 30, 0, 'kg', 30, 10000, 30, 0, 'pass', 'e0295000-0000-4000-8000-000000000301'),
  ('e0295000-0000-4000-8000-000000000f04', 'e0295000-0000-4000-8000-000000000e04', 'e0295000-0000-4000-8000-000000000001', 'e0295000-0000-4000-8000-000000000201', 'e0295000-0000-4000-8000-000000000c02', 'e0295000-0000-4000-8000-000000000501', 20, 0, 'kg', 20, 10000, 20, 0, 'pass', 'e0295000-0000-4000-8000-000000000301'),
  ('e0295000-0000-4000-8000-000000000f05', 'e0295000-0000-4000-8000-000000000e05', 'e0295000-0000-4000-8000-000000000001', 'e0295000-0000-4000-8000-000000000201', 'e0295000-0000-4000-8000-000000000c02', 'e0295000-0000-4000-8000-000000000501', 10, 0, 'kg', 10, 10000, 10, 0, 'pass', 'e0295000-0000-4000-8000-000000000301'),
  ('e0295000-0000-4000-8000-000000000f06', 'e0295000-0000-4000-8000-000000000e06', 'e0295000-0000-4000-8000-000000000001', 'e0295000-0000-4000-8000-000000000201', null, 'e0295000-0000-4000-8000-000000000501', 5, 0, 'kg', 5, 10000, 5, 0, 'pass', 'e0295000-0000-4000-8000-000000000301');
select set_config('app.receiving_guard_bypass', 'off', true);

create temp table t295_resp (key text primary key, resp jsonb);
insert into t295_resp values ('rep', public._report_receiving_quality(
  'e0295000-0000-4000-8000-000000000201',
  jsonb_build_object('from', ((now() at time zone 'Asia/Ho_Chi_Minh')::date - 30)::text, 'to', ((now() at time zone 'Asia/Ho_Chi_Minh')::date)::text)));

select is((select resp->>'ok' from t295_resp where key = 'rep'), 'true', 'bao cao chat luong nhan hang: ok');
select is(jsonb_array_length((select resp->'rows' from t295_resp where key = 'rep')), 1, '1 NCC co phat sinh');
select is((select (resp->'rows'->0->>'gr_count')::int from t295_resp where key = 'rep'), 6, '6 phieu nhan da ghi so');
select is((select (resp->'rows'->0->>'line_count')::int from t295_resp where key = 'rep'), 6, '6 dong phieu nhan');
select is((select (resp->'rows'->0->>'ordered_qty')::numeric from t295_resp where key = 'rep'), 150::numeric, 'so dat = 100 + 50 (moi dong PO mot lan, khong cong trung theo phieu)');
select is((select (resp->'rows'->0->>'received_qty')::numeric from t295_resp where key = 'rep'), 135::numeric, 'so nhan = 100 + 30 + 5 (mua cho chi cong vao so nhan)');
select is((select (resp->'rows'->0->>'short_qty')::numeric from t295_resp where key = 'rep'), 20::numeric, 'thieu = 0 (PO-A nhan du 3 dot) + 20 (PO-B)');
select is((select (resp->'rows'->0->>'short_pct')::numeric from t295_resp where key = 'rep'), 13.33, 'thieu % = 20 / 150 = 13,33');

select * from finish();
rollback;
