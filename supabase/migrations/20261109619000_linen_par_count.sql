-- ============================================================================
-- Q331 — Đồ vải: mức par và kiểm đếm tồn thực tế (M07e)
--   * Par = số lượng đồ vải cần có để vận hành (đặt cho từng mặt hàng đồ vải).
--   * Kiểm đếm tồn đồ vải toàn khách sạn: người đếm MÙ (không thấy par hay lần đếm trước).
--   * Báo cáo: thiếu so với par, thay đổi giữa 2 lần đếm, đối chiếu thiếu/hỏng khai báo
--     khi gửi giặt (Q322) → phần chưa giải thích.
--   * Không ghi sổ kho; quyền: linen.count, linen.par.manage (xem báo cáo: quyền linen.* sẵn có).
-- ============================================================================

insert into public.permissions (code, module, name_vi, description_vi, risk_level, sort_order)
values
  ('linen.count', 'Buồng phòng', 'Đếm tồn đồ vải (mù)',
   'Kiểm đếm số đồ vải hiện có mà không thấy mức par hay số đếm lần trước.', 'normal', 425),
  ('linen.par.manage', 'Buồng phòng', 'Đặt mức par đồ vải',
   'Đặt số lượng đồ vải cần có (par) cho từng mặt hàng.', 'sensitive', 426)
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_code)
select r.id, g.code
from public.roles r
join (values
  ('hk_attendant', 'linen.count'), ('hk_supervisor', 'linen.count'), ('sm_housekeeping', 'linen.count'),
  ('gm', 'linen.par.manage'), ('sm_manager', 'linen.par.manage'),
  ('hk_supervisor', 'linen.par.manage'), ('sm_housekeeping', 'linen.par.manage')
) as g(role_code, code) on g.role_code = r.code
where r.is_system
on conflict do nothing;

create table if not exists public.linen_par_levels (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id),
  item_id uuid not null references public.items(id),
  par_qty numeric(18,4) not null check (par_qty >= 0),
  set_by uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (property_id, item_id)
);

create table if not exists public.linen_counts (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id),
  business_date date not null default (now() at time zone 'Asia/Ho_Chi_Minh')::date,
  note text check (note is null or char_length(note) <= 300),
  status text not null default 'submitted' check (status in ('submitted', 'voided')),
  counted_by uuid references auth.users(id) default auth.uid(),
  counted_at timestamptz not null default now(),
  void_reason text,
  voided_by uuid references auth.users(id),
  voided_at timestamptz,
  updated_at timestamptz not null default now(),
  check ((status = 'voided') = (void_reason is not null))
);
-- Mỗi khách sạn tối đa 1 lần đếm hiệu lực mỗi ngày nghiệp vụ.
create unique index if not exists linen_counts_one_per_day
  on public.linen_counts (property_id, business_date) where status = 'submitted';

create table if not exists public.linen_count_lines (
  id uuid primary key default gen_random_uuid(),
  count_id uuid not null references public.linen_counts(id) on delete cascade,
  property_id uuid not null references public.properties(id),
  item_id uuid not null references public.items(id),
  qty numeric(18,4) not null check (qty >= 0),
  unique (count_id, item_id)
);

alter table public.linen_par_levels enable row level security;
alter table public.linen_counts enable row level security;
alter table public.linen_count_lines enable row level security;

-- Chỉ người được xem số lượng đồ vải đọc trực tiếp; người đếm mù không SELECT được.
create policy linen_par_levels_select on public.linen_par_levels for select to authenticated
  using (property_id in (select public.my_property_ids())
    and (public.has_perm(property_id, 'linen.par.manage') or public.has_perm(property_id, 'linen.manage')
      or public.has_perm(property_id, 'linen.view') or public.has_perm(property_id, 'linen.send')));
create policy linen_counts_select on public.linen_counts for select to authenticated
  using (property_id in (select public.my_property_ids())
    and (public.has_perm(property_id, 'linen.manage') or public.has_perm(property_id, 'linen.view')
      or public.has_perm(property_id, 'linen.send') or public.has_perm(property_id, 'linen.par.manage')));
