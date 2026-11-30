-- Q304 pgTAP: my_permissions (set-based) == danh sach ma co has_perm = true, cho moi ban chat quyen:
-- vai tro, allow override, deny override, vai tro het han, khach san khac/khong ton tai, chua dang nhap.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(8);

insert into public.organizations (id, name) values ('e0304000-0000-4000-8000-000000000001', 'Q304 Org');
insert into public.legal_entities (id, org_id, code, name) values
  ('e0304000-0000-4000-8000-000000000101', 'e0304000-0000-4000-8000-000000000001', 'Q304', 'Entity Q304'),
  ('e0304000-0000-4000-8000-000000000102', 'e0304000-0000-4000-8000-000000000001', 'Q304B', 'Entity Q304 B');
insert into public.properties (id, org_id, legal_entity_id, code, name, sod_profile) values
  ('e0304000-0000-4000-8000-000000000201', 'e0304000-0000-4000-8000-000000000001', 'e0304000-0000-4000-8000-000000000101', 'P3041', 'Property Q304', 'with_cc'),
  ('e0304000-0000-4000-8000-000000000202', 'e0304000-0000-4000-8000-000000000001', 'e0304000-0000-4000-8000-000000000102', 'P3042', 'Property Q304 B', 'with_cc');

insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
values
  ('e0304000-0000-4000-8000-000000000a01', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'u1-q304@test.com', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb);
insert into public.profiles (id, employee_code, full_name) values ('e0304000-0000-4000-8000-000000000a01', 'NV30401', 'Q304')
  on conflict (id) do update set employee_code = excluded.employee_code, full_name = excluded.full_name;

insert into public.roles (id, org_id, code, name_vi) values
  ('e0304000-0000-4000-8000-000000000601', 'e0304000-0000-4000-8000-000000000001', 'r_q304', 'Vai tro Q304'),
  ('e0304000-0000-4000-8000-000000000602', 'e0304000-0000-4000-8000-000000000001', 'r_q304_old', 'Vai tro het han Q304');
insert into public.role_permissions (role_id, permission_code) values
  ('e0304000-0000-4000-8000-000000000601', 'supplier.score.view'),
  ('e0304000-0000-4000-8000-000000000601', 'quote.view'),
  ('e0304000-0000-4000-8000-000000000602', 'receiving.perform');
insert into public.user_property_roles (user_id, role_id, property_id, valid_from, valid_to) values
  ('e0304000-0000-4000-8000-000000000a01', 'e0304000-0000-4000-8000-000000000601', 'e0304000-0000-4000-8000-000000000201', current_date - 10, null),
  ('e0304000-0000-4000-8000-000000000a01', 'e0304000-0000-4000-8000-000000000602', 'e0304000-0000-4000-8000-000000000201', current_date - 30, current_date - 5);
insert into public.user_permission_overrides (user_id, property_id, permission_code, effect, valid_from, reason) values
  ('e0304000-0000-4000-8000-000000000a01', 'e0304000-0000-4000-8000-000000000201', 'quote.view', 'deny', current_date - 1, 'test deny'),
  ('e0304000-0000-4000-8000-000000000a01', 'e0304000-0000-4000-8000-000000000201', 'po.view', 'allow', current_date - 1, 'test allow');

select set_config('request.jwt.claims', '{"sub":"e0304000-0000-4000-8000-000000000a01","role":"authenticated"}', true);

select ok('supplier.score.view' = any(public.my_permissions('e0304000-0000-4000-8000-000000000201')), 'quyen tu vai tro con han co mat');
select ok(not ('quote.view' = any(public.my_permissions('e0304000-0000-4000-8000-000000000201'))), 'deny override thang vai tro');
select ok('po.view' = any(public.my_permissions('e0304000-0000-4000-8000-000000000201')), 'allow override cap quyen khong co o vai tro');
select ok(not ('receiving.perform' = any(public.my_permissions('e0304000-0000-4000-8000-000000000201'))), 'vai tro het han khong con quyen');
select is(public.my_permissions('e0304000-0000-4000-8000-000000000202'), '{}'::text[], 'khach san khong duoc gan vai tro: rong');
select is(public.my_permissions('e0304000-0000-4000-8000-000000000999'), '{}'::text[], 'khach san khong ton tai: rong');
select is(
  public.my_permissions('e0304000-0000-4000-8000-000000000201'),
  (select coalesce(array_agg(p.code order by p.code), '{}'::text[]) from public.permissions p
    where public.has_perm('e0304000-0000-4000-8000-000000000201', p.code)),
  'bang dung ket qua has_perm tung ma');

select set_config('request.jwt.claims', '', true);
select is(public.my_permissions('e0304000-0000-4000-8000-000000000201'), '{}'::text[], 'chua dang nhap: rong');

select * from finish();
rollback;
