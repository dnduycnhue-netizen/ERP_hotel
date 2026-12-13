-- T-005 pgTAP: RPC quản trị người dùng/vai trò (docs/09-API-RPC.md mục 9).
-- Chạy bằng `supabase test db` ở local (cần Docker). KHÔNG chạy lên production.
-- Cập nhật admin-relax 10/11/2026: ERR_SELF_GRANT ở assign/override và
-- ERR_SYSTEM_ROLE ở save/copy/set_permissions đã gỡ — các kiểm tra 6, 7,
-- 18, 20, 22 đổi từ throws_ok sang ok. Các chặn còn giữ (thu hồi/khóa
-- chính mình, ngừng dùng sys_admin, quản trị cuối) giữ nguyên.
-- Fixture dùng chung dải UUID với org_access_test.sql; mỗi file test chạy
-- trong transaction riêng rồi rollback nên không xung đột.
begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(35);

-- Baseline truoc fixture: so quan tri chuoi da co tren DB. Production co
-- tai khoan Duy/owner giu sys_admin cap chuoi nen baseline co the > 0;
-- test 1/10/14/26/27 phai cong baseline thay vi hard-code 2 (app dung theo
-- spec: guard ERR_LAST_ADMIN chi chan khi tong <= 2). Tien le admin_relax
-- (commit 2b992d2): test 10/12 baseline-aware.
create temp table pg_tap_admin_users_baseline as
select public.admin_count() as chain_admins;

-- Bang tam giu ket qua cac probe thu-cham-guard (revoke/khoa/deny) chay
-- duoi role authenticated: DO block bat exception, ghi 'OK' hoac message
-- loi vao day de assert sau. Dung DO block thay vi ham pg_temp nhu
-- admin_relax (co che DO + bang tam da chung minh o T-023/T-026, tranh
-- rui ro goi ham pg_temp duoi SET ROLE chua kiem chung).
create temp table pg_tap_admin_users_probe (key text primary key, result text);

-- Hai bang tam tao duoi role postgres, doc/ghi o test 1/10/14/26/27 duoi
-- role authenticated -> cap quyen truoc khi doi role (khong thi 42501,
-- bay da can T-043/C1/T-040/admin_relax).
grant all on pg_tap_admin_users_baseline, pg_tap_admin_users_probe to authenticated;

insert into public.organizations (id, name)
values ('00000000-0000-4000-8000-000000000001', 'pgTAP organization')
on conflict (id) do nothing;

insert into public.legal_entities (
  id, org_id, code, name, accounting_regime, costing_method
)
values
  ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000001', 'TAP01', 'pgTAP entity 01', 'TT99', 'moving_avg')
on conflict (id) do nothing;

insert into public.properties (
  id, org_id, legal_entity_id, code, name, sod_profile
)
values
  ('00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000101', 'TAP01', 'pgTAP property 01', 'with_cc')
on conflict (id) do nothing;

insert into public.warehouses (
  id, property_id, outlet_id, room_id, code, name, kind
)
values
  ('00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-000000000201', null, null, 'TAP_MAIN', 'pgTAP main', 'main')
on conflict (id) do nothing;

insert into public.roles (id, org_id, code, name_vi, is_system)
values
  ('00000000-0000-4000-8000-000000000517', '00000000-0000-4000-8000-000000000001', 'sys_admin', 'Quản trị hệ thống', true),
  ('00000000-0000-4000-8000-000000000507', '00000000-0000-4000-8000-000000000001', 'pg_tap_storekeeper', 'pgTAP storekeeper', true)
on conflict (id) do nothing;

insert into public.role_permissions (role_id, permission_code)
values
  ('00000000-0000-4000-8000-000000000517', 'admin.users.manage'),
  ('00000000-0000-4000-8000-000000000517', 'admin.roles.manage'),
  ('00000000-0000-4000-8000-000000000517', 'admin.permissions.override'),
  ('00000000-0000-4000-8000-000000000507', 'receiving.perform')
on conflict do nothing;

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data
)
values
  (
    '00000000-0000-4000-8000-000000000a11',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'admin-one@example.test', '',
    now(), now(), now(), '{}'::jsonb, '{"full_name":"Quản trị một"}'::jsonb
  ),
  (
    '00000000-0000-4000-8000-000000000a12',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'admin-two@example.test', '',
    now(), now(), now(), '{}'::jsonb, '{"full_name":"Quản trị hai"}'::jsonb
  ),
  (
    '00000000-0000-4000-8000-000000000a13',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'target-user@example.test', '',
    now(), now(), now(), '{}'::jsonb, '{"full_name":"Nhân viên mục tiêu"}'::jsonb
  );