create policy linen_count_lines_select on public.linen_count_lines for select to authenticated
  using (property_id in (select public.my_property_ids())
    and (public.has_perm(property_id, 'linen.manage') or public.has_perm(property_id, 'linen.view')
      or public.has_perm(property_id, 'linen.send') or public.has_perm(property_id, 'linen.par.manage')));
revoke insert, update, delete on public.linen_par_levels from anon, authenticated;
revoke insert, update, delete on public.linen_counts from anon, authenticated;
revoke insert, update, delete on public.linen_count_lines from anon, authenticated;

create trigger trg_linen_par_levels_updated_at before update on public.linen_par_levels
  for each row execute function public.set_updated_at();
create trigger trg_linen_counts_updated_at before update on public.linen_counts
  for each row execute function public.set_updated_at();
create trigger trg_linen_par_levels_audit after insert or update or delete on public.linen_par_levels
  for each row execute function public.audit_trigger();
create trigger trg_linen_counts_audit after insert or update or delete on public.linen_counts
  for each row execute function public.audit_trigger();
create trigger trg_linen_count_lines_audit after insert or update or delete on public.linen_count_lines
  for each row execute function public.audit_trigger();

-- Mặt hàng đồ vải đang hoạt động của tổ chức.
create or replace function public._linen_items(p_property uuid)
returns table (id uuid, code text, name text, uom text)
language sql stable security definer set search_path = public, auth, pg_temp
as $$
  select i.id, i.code, i.name, i.stock_uom
  from public.items i
  join public.item_groups g on g.id = i.group_id and g.org_id = i.org_id
  join public.properties p on p.org_id = i.org_id
  where p.id = p_property and g.kind = 'linen' and i.status = 'active'
$$;
revoke all on function public._linen_items(uuid) from public, anon, authenticated;

-- Quyền xem số lượng/báo cáo tồn đồ vải.
create or replace function public._linen_can_see_stock(p_property uuid)
returns boolean language sql stable security definer set search_path = public, auth, pg_temp
as $$
  select public.has_perm(p_property, 'linen.manage') or public.has_perm(p_property, 'linen.view')
      or public.has_perm(p_property, 'linen.send') or public.has_perm(p_property, 'linen.par.manage')
$$;
revoke all on function public._linen_can_see_stock(uuid) from public, anon, authenticated;

-- Mức par: danh sách (kèm mặt hàng chưa đặt) và lưu.
create or replace function public.linen_par_list(p_property uuid)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
begin
  if auth.uid() is null or not public._linen_can_see_stock(p_property) then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:linen.view';
  end if;
  return jsonb_build_object(
    'ok', true,
    'editable', public.has_perm(p_property, 'linen.par.manage'),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'item_id', i.id, 'code', i.code, 'name', i.name, 'uom', i.uom,
        'par_qty', pl.par_qty) order by i.name)
      from public._linen_items(p_property) i
      left join public.linen_par_levels pl
        on pl.property_id = p_property and pl.item_id = i.id), '[]'::jsonb)
  );
end;
$$;

create or replace function public.linen_par_save(p_property uuid, p_lines jsonb)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_org uuid;
  v_line jsonb;
  v_item uuid;
  v_qty numeric;
  v_set integer := 0;
  v_del integer := 0;
begin
  perform public.require_perm(p_property, 'linen.par.manage');
  if p_lines is null or jsonb_typeof(p_lines) <> 'array'
    or jsonb_array_length(p_lines) not between 1 and 100 then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  select org_id into v_org from public.properties where id = p_property;
  for v_line in select * from jsonb_array_elements(p_lines) loop
    v_item := nullif(v_line ->> 'item_id', '')::uuid;
    if v_item is null or not exists (select 1 from public._linen_items(p_property) i where i.id = v_item) then
      raise exception 'ERR_ITEM_NOT_FOUND';
    end if;
    if v_line -> 'par_qty' is null or jsonb_typeof(v_line -> 'par_qty') = 'null' then
      delete from public.linen_par_levels where property_id = p_property and item_id = v_item;
      if found then v_del := v_del + 1; end if;
    else
      v_qty := (v_line ->> 'par_qty')::numeric;
      if v_qty < 0 or v_qty > 1000000 then raise exception 'ERR_INVALID_VALUE'; end if;
      insert into public.linen_par_levels (org_id, property_id, item_id, par_qty)
      values (v_org, p_property, v_item, v_qty)
      on conflict (property_id, item_id) do update set par_qty = excluded.par_qty, set_by = auth.uid();
      v_set := v_set + 1;
    end if;
  end loop;
  return jsonb_build_object('ok', true, 'saved', v_set, 'deleted', v_del);
