-- Q304 (30/11/2026, Duy: "lam website nhanh hon"): my_permissions set-based.
-- Truoc: array_agg over permissions WHERE has_perm(p_property, p.code) -> goi has_perm (truy van nang,
--   nhieu EXISTS) cho TUNG ma quyen (~trăm ma), trung binh 28 ms, toi da 1,8 s; day la RPC bi goi nhieu nhat
--   (10.5k lan) vi moi layout/trang goi.
-- Nay: mot truy van theo tap — overrides + quyen tu vai tro tinh MOT lan, ket qua y het has_perm(p_property, code)
--   (p_warehouse = null): deny > allow > vai tro; khach san khong ton tai -> rong; chua dang nhap -> rong.
create or replace function public.my_permissions(p_property uuid)
returns text[]
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  with ctx as (
    select auth.uid() as uid,
           (now() at time zone 'Asia/Ho_Chi_Minh')::date as today
  ),
  prop as (
    select pr.id, pr.org_id from public.properties pr where pr.id = p_property
  ),
  ov as (
    select o.permission_code, o.effect
    from public.user_permission_overrides o, ctx c
    where o.user_id = c.uid
      and (o.property_id is null or (p_property is not null and o.property_id = p_property))
      and c.today between o.valid_from and coalesce(o.valid_to, 'infinity'::date)
  ),
  role_codes as (
    select distinct rp.permission_code
    from public.user_property_roles upr
    join public.roles r on r.id = upr.role_id and r.active
    join public.role_permissions rp on rp.role_id = r.id
    cross join ctx c
    left join prop on true
    where upr.user_id = c.uid
      and (upr.property_id = p_property or upr.property_id is null)
      and (prop.id is null or r.org_id = prop.org_id)
      and c.today between upr.valid_from and coalesce(upr.valid_to, 'infinity'::date)
      and (
        (p_property is null and upr.warehouse_ids is null and upr.outlet_ids is null)
        or (
          p_property is not null
          and (
            (upr.warehouse_ids is null and upr.outlet_ids is null)
            or exists (
              select 1 from public.warehouses w
              where w.id = any(upr.warehouse_ids) and w.property_id = p_property
            )
            or exists (
              select 1 from public.outlets o
              where o.id = any(upr.outlet_ids) and o.property_id = p_property
            )
          )
        )
      )
  )
  select case
    when (select uid from ctx) is null then '{}'::text[]
    when p_property is not null and not exists (select 1 from prop) then '{}'::text[]
    else coalesce((
      select array_agg(p.code order by p.code)
      from public.permissions p
      where not exists (select 1 from ov where ov.permission_code = p.code and ov.effect = 'deny')
        and (
          exists (select 1 from ov where ov.permission_code = p.code and ov.effect = 'allow')
          or p.code in (select permission_code from role_codes)
        )
    ), '{}'::text[])
  end
$$;