insert into public.user_property_roles (user_id, role_id, property_id)
values
  (
    '00000000-0000-4000-8000-000000000a11',
    '00000000-0000-4000-8000-000000000517',
    null
  ),
  (
    '00000000-0000-4000-8000-000000000a12',
    '00000000-0000-4000-8000-000000000517',
    null
  );

select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000a11',
  true
);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000a11","role":"authenticated"}',
  true
);
set local role authenticated;

-- 1. Đếm quản trị chuỗi.
select is(
  (select public.admin_count()),
  (select chain_admins from pg_tap_admin_users_baseline) + 2,
  'admin_count counts baseline plus the two fixture chain admins'
);

-- 2. Kiểm tra quyền theo người dùng cụ thể.
set local role postgres;
select ok(
  public.user_has_perm(
    '00000000-0000-4000-8000-000000000a11', null, 'admin.users.manage'
  ),
  'user_has_perm grants chain admin permission to the first admin'
);
set local role authenticated;

-- 3. Gán vai trò cho người khác.
select ok(
  (
    select public.admin_user_assign_role(
      '00000000-0000-4000-8000-000000000a13',
      '00000000-0000-4000-8000-000000000507',
      '00000000-0000-4000-8000-000000000201'
    ) ->> 'ok'
  ) = 'true',
  'an admin can assign a role to another user'
);

-- 4. Quyền hiệu lực của người được gán.
select ok(
  (
    select public.admin_user_effective_permissions(
      '00000000-0000-4000-8000-000000000a13',
      '00000000-0000-4000-8000-000000000201'
    ) -> 'permissions'
  ) @> '[{"code": "receiving.perform", "granted": true, "source": "Vai trò pgTAP storekeeper"}]'::jsonb,
  'effective permissions show the granted permission with its role source'
);

-- 5. Quyền riêng chặn thắng vai trò.
select ok(
  (
    select public.admin_permission_override_set(
      '00000000-0000-4000-8000-000000000a13',
      '00000000-0000-4000-8000-000000000201',
      'receiving.perform',
      'deny',
      null,
      'pgTAP: verify deny override'
    ) ->> 'ok'
  ) = 'true',
  'an admin can set a deny override for another user'
);
select ok(
  (
    select public.admin_user_effective_permissions(
      '00000000-0000-4000-8000-000000000a13',
      '00000000-0000-4000-8000-000000000201'
    ) -> 'permissions'
  ) @> '[{"code": "receiving.perform", "granted": false}]'::jsonb,
  'a deny override removes the effective permission'
);

-- 6. Tự cấp quyền riêng cho chính mình được phép (admin-relax 10/11/2026:
-- ERR_SELF_GRANT ở admin_permission_override_set đã gỡ).
select ok(
  (
    select public.admin_permission_override_set(
      '00000000-0000-4000-8000-000000000a11',
      '00000000-0000-4000-8000-000000000201',
      'receiving.perform',
      'allow',
      null,
      'pgTAP: self grant is now allowed'
    ) ->> 'ok'
  ) = 'true',
  'an admin can set an override for themselves'
);

-- 7. Tự gán vai trò cho chính mình được phép (admin-relax 10/11/2026:
-- ERR_SELF_GRANT ở admin_user_assign_role đã gỡ).
select ok(
  (
    select public.admin_user_assign_role(
      '00000000-0000-4000-8000-000000000a11',
      '00000000-0000-4000-8000-000000000507',
      '00000000-0000-4000-8000-000000000201'
    ) ->> 'ok'
  ) = 'true',
  'an admin can assign a role to themselves'
);

-- 8. Thu hồi vai trò của người khác, kèm lý do.
select ok(
  (
    select public.admin_user_revoke_role(
      (
        select upr.id from public.user_property_roles upr
        where upr.user_id = '00000000-0000-4000-8000-000000000a13'
          and upr.role_id = '00000000-0000-4000-8000-000000000507'
      ),
      'pgTAP: revoke target role'
    ) ->> 'ok'
  ) = 'true',
  'an admin can revoke another user role assignment'
);
select is(
  (
    select upr.valid_to from public.user_property_roles upr
    where upr.user_id = '00000000-0000-4000-8000-000000000a13'
      and upr.role_id = '00000000-0000-4000-8000-000000000507'
  ),
  (now() at time zone 'Asia/Ho_Chi_Minh')::date,
  'revoking sets valid_to to today'
);

