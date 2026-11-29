-- Q290 pgTAP: cham diem NCC (supplier_scorecard_list / supplier_scorecard_detail).
-- Kiem tra: quyen moi supplier.score.view (co/khong co), tham so p_days,
-- cong thuc 4 tieu chi tren du lieu tinh tay (xem bang so lieu ben duoi),
-- NCC < 3 lan giao khong co diem tong, phieu nhap nhap (draft) khong tinh,
-- cua so ngay, chi tiet NCC (PO gan nhat, NCC khong ton tai).
--
-- So lieu NCC S1 (4 PO, 4 phieu nhan da ghi so; ngay tinh theo gio VN):
--   PO1 hen -8, nhan -8 (dung han)  dong 10/10  tran 11000 gia 10000 (khong vuot)
--   PO2 hen -7, nhan -7 (dung han)  dong 10/10  khong co gia tran
--   PO3 hen -5, nhan -5 (dung han)  dong  5/10  tran  9000 gia 10000 (VUOT)  [partially_received]
--   PO4 hen -3, nhan -1 (TRE)       dong 10/10  tran 11000 gia 10000 (khong vuot)
--        phieu nhan PO4: dat 8, loi 2 (don gia 10000); phieu tra da ghi so 2 kg tren dong nay (= so hong, KHONG cong them)
--        phieu tra tu nguyen 1 kg tren dong nhan PO3 (cong them 1 kg)
--   dung han  = 3/4              = 75.0
--   du SL     = (100+100+50+100)/4 = 87.5
--   chat luong= 100 - 100*(max(2,2)*10000 + max(0,1)*10000)/350000 = 91.4   (350000 = (10+10+5+8+2)*10000)
--               (cong thuc cu cong trung: 2+2+1 = 5 kg loi -> 85.7)
--   gia       = 2/3 dong dat     = 66.7
--   diem      = (30*75 + 25*87.5 + 30*91.4 + 15*66.7)/100 = 81.8  -> hang B
-- NCC S2: 2 phieu nhan da ghi so + 1 phieu nhap => 2 lan giao, khong co diem tong.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(22);

-- 0. Fixture
insert into public.organizations (id, name) values
  ('e0290000-0000-4000-8000-000000000001', 'Q290 Org');

insert into public.legal_entities (id, org_id, code, name) values
  ('e0290000-0000-4000-8000-000000000101', 'e0290000-0000-4000-8000-000000000001', 'Q290', 'Entity Q290');

insert into public.properties (id, org_id, legal_entity_id, code, name, sod_profile) values
  ('e0290000-0000-4000-8000-000000000201', 'e0290000-0000-4000-8000-000000000001', 'e0290000-0000-4000-8000-000000000101', 'P2901', 'Property Q290', 'with_cc');

insert into public.uoms (code, name_vi) values ('kg', 'Kilôgam') on conflict do nothing;

insert into public.item_groups (id, org_id, code_prefix, name, kind) values
  ('e0290000-0000-4000-8000-000000000401', 'e0290000-0000-4000-8000-000000000001', 'GAO', 'Gạo', 'food');

insert into public.items (id, org_id, code, name, group_id, stock_uom, is_key_item, track_lot, shelf_life_days, allowed_channels) values
  ('e0290000-0000-4000-8000-000000000501', 'e0290000-0000-4000-8000-000000000001', 'ITM_GAO', 'Gạo ST25', 'e0290000-0000-4000-8000-000000000401', 'kg', true, false, null, array['contract', 'market']);

insert into public.suppliers (id, org_id, code, name, kind, status) values
  ('e0290000-0000-4000-8000-000000000701', 'e0290000-0000-4000-8000-000000000001', 'NCC_S1', 'NCC Tốt', 'company', 'active'),
  ('e0290000-0000-4000-8000-000000000702', 'e0290000-0000-4000-8000-000000000001', 'NCC_S2', 'NCC Ít giao', 'company', 'active');