end;
$$;

-- Form đếm (MÙ): chỉ danh sách mặt hàng + đã có lần đếm hôm nay hay chưa.
create or replace function public.linen_count_form(p_property uuid)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
begin
  perform public.require_perm(p_property, 'linen.count');
  return jsonb_build_object(
    'ok', true,
    'done_today', exists (select 1 from public.linen_counts c
      where c.property_id = p_property and c.status = 'submitted'
        and c.business_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date),
    'items', coalesce((select jsonb_agg(jsonb_build_object(
        'item_id', i.id, 'code', i.code, 'name', i.name, 'uom', i.uom) order by i.name)
      from public._linen_items(p_property) i), '[]'::jsonb)
  );
end;
$$;

-- Nộp kết quả đếm: [{item_id, qty}]; mặt hàng không đếm thì giữ số lần đếm gần nhất khi báo cáo.
create or replace function public.linen_count_submit(p_property uuid, p_lines jsonb, p_note text default null)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_org uuid;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  v_id uuid;
  v_line jsonb;
  v_item uuid;
  v_qty numeric;
  v_n integer := 0;
begin
  perform public.require_perm(p_property, 'linen.count');
  if p_lines is null or jsonb_typeof(p_lines) <> 'array'
    or jsonb_array_length(p_lines) not between 1 and 100
    or (v_note is not null and char_length(v_note) > 300) then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  if exists (select 1 from public.linen_counts c
    where c.property_id = p_property and c.status = 'submitted'
      and c.business_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date) then
    raise exception 'ERR_LINEN_COUNT_EXISTS';
  end if;
  select org_id into v_org from public.properties where id = p_property;
  insert into public.linen_counts (org_id, property_id, note)
  values (v_org, p_property, v_note) returning id into v_id;
  for v_line in select * from jsonb_array_elements(p_lines) loop
    v_item := nullif(v_line ->> 'item_id', '')::uuid;
    v_qty := (v_line ->> 'qty')::numeric;
    if v_item is null or v_qty is null or v_qty < 0 or v_qty > 1000000 then
      raise exception 'ERR_INVALID_VALUE';
    end if;
    if not exists (select 1 from public._linen_items(p_property) i where i.id = v_item) then
      raise exception 'ERR_ITEM_NOT_FOUND';
    end if;
    insert into public.linen_count_lines (count_id, property_id, item_id, qty)
    values (v_id, p_property, v_item, v_qty);
    v_n := v_n + 1;
  end loop;
  return jsonb_build_object('ok', true, 'id', v_id, 'lines', v_n);
exception when unique_violation then
  raise exception 'ERR_INVALID_VALUE';
end;
$$;

-- Hủy một lần đếm sai (kèm lý do) để đếm lại trong ngày.
create or replace function public.linen_count_void(p_count uuid, p_reason text)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_row public.linen_counts%rowtype;
  v_reason text := btrim(coalesce(p_reason, ''));
begin
  select * into v_row from public.linen_counts where id = p_count;
  if not found then raise exception 'ERR_INVALID_VALUE'; end if;
  perform public.require_perm(v_row.property_id, 'linen.manage');
  if char_length(v_reason) < 5 or char_length(v_reason) > 300 then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  if v_row.status <> 'submitted' then raise exception 'ERR_INVALID_STATUS'; end if;
  update public.linen_counts set status = 'voided', void_reason = v_reason,
    voided_by = auth.uid(), voided_at = now() where id = p_count;
  return jsonb_build_object('ok', true, 'id', p_count);
end;
$$;

-- Báo cáo tồn đồ vải: par, 2 lần đếm gần nhất, thiếu thiếu/hỏng khai báo giữa 2 lần.
create or replace function public.linen_stock_report(p_property uuid)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_rows jsonb;
  v_last_date date;
  v_last_id uuid;
  v_last_by text;