-- 9. Tự thu hồi vai trò của chính mình bị chặn.
select throws_ok(
  $$select public.admin_user_revoke_role(
    (
      select upr.id from public.user_property_roles upr
      where upr.user_id = '00000000-0000-4000-8000-000000000a11'
        and upr.role_id = '00000000-0000-4000-8000-000000000517'
    ),
    'pgTAP: self revoke must fail'
  )$$,
  'P0001',
  'ERR_SELF_GRANT',
  'revoking your own role raises ERR_SELF_GRANT'
);

-- 10. Thu hồi lần gán quản trị cuối cùng bị chặn — nhưng guard chỉ nổ
-- khi tổng quản trị chuỗi <= 2 (admin_require_not_last_admin). Production
-- đã có quản trị chuỗi ngoài fixture nên kỳ vọng phụ thuộc baseline:
-- baseline 0 -> ERR_LAST_ADMIN; baseline > 0 -> thu hồi thành công, gán
-- lại ngay để các test sau vẫn thấy đủ quản trị fixture.
do $$
declare
  v_assignment uuid;
  v_result text;
begin
  select upr.id into v_assignment
  from public.user_property_roles upr
  where upr.user_id = '00000000-0000-4000-8000-000000000a12'
    and upr.role_id = '00000000-0000-4000-8000-000000000517';
  begin
    perform public.admin_user_revoke_role(v_assignment, 'pgTAP: last admin revoke must fail');
    v_result := 'OK';
  exception
    when others then
      v_result := sqlerrm;
  end;
  if v_result = 'OK' then
    perform public.admin_user_assign_role(
      '00000000-0000-4000-8000-000000000a12',
      '00000000-0000-4000-8000-000000000517',
      null
    );
  end if;
  insert into pg_tap_admin_users_probe values ('revoke_a12', v_result);
end $$;
select is(
  (select result from pg_tap_admin_users_probe where key = 'revoke_a12'),
  case
    when (select chain_admins from pg_tap_admin_users_baseline) = 0 then 'ERR_LAST_ADMIN'
    else 'OK'
  end,
  'revoking the second admin assignment raises ERR_LAST_ADMIN only when it would leave fewer than two chain admins'
);

-- 11. Người không có quyền quản trị không gọi được RPC.
select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000a13',
  true
);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000a13","role":"authenticated"}',
  true
);
select throws_ok(
  $$select public.admin_user_set_pin(
    '00000000-0000-4000-8000-000000000a13', '123456'
  )$$,
  '42501',
  'ERR_FORBIDDEN:admin.users.manage',
  'a user without admin.users.manage cannot set a PIN'
);

select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000a11',
  true
);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000a11","role":"authenticated"}',
  true
);

-- 12. Đặt PIN hợp lệ: băm bcrypt, kiểm chứng được bằng crypt().
select ok(
  (
    select public.admin_user_set_pin(
      '00000000-0000-4000-8000-000000000a13', '123456'
    ) ->> 'ok'
  ) = 'true',
  'an admin can set a PIN for another user'
);
-- Doc truc tiep profiles.pin_hash duoi role authenticated rot 42501 (co y:
-- org_access.sql:814 chi grant select cac cot tru pin_hash; org_access_test
-- :461 khang dinh authenticated khong doc duoc pin_hash). Lay hash khi con
-- la postgres, ghi ket qua vao bang probe, roi khoi phuc JWT a11.
reset role;
insert into pg_tap_admin_users_probe values ('pin_a13_ok',
  case when extensions.crypt('123456',
    (select pin_hash from public.profiles where id = '00000000-0000-4000-8000-000000000a13'))
    = (select pin_hash from public.profiles where id = '00000000-0000-4000-8000-000000000a13')
    then 'OK' else 'FAIL' end);
set local role authenticated;
select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000a11',
  true
);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000a11","role":"authenticated"}',
  true
);
select is(
  (select result from pg_tap_admin_users_probe where key = 'pin_a13_ok'),
  'OK',
  'the stored PIN hash verifies with crypt'
);