insert into public.warehouses (id, property_id, code, name, kind, outlet_id) values
  ('e0290000-0000-4000-8000-000000000301', 'e0290000-0000-4000-8000-000000000201', 'WH_MAIN', 'Kho chính', 'main', null);

insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
values
  ('e0290000-0000-4000-8000-000000000a01', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'u1-view290@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('e0290000-0000-4000-8000-000000000a02', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'u2-blind290@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb);

insert into public.profiles (id, employee_code, full_name) values
  ('e0290000-0000-4000-8000-000000000a01', 'NV02901', 'Người xem điểm'),
  ('e0290000-0000-4000-8000-000000000a02', 'NV02902', 'Người nhận hàng (mù)')
on conflict (id) do update set
  employee_code = excluded.employee_code,
  full_name = excluded.full_name;

insert into public.roles (id, org_id, code, name_vi) values
  ('e0290000-0000-4000-8000-000000000601', 'e0290000-0000-4000-8000-000000000001', 'r_view290', 'Xem điểm NCC'),
  ('e0290000-0000-4000-8000-000000000602', 'e0290000-0000-4000-8000-000000000001', 'r_blind290', 'Nhận hàng mù');

insert into public.role_permissions (role_id, permission_code) values
  ('e0290000-0000-4000-8000-000000000601', 'supplier.score.view'),
  ('e0290000-0000-4000-8000-000000000602', 'receiving.perform');

insert into public.user_property_roles (user_id, role_id, property_id) values
  ('e0290000-0000-4000-8000-000000000a01', 'e0290000-0000-4000-8000-000000000601', 'e0290000-0000-4000-8000-000000000201'),
  ('e0290000-0000-4000-8000-000000000a02', 'e0290000-0000-4000-8000-000000000602', 'e0290000-0000-4000-8000-000000000201');

-- PO + dong PO (chen truc tiep, bypass pr_po). Ngay = hom nay (gio VN) tru n ngay.
select set_config('app.pr_po_guard_bypass', 'on', true);

insert into public.purchase_orders (id, org_id, legal_entity_id, property_id, supplier_id, channel, kind, order_date, expected_date, status, created_by, doc_no)
select v.id::uuid, 'e0290000-0000-4000-8000-000000000001', 'e0290000-0000-4000-8000-000000000101', 'e0290000-0000-4000-8000-000000000201',
  v.supplier::uuid, 'contract', 'stock',
  (now() at time zone 'Asia/Ho_Chi_Minh')::date - v.order_back,
  (now() at time zone 'Asia/Ho_Chi_Minh')::date - v.expected_back,
  v.status, 'e0290000-0000-4000-8000-000000000a01', v.doc_no
from (values
  ('e0290000-0000-4000-8000-000000000b01', 'e0290000-0000-4000-8000-000000000701', 10, 8, 'received',           'PO-290-S1-1'),
  ('e0290000-0000-4000-8000-000000000b02', 'e0290000-0000-4000-8000-000000000701', 9,  7, 'received',           'PO-290-S1-2'),
  ('e0290000-0000-4000-8000-000000000b03', 'e0290000-0000-4000-8000-000000000701', 6,  5, 'partially_received', 'PO-290-S1-3'),
  ('e0290000-0000-4000-8000-000000000b04', 'e0290000-0000-4000-8000-000000000701', 4,  3, 'received',           'PO-290-S1-4'),
  ('e0290000-0000-4000-8000-000000000b05', 'e0290000-0000-4000-8000-000000000702', 5,  4, 'received',           'PO-290-S2-1'),
  ('e0290000-0000-4000-8000-000000000b06', 'e0290000-0000-4000-8000-000000000702', 3,  2, 'received',           'PO-290-S2-2'),
  ('e0290000-0000-4000-8000-000000000b07', 'e0290000-0000-4000-8000-000000000702', 2,  1, 'approved',           'PO-290-S2-3')
) as v(id, supplier, order_back, expected_back, status, doc_no);