begin
  if auth.uid() is null or not public._linen_can_see_stock(p_property) then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:linen.view';
  end if;
  select c.business_date, c.id, p.full_name into v_last_date, v_last_id, v_last_by
  from public.linen_counts c left join public.profiles p on p.id = c.counted_by
  where c.property_id = p_property and c.status = 'submitted'
  order by c.business_date desc, c.counted_at desc limit 1;

  with items as (
    select * from public._linen_items(p_property)
  ),
  ranked as (
    select l.item_id, c.id as count_id, c.business_date, l.qty,
      row_number() over (partition by l.item_id order by c.business_date desc, c.counted_at desc) as rn
    from public.linen_count_lines l
    join public.linen_counts c on c.id = l.count_id
    where c.property_id = p_property and c.status = 'submitted'
  ),
  calc as (
    select i.id as item_id, i.code, i.name, i.uom,
      pl.par_qty,
      r1.qty as last_qty, r1.business_date as last_date,
      r2.qty as prev_qty, r2.business_date as prev_date,
      (select coalesce(sum(bl.qty_missing), 0) from public.linen_batch_lines bl
        join public.linen_batches b on b.id = bl.batch_id
        where bl.item_id = i.id and b.property_id = p_property and b.status = 'received'
          and b.business_date > r2.business_date and b.business_date <= r1.business_date) as missing,
      (select coalesce(sum(bl.qty_damaged), 0) from public.linen_batch_lines bl
        join public.linen_batches b on b.id = bl.batch_id
        where bl.item_id = i.id and b.property_id = p_property and b.status = 'received'
          and b.business_date > r2.business_date and b.business_date <= r1.business_date) as damaged
    from items i
    left join public.linen_par_levels pl on pl.property_id = p_property and pl.item_id = i.id
    left join ranked r1 on r1.item_id = i.id and r1.rn = 1
    left join ranked r2 on r2.item_id = i.id and r2.rn = 2
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'item_id', item_id, 'code', code, 'name', name, 'uom', uom,
      'par_qty', par_qty,
      'last_qty', last_qty, 'last_date', last_date,
      'prev_qty', prev_qty, 'prev_date', prev_date,
      'shortfall', case when par_qty is not null and last_qty is not null
        then greatest(par_qty - last_qty, 0) end,
      'change', case when prev_qty is not null then last_qty - prev_qty end,
      'reported_missing', case when prev_qty is not null then missing end,
      'reported_damaged', case when prev_qty is not null then damaged end,
      'unexplained', case when prev_qty is not null
        then (prev_qty - last_qty) - (missing + damaged) end,
      'status', case
        when last_qty is null then 'no_count'
        when par_qty is null then 'no_par'
        when last_qty < par_qty then 'below_par'
        else 'ok' end
    ) order by name), '[]'::jsonb)
  into v_rows
  from calc;

  return jsonb_build_object(
    'ok', true, 'last_count_date', v_last_date, 'last_count_id', v_last_id,
    'last_count_by', v_last_by,
    'can_void', public.has_perm(p_property, 'linen.manage'),
    'items', v_rows);
end;
$$;

revoke all on function public.linen_par_list(uuid) from public, anon, authenticated;
revoke all on function public.linen_par_save(uuid, jsonb) from public, anon, authenticated;
revoke all on function public.linen_count_form(uuid) from public, anon, authenticated;
revoke all on function public.linen_count_submit(uuid, jsonb, text) from public, anon, authenticated;
revoke all on function public.linen_count_void(uuid, text) from public, anon, authenticated;
revoke all on function public.linen_stock_report(uuid) from public, anon, authenticated;
grant execute on function public.linen_par_list(uuid) to authenticated;
grant execute on function public.linen_par_save(uuid, jsonb) to authenticated;
grant execute on function public.linen_count_form(uuid) to authenticated;
grant execute on function public.linen_count_submit(uuid, jsonb, text) to authenticated;
grant execute on function public.linen_count_void(uuid, text) to authenticated;
grant execute on function public.linen_stock_report(uuid) to authenticated;