-- 13. PIN sai định dạng bị chặn.
select throws_ok(
  $$select public.admin_user_set_pin(
    '00000000-0000-4000-8000-000000000a13', '12'
  )$$,
  'P0001',
  'ERR_INVALID_PIN',
  'a PIN shorter than 4 digits raises ERR_INVALID_PIN'
);

-- 14. Khóa quản trị cuối cùng bị chặn — guard như test 10: chỉ nổ khi
-- tổng <= 2; baseline > 0 -> khóa thành công, mở lại ngay.
do $$
declare
  v_result text;
begin
  begin
    perform public.admin_user_set_active(
      '00000000-0000-4000-8000-000000000a12', false, 'pgTAP: last admin lock must fail'
    );
    v_result := 'OK';
  exception
    when others then
      v_result := sqlerrm;
  end;
  if v_result = 'OK' then
    perform public.admin_user_set_active(
      '00000000-0000-4000-8000-000000000a12', true, 'pgTAP: restore after last-admin probe'
    );
  end if;
  insert into pg_tap_admin_users_probe values ('lock_a12', v_result);
end $$;
select is(
  (select result from pg_tap_admin_users_probe where key = 'lock_a12'),
  case
    when (select chain_admins from pg_tap_admin_users_baseline) = 0 then 'ERR_LAST_ADMIN'
    else 'OK'
  end,
  'locking the second admin raises ERR_LAST_ADMIN only when it would leave fewer than two chain admins'
);

-- 15. Tự khóa chính mình bị chặn.
select throws_ok(
  $$select public.admin_user_set_active(
    '00000000-0000-4000-8000-000000000a11', false
  )$$,
  'P0001',
  'ERR_SELF_GRANT',
  'locking yourself raises ERR_SELF_GRANT'
);

-- 16. Khóa rồi mở lại tài khoản thường.
select ok(
  (
    select public.admin_user_set_active(
      '00000000-0000-4000-8000-000000000a13', false, 'pgTAP: lock target'
    ) ->> 'ok'
  ) = 'true',
  'an admin can lock a regular account'
);
select is(
  (select p.active from public.profiles p where p.id = '00000000-0000-4000-8000-000000000a13'),
  false,
  'the locked profile has active = false'
);
select ok(
  (
    select public.admin_user_set_active(
      '00000000-0000-4000-8000-000000000a13', true, 'pgTAP: unlock target'
    ) ->> 'ok'
  ) = 'true',
  'an admin can unlock the account again'
);

-- 17. Tạo vai trò mới.
select ok(
  (
    select public.admin_role_save(
      '{"org_id": "00000000-0000-4000-8000-000000000001", "code": "pg_tap_counter", "name_vi": "Kiểm kê viên pgTAP"}'::jsonb
    ) ->> 'ok'
  ) = 'true',
  'an admin can create a role'
);

-- 18. Sửa được vai trò hệ thống (admin-relax 10/11/2026: ERR_SYSTEM_ROLE
-- ở admin_role_save đã gỡ; chỉ ngừng dùng sys_admin vẫn bị chặn, xem 25).
select ok(
  (
    select public.admin_role_save(
      '{"id": "00000000-0000-4000-8000-000000000517", "org_id": "00000000-0000-4000-8000-000000000001", "code": "sys_admin", "name_vi": "Đổi tên sys_admin"}'::jsonb
    ) ->> 'ok'
  ) = 'true',
  'an admin can rename the sys_admin role'
);

-- 19. Sao chép vai trò kèm ma trận quyền.
select ok(
  (
    select public.admin_role_copy(
      '00000000-0000-4000-8000-000000000507', 'Thủ kho sao chép pgTAP'
    ) ->> 'ok'
  ) = 'true',
  'an admin can copy a role'
);
select is(
  (
    select count(*)::int from public.role_permissions rp
    where rp.role_id = (
      select r.id from public.roles r where r.code like 'copy_pg_tap_storekeeper%'
    )
  ),
  1,
  'the copied role keeps the source permission matrix'
);

-- 20. Sao chép được vai trò hệ thống (admin-relax 10/11/2026:
-- ERR_SYSTEM_ROLE ở admin_role_copy đã gỡ).
select ok(
  (
    select public.admin_role_copy(
      '00000000-0000-4000-8000-000000000517', 'Sao chép sys_admin'
    ) ->> 'ok'
  ) = 'true',
  'an admin can copy the sys_admin role'
);