insert into public.purchase_order_lines (id, po_id, org_id, item_id, description, qty, uom, qty_stock, unit_price, price_source, received_qty_stock, ceiling_price, over_ceiling) values
  ('e0290000-0000-4000-8000-000000000c01', 'e0290000-0000-4000-8000-000000000b01', 'e0290000-0000-4000-8000-000000000001', 'e0290000-0000-4000-8000-000000000501', 'Gạo', 10, 'kg', 10, 10000, 'agreement', 10, 11000, false),
  ('e0290000-0000-4000-8000-000000000c02', 'e0290000-0000-4000-8000-000000000b02', 'e0290000-0000-4000-8000-000000000001', 'e0290000-0000-4000-8000-000000000501', 'Gạo', 10, 'kg', 10, 10000, 'manual',    10, null,  false),
  ('e0290000-0000-4000-8000-000000000c03', 'e0290000-0000-4000-8000-000000000b03', 'e0290000-0000-4000-8000-000000000001', 'e0290000-0000-4000-8000-000000000501', 'Gạo', 10, 'kg', 10, 10000, 'ceiling',   5,  9000,  true),
  ('e0290000-0000-4000-8000-000000000c04', 'e0290000-0000-4000-8000-000000000b04', 'e0290000-0000-4000-8000-000000000001', 'e0290000-0000-4000-8000-000000000501', 'Gạo', 10, 'kg', 10, 10000, 'agreement', 10, 11000, false),
  ('e0290000-0000-4000-8000-000000000c05', 'e0290000-0000-4000-8000-000000000b05', 'e0290000-0000-4000-8000-000000000001', 'e0290000-0000-4000-8000-000000000501', 'Gạo', 10, 'kg', 10, 10000, 'manual',    10, null,  false),
  ('e0290000-0000-4000-8000-000000000c06', 'e0290000-0000-4000-8000-000000000b06', 'e0290000-0000-4000-8000-000000000001', 'e0290000-0000-4000-8000-000000000501', 'Gạo', 10, 'kg', 10, 10000, 'manual',    10, null,  false);

select set_config('app.pr_po_guard_bypass', 'off', true);

-- Phieu nhan/tra chi ghi qua RPC: fixture chen truc tiep nen bat co bypass (nhu cac test khac).
select set_config('app.receiving_guard_bypass', 'on', true);

-- Phieu nhan: gio VN 10:00 cua ngay (hom nay - n). Dong cuoi (S2 phieu 3) la phieu NHAP.
insert into public.goods_receipts (id, org_id, legal_entity_id, property_id, po_id, supplier_id, warehouse_id, doc_no, receiver_id, received_at, status)
select v.id::uuid, 'e0290000-0000-4000-8000-000000000001', 'e0290000-0000-4000-8000-000000000101', 'e0290000-0000-4000-8000-000000000201',
  v.po::uuid, v.supplier::uuid, 'e0290000-0000-4000-8000-000000000301', v.doc_no, 'e0290000-0000-4000-8000-000000000a02',
  (((now() at time zone 'Asia/Ho_Chi_Minh')::date - v.back)::timestamp + interval '10 hours') at time zone 'Asia/Ho_Chi_Minh',
  v.status
