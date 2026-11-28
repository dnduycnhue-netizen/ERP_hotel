-- Q293 pgTAP: bao gia hang ngay (quote_save / quote_withdraw / quote_select /
-- quote_compare / quote_form_options + bang supplier_quotes).
-- Kiem tra: quyen moi + RLS, ghi truc tiep bi chan, nhap/cap nhat gia, kiem tra du lieu,
-- chi nguoi nhap sua gia, so sanh (min/max/chenh lech/giá thấp nhất), chon bao gia (>= 3 NCC,
-- ngoai le co ly do, SoD nguoi chon != nguoi nhap, moi mat hang/ngay 1 bao gia), khoa bao gia
-- da chon, rut bao gia (quyen + ly do), ngay tuong lai, vai tro mu khong xem duoc.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(44);

-- 0. Fixture
insert into public.organizations (id, name) values
  ('e0293000-0000-4000-8000-000000000001', 'Q293 Org');
insert into public.legal_entities (id, org_id, code, name) values
  ('e0293000-0000-4000-8000-000000000101', 'e0293000-0000-4000-8000-000000000001', 'Q293', 'Entity Q293');
insert into public.properties (id, org_id, legal_entity_id, code, name, sod_profile) values
  ('e0293000-0000-4000-8000-000000000201', 'e0293000-0000-4000-8000-000000000001', 'e0293000-0000-4000-8000-000000000101', 'P2931', 'Property Q293', 'with_cc');
insert into public.uoms (code, name_vi) values ('kg', 'Kilôgam') on conflict do nothing;
insert into public.item_groups (id, org_id, code_prefix, name, kind) values
  ('e0293000-0000-4000-8000-000000000401', 'e0293000-0000-4000-8000-000000000001', 'GAO', 'Gạo', 'food');
insert into public.items (id, org_id, code, name, group_id, stock_uom, is_key_item, track_lot, shelf_life_days, allowed_channels) values
  ('e0293000-0000-4000-8000-000000000501', 'e0293000-0000-4000-8000-000000000001', 'ITM_GAO', 'Gạo ST25', 'e0293000-0000-4000-8000-000000000401', 'kg', true, false, null, array['contract', 'market']),
  ('e0293000-0000-4000-8000-000000000502', 'e0293000-0000-4000-8000-000000000001', 'ITM_MUOI', 'Muối hạt', 'e0293000-0000-4000-8000-000000000401', 'kg', false, false, null, array['contract', 'market']);
insert into public.suppliers (id, org_id, code, name, kind, status) values
  ('e0293000-0000-4000-8000-000000000701', 'e0293000-0000-4000-8000-000000000001', 'NCC_A', 'NCC A', 'company', 'active'),
  ('e0293000-0000-4000-8000-000000000702', 'e0293000-0000-4000-8000-000000000001', 'NCC_B', 'NCC B', 'company', 'active'),
  ('e0293000-0000-4000-8000-000000000703', 'e0293000-0000-4000-8000-000000000001', 'NCC_C', 'NCC C', 'company', 'active'),
  ('e0293000-0000-4000-8000-000000000704', 'e0293000-0000-4000-8000-000000000001', 'NCC_D', 'NCC D chờ duyệt', 'company', 'pending');

insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
values
  ('e0293000-0000-4000-8000-000000000a01', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'u1-pur293@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('e0293000-0000-4000-8000-000000000a02', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'u2-pur293@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('e0293000-0000-4000-8000-000000000a03', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'u3-mgr293@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('e0293000-0000-4000-8000-000000000a04', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'u4-blind293@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb),
  ('e0293000-0000-4000-8000-000000000a05', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'u5-both293@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb);

insert into public.profiles (id, employee_code, full_name) values
  ('e0293000-0000-4000-8000-000000000a01', 'NV29301', 'Thu mua Một'),
  ('e0293000-0000-4000-8000-000000000a02', 'NV29302', 'Thu mua Hai'),
  ('e0293000-0000-4000-8000-000000000a03', 'NV29303', 'Quản lý'),
  ('e0293000-0000-4000-8000-000000000a04', 'NV29304', 'Nhận hàng (mù)'),
  ('e0293000-0000-4000-8000-000000000a05', 'NV29305', 'Vừa nhập vừa chọn')
on conflict (id) do update set employee_code = excluded.employee_code, full_name = excluded.full_name;

insert into public.roles (id, org_id, code, name_vi) values
  ('e0293000-0000-4000-8000-000000000601', 'e0293000-0000-4000-8000-000000000001', 'r_pur293', 'Thu mua'),
  ('e0293000-0000-4000-8000-000000000603', 'e0293000-0000-4000-8000-000000000001', 'r_mgr293', 'Quản lý'),
  ('e0293000-0000-4000-8000-000000000604', 'e0293000-0000-4000-8000-000000000001', 'r_blind293', 'Nhận hàng mù'),
  ('e0293000-0000-4000-8000-000000000605', 'e0293000-0000-4000-8000-000000000001', 'r_both293', 'Nhập và chọn');

insert into public.role_permissions (role_id, permission_code) values
  ('e0293000-0000-4000-8000-000000000601', 'quote.enter'),
  ('e0293000-0000-4000-8000-000000000601', 'quote.view'),
  ('e0293000-0000-4000-8000-000000000603', 'quote.select'),
  ('e0293000-0000-4000-8000-000000000603', 'quote.view'),
  ('e0293000-0000-4000-8000-000000000604', 'receiving.perform'),
  ('e0293000-0000-4000-8000-000000000605', 'quote.enter'),
  ('e0293000-0000-4000-8000-000000000605', 'quote.select'),
  ('e0293000-0000-4000-8000-000000000605', 'quote.view');

insert into public.user_property_roles (user_id, role_id, property_id) values
  ('e0293000-0000-4000-8000-000000000a01', 'e0293000-0000-4000-8000-000000000601', 'e0293000-0000-4000-8000-000000000201'),
  ('e0293000-0000-4000-8000-000000000a02', 'e0293000-0000-4000-8000-000000000601', 'e0293000-0000-4000-8000-000000000201'),
  ('e0293000-0000-4000-8000-000000000a03', 'e0293000-0000-4000-8000-000000000603', 'e0293000-0000-4000-8000-000000000201'),
  ('e0293000-0000-4000-8000-000000000a04', 'e0293000-0000-4000-8000-000000000604', 'e0293000-0000-4000-8000-000000000201'),
  ('e0293000-0000-4000-8000-000000000a05', 'e0293000-0000-4000-8000-000000000605', 'e0293000-0000-4000-8000-000000000201');

create temp table t293_resp (key text primary key, resp jsonb);
grant all on t293_resp to authenticated;

create or replace function public._t293_as(p_user uuid)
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

-- 1. Quyen moi + RLS bat.
select is((select count(*)::int from public.permissions where code in ('quote.enter', 'quote.view', 'quote.select')), 3, '3 ma quyen bao gia ton tai');
select is((select relrowsecurity from pg_class where relname = 'supplier_quotes'), true, 'supplier_quotes bat RLS');

set local role authenticated;

-- 2. Ghi truc tiep bi chan (chi qua RPC).
select public._t293_as('e0293000-0000-4000-8000-000000000a01');
select throws_ok(
  $$insert into public.supplier_quotes (org_id, legal_entity_id, property_id, quote_date, supplier_id, item_id, uom, unit_price)
    values ('e0293000-0000-4000-8000-000000000001', 'e0293000-0000-4000-8000-000000000101', 'e0293000-0000-4000-8000-000000000201', current_date, 'e0293000-0000-4000-8000-000000000701', 'e0293000-0000-4000-8000-000000000501', 'kg', 1)$$,
  '42501', null, 'client khong INSERT truc tiep vao supplier_quotes'
);

-- 3. Nhap bao gia (a01): moi, roi cap nhat gia.
insert into t293_resp values ('s1', public.quote_save('e0293000-0000-4000-8000-000000000201', 'e0293000-0000-4000-8000-000000000701', 'e0293000-0000-4000-8000-000000000501', 20000, 'lan 1'));
select is((select resp->>'ok' from t293_resp where key = 's1'), 'true', 'quote_save: ok');
select is((select resp->>'updated' from t293_resp where key = 's1'), 'false', 'quote_save: nhap moi');
insert into t293_resp values ('s1b', public.quote_save('e0293000-0000-4000-8000-000000000201', 'e0293000-0000-4000-8000-000000000701', 'e0293000-0000-4000-8000-000000000501', 19500, 'lan 2'));
select is((select resp->>'updated' from t293_resp where key = 's1b'), 'true', 'quote_save: nhap lai cung NCC/mat hang = cap nhat gia');
select is((select resp->>'id' from t293_resp where key = 's1b'), (select resp->>'id' from t293_resp where key = 's1'), 'cap nhat cung mot dong bao gia');

-- 4. Kiem tra du lieu dau vao.
select throws_ok($$select public.quote_save('e0293000-0000-4000-8000-000000000201', 'e0293000-0000-4000-8000-000000000701', 'e0293000-0000-4000-8000-000000000501', 0)$$, 'P0001', 'ERR_INVALID_VALUE', 'gia = 0 -> ERR_INVALID_VALUE');
select throws_ok($$select public.quote_save('e0293000-0000-4000-8000-000000000201', 'e0293000-0000-4000-8000-000000000701', 'e0293000-0000-4000-8000-000000000501', 2000000000)$$, 'P0001', 'ERR_INVALID_VALUE', 'gia qua 1 ty -> ERR_INVALID_VALUE');
select throws_ok($$select public.quote_save('e0293000-0000-4000-8000-000000000201', 'e0293000-0000-4000-8000-000000000704', 'e0293000-0000-4000-8000-000000000501', 100)$$, 'P0001', 'ERR_SUPPLIER_NOT_FOUND', 'NCC chua active -> ERR_SUPPLIER_NOT_FOUND');
select throws_ok($$select public.quote_save('e0293000-0000-4000-8000-000000000201', 'e0293000-0000-4000-8000-000000000701', 'e0293000-0000-4000-8000-0000000009ff', 100)$$, 'P0001', 'ERR_ITEM_NOT_FOUND', 'mat hang khong ton tai -> ERR_ITEM_NOT_FOUND');

-- 5. Nguoi nhap thu hai: B, C cho gao; sua bao gia cua nguoi khac bi chan.
select public._t293_as('e0293000-0000-4000-8000-000000000a02');
insert into t293_resp values ('sB', public.quote_save('e0293000-0000-4000-8000-000000000201', 'e0293000-0000-4000-8000-000000000702', 'e0293000-0000-4000-8000-000000000501', 20000));
insert into t293_resp values ('sC', public.quote_save('e0293000-0000-4000-8000-000000000201', 'e0293000-0000-4000-8000-000000000703', 'e0293000-0000-4000-8000-000000000501', 21000));
select is((select resp->>'ok' from t293_resp where key = 'sC'), 'true', 'nguoi nhap thu hai nhap bao gia C');
select throws_ok($$select public.quote_save('e0293000-0000-4000-8000-000000000201', 'e0293000-0000-4000-8000-000000000701', 'e0293000-0000-4000-8000-000000000501', 100)$$, 'P0001', 'ERR_QUOTE_NOT_OWNER', 'khong sua gia bao gia cua nguoi khac');

-- 6. So sanh (quan ly xem).
select public._t293_as('e0293000-0000-4000-8000-000000000a03');
insert into t293_resp values ('cmp', public.quote_compare('e0293000-0000-4000-8000-000000000201'));
select is((select resp->>'is_today' from t293_resp where key = 'cmp'), 'true', 'compare: hom nay');
select is(jsonb_array_length((select resp->'items' from t293_resp where key = 'cmp')), 1, 'compare: 1 mat hang co bao gia');
select is((select (resp->'items'->0->>'distinct_suppliers')::int from t293_resp where key = 'cmp'), 3, 'compare: 3 NCC');
select is((select (resp->'items'->0->>'min_price')::numeric from t293_resp where key = 'cmp'), 19500::numeric, 'compare: gia thap nhat 19500 (da cap nhat)');
select is((select (resp->'items'->0->>'max_price')::numeric from t293_resp where key = 'cmp'), 21000::numeric, 'compare: gia cao nhat 21000');
select is((select (resp->'items'->0->>'spread_pct')::numeric from t293_resp where key = 'cmp'), 7.7, 'compare: chenh lech 7.7%');
select is((select resp->'items'->0->>'can_select_without_reason' from t293_resp where key = 'cmp'), 'true', 'compare: du 3 NCC');
select is((select resp->'items'->0->'quotes'->0->>'supplier_code' from t293_resp where key = 'cmp'), 'NCC_A', 'compare: gia thap nhat xep truoc (NCC A)');
select is((select resp->'items'->0->'quotes'->0->>'is_lowest' from t293_resp where key = 'cmp'), 'true', 'compare: NCC A la gia thap nhat');
select is((select resp->'items'->0->'quotes'->0->>'entered_by_name' from t293_resp where key = 'cmp'), 'Thu mua Một', 'compare: ten nguoi nhap');

-- 7. Vai tro mu / thieu quyen.
select public._t293_as('e0293000-0000-4000-8000-000000000a04');
select throws_ok($$select public.quote_compare('e0293000-0000-4000-8000-000000000201')$$, 'P0001', 'ERR_FORBIDDEN:quote.view', 'nguoi nhan hang (mu) khong xem duoc bao gia');
select throws_ok($$select public.quote_save('e0293000-0000-4000-8000-000000000201', 'e0293000-0000-4000-8000-000000000701', 'e0293000-0000-4000-8000-000000000501', 100)$$, 'P0001', 'ERR_FORBIDDEN:quote.enter', 'nguoi nhan hang khong nhap duoc bao gia');
select public._t293_as('e0293000-0000-4000-8000-000000000a01');
select throws_ok(format($$select public.quote_select(%L)$$, (select resp->>'id' from t293_resp where key = 's1')), 'P0001', 'ERR_FORBIDDEN:quote.select', 'thu mua khong co quote.select khong chon duoc');

-- 8. SoD: nguoi nhap kiem chon (a05) khong tu chon bao gia cua minh.
select public._t293_as('e0293000-0000-4000-8000-000000000a05');
insert into t293_resp values ('m1', public.quote_save('e0293000-0000-4000-8000-000000000201', 'e0293000-0000-4000-8000-000000000701', 'e0293000-0000-4000-8000-000000000502', 5000));
select throws_ok(format($$select public.quote_select(%L, 'ly do du dai de chon')$$, (select resp->>'id' from t293_resp where key = 'm1')), 'P0001', 'ERR_SOD_QUOTE_SELECT', 'SoD: nguoi nhap khong tu chon bao gia cua minh');

-- 9. Chon voi < 3 NCC (muoi): can ly do >= 10 ky tu (quan ly a03).
select public._t293_as('e0293000-0000-4000-8000-000000000a03');
select throws_ok(format($$select public.quote_select(%L)$$, (select resp->>'id' from t293_resp where key = 'm1')), 'P0001', 'ERR_QUOTE_MIN_SUPPLIERS', 'chua du 3 NCC, thieu ly do -> ERR_QUOTE_MIN_SUPPLIERS');
select throws_ok(format($$select public.quote_select(%L, 'abc')$$, (select resp->>'id' from t293_resp where key = 'm1')), 'P0001', 'ERR_QUOTE_MIN_SUPPLIERS', 'ly do qua ngan -> ERR_QUOTE_MIN_SUPPLIERS');
insert into t293_resp values ('selM', public.quote_select((select (resp->>'id')::uuid from t293_resp where key = 'm1'), 'Chi co mot NCC giao duoc trong ngay'));
select is((select resp->>'exception' from t293_resp where key = 'selM'), 'true', 'chon ngoai le co ly do: exception = true');

-- 10. Chon voi du 3 NCC (gao) va moi mat hang/ngay chi 1 bao gia duoc chon.
insert into t293_resp values ('selA', public.quote_select((select (resp->>'id')::uuid from t293_resp where key = 's1')));
select is((select resp->>'exception' from t293_resp where key = 'selA'), 'false', 'du 3 NCC: chon binh thuong');
select throws_ok(format($$select public.quote_select(%L)$$, (select resp->>'id' from t293_resp where key = 'sB')), 'P0001', 'ERR_QUOTE_ALREADY_SELECTED', 'mat hang da co bao gia duoc chon -> ERR_QUOTE_ALREADY_SELECTED');

-- 11. Bao gia da chon bi khoa; rut bao gia.
select public._t293_as('e0293000-0000-4000-8000-000000000a01');
select throws_ok($$select public.quote_save('e0293000-0000-4000-8000-000000000201', 'e0293000-0000-4000-8000-000000000701', 'e0293000-0000-4000-8000-000000000501', 100)$$, 'P0001', 'ERR_QUOTE_LOCKED', 'bao gia da chon khong sua duoc');
select throws_ok(format($$select public.quote_withdraw(%L, 'rut thu cho vui')$$, (select resp->>'id' from t293_resp where key = 's1')), 'P0001', 'ERR_QUOTE_LOCKED', 'bao gia da chon khong rut duoc');
select throws_ok(format($$select public.quote_withdraw(%L, 'rut cua nguoi khac')$$, (select resp->>'id' from t293_resp where key = 'sB')), 'P0001', 'ERR_FORBIDDEN:quote.select', 'rut bao gia nguoi khac can quote.select');

select public._t293_as('e0293000-0000-4000-8000-000000000a02');
select throws_ok(format($$select public.quote_withdraw(%L, 'ab')$$, (select resp->>'id' from t293_resp where key = 'sC')), 'P0001', 'ERR_INVALID_VALUE', 'ly do rut qua ngan -> ERR_INVALID_VALUE');
insert into t293_resp values ('wC', public.quote_withdraw((select (resp->>'id')::uuid from t293_resp where key = 'sC'), 'nhap nham gia'));
select is((select resp->>'ok' from t293_resp where key = 'wC'), 'true', 'nguoi nhap rut bao gia cua minh');

select public._t293_as('e0293000-0000-4000-8000-000000000a03');
insert into t293_resp values ('wB', public.quote_withdraw((select (resp->>'id')::uuid from t293_resp where key = 'sB'), 'NCC B bao nham mat hang'));
select is((select resp->>'ok' from t293_resp where key = 'wB'), 'true', 'quan ly (quote.select) rut bao gia cua nguoi khac');

-- 12. So sanh sau khi rut: chi con NCC A (da chon), B/C dem la da rut.
insert into t293_resp values ('cmp2', public.quote_compare('e0293000-0000-4000-8000-000000000201', null, 'e0293000-0000-4000-8000-000000000501'));
select is((select (resp->'items'->0->>'distinct_suppliers')::int from t293_resp where key = 'cmp2'), 1, 'sau khi rut: chi tinh bao gia con hieu luc');
select is((select resp->'items'->0->>'has_selected' from t293_resp where key = 'cmp2'), 'true', 'compare: mat hang da co bao gia duoc chon');

-- 13. Ngay tuong lai bi tu choi; ngay cu xem duoc (rong).
select throws_ok($$select public.quote_compare('e0293000-0000-4000-8000-000000000201', ((now() at time zone 'Asia/Ho_Chi_Minh')::date + 1))$$, 'P0001', 'ERR_INVALID_VALUE', 'ngay tuong lai -> ERR_INVALID_VALUE');
insert into t293_resp values ('past', public.quote_compare('e0293000-0000-4000-8000-000000000201', ((now() at time zone 'Asia/Ho_Chi_Minh')::date - 1)));
select is((select resp->>'is_today' from t293_resp where key = 'past'), 'false', 'ngay cu: is_today = false');

-- 14. Khong tim thay + form options.
select throws_ok($$select public.quote_select('e0293000-0000-4000-8000-0000000009aa')$$, 'P0001', 'ERR_QUOTE_NOT_FOUND', 'chon bao gia khong ton tai -> ERR_QUOTE_NOT_FOUND');
select public._t293_as('e0293000-0000-4000-8000-000000000a01');
insert into t293_resp values ('opt', public.quote_form_options('e0293000-0000-4000-8000-000000000201'));
select is(jsonb_array_length((select resp->'suppliers' from t293_resp where key = 'opt')), 3, 'form options: 3 NCC dang hoat dong (khong gom NCC cho duyet)');

select * from finish();
rollback;