-- 21. Ghi đè ma trận quyền: trả added/removed/conflicts.
select ok(
  (
    select public.admin_role_set_permissions(
      (
        select r.id from public.roles r where r.code like 'copy_pg_tap_storekeeper%'
      ),
      array['receiving.post', 'po.create']
    ) -> 'conflicts'
  ) @> '[{"permission_a": "po.create", "permission_b": "receiving.post"}]'::jsonb,
  'setting a conflicting permission pair reports the SoD conflict'
);
select ok(
  (
    select public.admin_role_set_permissions(
      (
        select r.id from public.roles r where r.code like 'copy_pg_tap_storekeeper%'
      ),
      array['receiving.perform']
    ) -> 'removed'
  ) @> '["po.create"]'::jsonb,
  'removing the conflicting permission reports it as removed'
);

-- 22. Ghi đè được ma trận của vai trò hệ thống (admin-relax 10/11/2026:
-- ERR_SYSTEM_ROLE ở admin_role_set_permissions đã gỡ). Giữ nguyên các
-- quyền quản trị để các kiểm tra sau (26, 27) còn ý nghĩa.
select ok(
  (
    select public.admin_role_set_permissions(
      '00000000-0000-4000-8000-000000000517',
      array['admin.users.manage', 'admin.roles.manage', 'admin.permissions.override', 'receiving.perform']
    ) -> 'added'
  ) @> '["receiving.perform"]'::jsonb,
  'setting permissions on sys_admin adds the new permission'
);

-- 23. Kiểm tra xung đột SoD của vai trò.
select ok(
  (
    select public.admin_sod_conflict_check(
      null,
      (select r.id from public.roles r where r.code like 'copy_pg_tap_storekeeper%')
    ) -> 'conflicts'
  ) = '[]'::jsonb,
  'a role without conflicting pairs reports no conflicts'
);

-- 24. Ngừng dùng vai trò sao chép.
select ok(
  (
    select public.admin_role_deactivate(
      (select r.id from public.roles r where r.code like 'copy_pg_tap_storekeeper%')
    ) ->> 'ok'
  ) = 'true',
  'an admin can deactivate a copied role'
);

-- 25. Không ngừng được vai trò hệ thống.
select throws_ok(
  $$select public.admin_role_deactivate(
    '00000000-0000-4000-8000-000000000517'
  )$$,
  'P0001',
  'ERR_SYSTEM_ROLE',
  'deactivating sys_admin raises ERR_SYSTEM_ROLE'
);

-- 26. Chặn quyền quản trị cấp chuỗi của quản trị cuối bị chặn — guard như
-- test 10: chỉ nổ khi tổng <= 2; baseline > 0 -> deny thành công, đặt lại
-- 'allow' ngay để a12 giữ quyền cho test 27.
do $$
declare
  v_result text;
begin
  begin
    perform public.admin_permission_override_set(
      '00000000-0000-4000-8000-000000000a12',
      null,
      'admin.users.manage',
      'deny',
      null,
      'pgTAP: deny last admin must fail'
    );
    v_result := 'OK';
  exception
    when others then
      v_result := sqlerrm;
  end;
  if v_result = 'OK' then
    perform public.admin_permission_override_set(
      '00000000-0000-4000-8000-000000000a12',
      null,
      'admin.users.manage',
      'allow',
      null,
      'pgTAP: restore after last-admin probe'
    );
  end if;
  insert into pg_tap_admin_users_probe values ('deny_a12', v_result);
end $$;
select is(
  (select result from pg_tap_admin_users_probe where key = 'deny_a12'),
  case
    when (select chain_admins from pg_tap_admin_users_baseline) = 0 then 'ERR_LAST_ADMIN'
    else 'OK'
  end,
  'denying a chain admin permission of the second admin raises ERR_LAST_ADMIN only when it would leave fewer than two chain admins'
);

-- 27. Số quản trị không đổi sau các thao tác bị chặn.
select is(
  (select public.admin_count()),
  (select chain_admins from pg_tap_admin_users_baseline) + 2,
  'admin_count is still baseline + 2 after the blocked operations'
);

select ok(num_failed() = 0, 'all preceding pgTAP assertions passed');
select * from finish();
rollback;