from (values
  ('e0290000-0000-4000-8000-000000000e01', 'e0290000-0000-4000-8000-000000000b01', 'e0290000-0000-4000-8000-000000000701', 8, 'posted', 'GR-290-1'),
  ('e0290000-0000-4000-8000-000000000e02', 'e0290000-0000-4000-8000-000000000b02', 'e0290000-0000-4000-8000-000000000701', 7, 'posted', 'GR-290-2'),
  ('e0290000-0000-4000-8000-000000000e03', 'e0290000-0000-4000-8000-000000000b03', 'e0290000-0000-4000-8000-000000000701', 5, 'posted', 'GR-290-3'),
  ('e0290000-0000-4000-8000-000000000e04', 'e0290000-0000-4000-8000-000000000b04', 'e0290000-0000-4000-8000-000000000701', 1, 'posted', 'GR-290-4'),
  ('e0290000-0000-4000-8000-000000000e05', 'e0290000-0000-4000-8000-000000000b05', 'e0290000-0000-4000-8000-000000000702', 4, 'posted', 'GR-290-5'),
  ('e0290000-0000-4000-8000-000000000e06', 'e0290000-0000-4000-8000-000000000b06', 'e0290000-0000-4000-8000-000000000702', 2, 'posted', 'GR-290-6'),
  ('e0290000-0000-4000-8000-000000000e07', 'e0290000-0000-4000-8000-000000000b07', 'e0290000-0000-4000-8000-000000000702', 1, 'draft',  'GR-290-7')
) as v(id, po, supplier, back, status, doc_no);

insert into public.goods_receipt_lines (id, gr_id, org_id, property_id, po_line_id, item_id, gross_qty, tare_qty, uom, net_qty_stock, unit_cost, accepted_qty_stock, rejected_qty_stock, qc_status, posted_warehouse_id) values
  ('e0290000-0000-4000-8000-000000000f01', 'e0290000-0000-4000-8000-000000000e01', 'e0290000-0000-4000-8000-000000000001', 'e0290000-0000-4000-8000-000000000201', 'e0290000-0000-4000-8000-000000000c01', 'e0290000-0000-4000-8000-000000000501', 10, 0, 'kg', 10, 10000, 10, 0, 'pass', 'e0290000-0000-4000-8000-000000000301'),
  ('e0290000-0000-4000-8000-000000000f02', 'e0290000-0000-4000-8000-000000000e02', 'e0290000-0000-4000-8000-000000000001', 'e0290000-0000-4000-8000-000000000201', 'e0290000-0000-4000-8000-000000000c02', 'e0290000-0000-4000-8000-000000000501', 10, 0, 'kg', 10, 10000, 10, 0, 'pass', 'e0290000-0000-4000-8000-000000000301'),
  ('e0290000-0000-4000-8000-000000000f03', 'e0290000-0000-4000-8000-000000000e03', 'e0290000-0000-4000-8000-000000000001', 'e0290000-0000-4000-8000-000000000201', 'e0290000-0000-4000-8000-000000000c03', 'e0290000-0000-4000-8000-000000000501', 5, 0, 'kg', 5, 10000, 5, 0, 'pass', 'e0290000-0000-4000-8000-000000000301'),
  ('e0290000-0000-4000-8000-000000000f04', 'e0290000-0000-4000-8000-000000000e04', 'e0290000-0000-4000-8000-000000000001', 'e0290000-0000-4000-8000-000000000201', 'e0290000-0000-4000-8000-000000000c04', 'e0290000-0000-4000-8000-000000000501', 10, 0, 'kg', 10, 10000, 8, 2, 'pass', 'e0290000-0000-4000-8000-000000000301'),
  ('e0290000-0000-4000-8000-000000000f05', 'e0290000-0000-4000-8000-000000000e05', 'e0290000-0000-4000-8000-000000000001', 'e0290000-0000-4000-8000-000000000201', 'e0290000-0000-4000-8000-000000000c05', 'e0290000-0000-4000-8000-000000000501', 10, 0, 'kg', 10, 10000, 10, 0, 'pass', 'e0290000-0000-4000-8000-000000000301'),
  ('e0290000-0000-4000-8000-000000000f06', 'e0290000-0000-4000-8000-000000000e06', 'e0290000-0000-4000-8000-000000000001', 'e0290000-0000-4000-8000-000000000201', 'e0290000-0000-4000-8000-000000000c06', 'e0290000-0000-4000-8000-000000000501', 10, 0, 'kg', 10, 10000, 10, 0, 'pass', 'e0290000-0000-4000-8000-000000000301');

-- Phieu tra da ghi so (Q298: khong dem trung phieu tra tu lap tu hang hong):
--   RET-1: tra 2 kg dong nhan PO4 (= dung so hong 2 kg, kieu phieu tra QC tu lap da xac nhan) -> KHONG cong them
--   RET-2: tra tu nguyen 1 kg dong nhan PO3 (hang da nhan tot)                                -> cong them 1 kg
select set_config('app.receiving_guard_bypass', 'on', true);
insert into public.supplier_returns (id, org_id, legal_entity_id, property_id, gr_id, po_id, supplier_id, doc_no, status) values
  ('e0290000-0000-4000-8000-000000000d01', 'e0290000-0000-4000-8000-000000000001', 'e0290000-0000-4000-8000-000000000101', 'e0290000-0000-4000-8000-000000000201', 'e0290000-0000-4000-8000-000000000e04', 'e0290000-0000-4000-8000-000000000b04', 'e0290000-0000-4000-8000-000000000701', 'RET-290-1', 'posted'),
  ('e0290000-0000-4000-8000-000000000d02', 'e0290000-0000-4000-8000-000000000001', 'e0290000-0000-4000-8000-000000000101', 'e0290000-0000-4000-8000-000000000201', 'e0290000-0000-4000-8000-000000000e03', 'e0290000-0000-4000-8000-000000000b03', 'e0290000-0000-4000-8000-000000000701', 'RET-290-2', 'posted');

insert into public.supplier_return_lines (id, return_id, org_id, gr_line_id, item_id, qty_stock, unit_cost) values
  ('e0290000-0000-4000-8000-000000000d11', 'e0290000-0000-4000-8000-000000000d01', 'e0290000-0000-4000-8000-000000000001', 'e0290000-0000-4000-8000-000000000f04', 'e0290000-0000-4000-8000-000000000501', 2, 10000),
  ('e0290000-0000-4000-8000-000000000d12', 'e0290000-0000-4000-8000-000000000d02', 'e0290000-0000-4000-8000-000000000001', 'e0290000-0000-4000-8000-000000000f03', 'e0290000-0000-4000-8000-000000000501', 1, 10000);
select set_config('app.receiving_guard_bypass', 'off', true);

create temp table t290_resp (key text primary key, resp jsonb);
grant all on t290_resp to authenticated;

create or replace function public._t290_as(p_user uuid)
returns void
language plpgsql
as $$
begin
  perform set_config('request.jwt.claim.sub', p_user::text, true);
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', p_user::text, 'role', 'authenticated')::text,
    true
  );
end;
$$;

-- 1. Quyen moi ton tai, muc "nhay cam".
select is(
  (select risk_level from public.permissions where code = 'supplier.score.view'),
  'sensitive', 'supplier.score.view ton tai, muc sensitive'
);

-- Tu day chay duoi role authenticated.
set local role authenticated;

-- 2. Nguoi co quyen: goi list 1 lan, assert nhieu truong.
select public._t290_as('e0290000-0000-4000-8000-000000000a01');
insert into t290_resp values ('list', public.supplier_scorecard_list('e0290000-0000-4000-8000-000000000201', 90));

select is((select resp->>'ok' from t290_resp where key = 'list'), 'true', 'list: ok');
select is(jsonb_array_length((select resp->'rows' from t290_resp where key = 'list')), 2, 'list: 2 NCC co phat sinh');
select is((select resp->'rows'->0->>'supplier_code' from t290_resp where key = 'list'), 'NCC_S1', 'list: NCC co diem xep truoc');
select is((select resp->'rows'->0->>'deliveries' from t290_resp where key = 'list'), '4', 'S1: 4 lan giao (phieu nhap khong tinh)');
select is((select (resp->'rows'->0->>'on_time_pct')::numeric from t290_resp where key = 'list'), 75.0, 'S1: dung han 75.0');
select is((select (resp->'rows'->0->>'full_qty_pct')::numeric from t290_resp where key = 'list'), 87.5, 'S1: du so luong 87.5');
select is((select (resp->'rows'->0->>'quality_pct')::numeric from t290_resp where key = 'list'), 91.4, 'S1: chat luong 91.4 (loi + tra)');
select is((select (resp->'rows'->0->>'price_pct')::numeric from t290_resp where key = 'list'), 66.7, 'S1: gia 66.7 (1 dong vuot tran)');
select is((select (resp->'rows'->0->>'score')::numeric from t290_resp where key = 'list'), 81.8, 'S1: diem tong 81.8');
select is((select resp->'rows'->0->>'grade' from t290_resp where key = 'list'), 'B', 'S1: hang B');
select is((select resp->'rows'->1->>'supplier_code' from t290_resp where key = 'list'), 'NCC_S2', 'S2 xep sau (chua du du lieu)');
select is((select resp->'rows'->1->>'score' from t290_resp where key = 'list'), null, 'S2: 2 lan giao -> khong co diem tong');
select is((select resp->'rows'->1->>'deliveries' from t290_resp where key = 'list'), '2', 'S2: 2 lan giao (1 phieu nhap khong tinh)');

-- 3. Cua so ngay: 3 ngay chi con phieu nhan -1 ngay cua S1 -> 1 lan giao, khong diem.
insert into t290_resp values ('list3', public.supplier_scorecard_list('e0290000-0000-4000-8000-000000000201', 3));
select is(
  (select resp->'rows'->0->>'deliveries' from t290_resp where key = 'list3'),
  '1', 'p_days=3: chi tinh phieu nhan trong 3 ngay'
);

-- 4. Tham so khong hop le + khong co quyen.
select throws_ok(
  $$select public.supplier_scorecard_list('e0290000-0000-4000-8000-000000000201', 0)$$,
  'P0001', 'ERR_INVALID_VALUE', 'p_days = 0 -> ERR_INVALID_VALUE'
);

select public._t290_as('e0290000-0000-4000-8000-000000000a02');
select throws_ok(
  $$select public.supplier_scorecard_list('e0290000-0000-4000-8000-000000000201', 90)$$,
  'P0001', 'ERR_FORBIDDEN:supplier.score.view', 'nguoi nhan hang (mu) khong xem duoc diem NCC'
);

-- 5. Chi tiet.
select public._t290_as('e0290000-0000-4000-8000-000000000a01');
insert into t290_resp values ('detail', public.supplier_scorecard_detail('e0290000-0000-4000-8000-000000000201', 'e0290000-0000-4000-8000-000000000701', 90));

select is((select (resp->'summary'->>'score')::numeric from t290_resp where key = 'detail'), 81.8, 'detail: tom tat cung diem voi list');
select is(jsonb_array_length((select resp->'orders' from t290_resp where key = 'detail')), 4, 'detail: 4 PO');
select is(
  (select o->>'on_time' from t290_resp r, jsonb_array_elements(r.resp->'orders') o where r.key = 'detail' and o->>'po_doc_no' = 'PO-290-S1-4'),
  'false', 'detail: PO4 tre han'
);
select is(
  (select o->>'over_ceiling_lines' from t290_resp r, jsonb_array_elements(r.resp->'orders') o where r.key = 'detail' and o->>'po_doc_no' = 'PO-290-S1-3'),
  '1', 'detail: PO3 co 1 dong vuot gia tran'
);

select throws_ok(
  $$select public.supplier_scorecard_detail('e0290000-0000-4000-8000-000000000201', 'e0290000-0000-4000-8000-0000000009ff', 90)$$,
  'P0001', 'ERR_SUPPLIER_NOT_FOUND', 'detail: NCC khong ton tai -> ERR_SUPPLIER_NOT_FOUND'
);

select * from finish();
rollback;
