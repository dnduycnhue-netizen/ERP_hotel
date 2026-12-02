-- ===========================================================================
-- Q325 — Buffet theo mẻ (M06e)
-- Bếp ghi từng mẻ nấu trong phiên buffet; cuối phiên ghi số phần thừa.
-- => biết số phần đã nấu, số phần ăn hết, phần bỏ phí, giá vốn buffet thật
-- (trước đây dòng buffet trong báo cáo F&B không có giá vốn).
-- Không tạo bút toán kho (kho đã trừ qua phiếu lĩnh / kiểm kê).
-- Không thêm mã quyền: ghi = restaurant.buffet.manage, xem = restaurant.view.
-- ===========================================================================

create table public.buffet_batches (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  legal_entity_id uuid not null references public.legal_entities(id),
  property_id uuid not null references public.properties(id),
  session_id uuid not null,
  recipe_id uuid not null,
  portions numeric(18,4) not null check (portions > 0),
  note text,
  status text not null default 'active' check (status in ('active', 'voided')),
  void_reason text,
  voided_by uuid references auth.users(id),
  voided_at timestamptz,
  created_by uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, org_id),
  foreign key (session_id, org_id)
    references public.buffet_sessions(id, org_id) on delete cascade,
  foreign key (recipe_id, org_id) references public.recipes(id, org_id),
  check ((status = 'voided') = (void_reason is not null))
);
create index buffet_batches_session_idx on public.buffet_batches (session_id);

create table public.buffet_leftovers (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  legal_entity_id uuid not null references public.legal_entities(id),
  property_id uuid not null references public.properties(id),
  session_id uuid not null,
  recipe_id uuid not null,
  leftover_portions numeric(18,4) not null check (leftover_portions >= 0),
  note text,
  created_by uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, org_id),
  unique (session_id, recipe_id),
  foreign key (session_id, org_id)
    references public.buffet_sessions(id, org_id) on delete cascade,
  foreign key (recipe_id, org_id) references public.recipes(id, org_id)
);

do $$
declare
  v_table text;
begin
  foreach v_table in array array['buffet_batches', 'buffet_leftovers'] loop
    execute format(
      'create trigger %I before insert or update or delete on public.%I for each row execute function public._restaurant_write_guard()',
      'trg_' || v_table || '_write_guard', v_table
    );
    execute format(
      'create trigger %I before update on public.%I for each row execute function public.set_updated_at()',
      'trg_' || v_table || '_updated_at', v_table
    );
  end loop;
end $$;

alter table public.buffet_batches enable row level security;
alter table public.buffet_leftovers enable row level security;

create policy buffet_batches_select on public.buffet_batches
for select using (
  property_id in (select public.my_property_ids())
  and (public.has_perm(property_id, 'restaurant.view')
    or public.has_perm(property_id, 'restaurant.buffet.manage'))
);

create policy buffet_leftovers_select on public.buffet_leftovers
for select using (
  property_id in (select public.my_property_ids())
  and (public.has_perm(property_id, 'restaurant.view')
    or public.has_perm(property_id, 'restaurant.buffet.manage'))
);

-- ---------------------------------------------------------------------------
-- Ghi 1 mẻ. Phiên 'planned' tự chuyển 'open' (bếp đã bắt đầu nấu).
-- p_portions NULL → lấy portions_per_batch của món.
-- ---------------------------------------------------------------------------
create or replace function public.buffet_batch_record(
  p_property_id uuid, p_session_id uuid, p_recipe_id uuid,
  p_portions numeric, p_note text
)
returns jsonb
language plpgsql security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_session public.buffet_sessions%rowtype;
  v_ppb numeric;
  v_portions numeric;
  v_id uuid;
begin
  perform public.require_perm(p_property_id, 'restaurant.buffet.manage');

  select * into v_session from public.buffet_sessions
  where id = p_session_id and property_id = p_property_id;
  if not found then raise exception 'ERR_INVALID_VALUE'; end if;
  if v_session.status not in ('planned', 'open') then
    raise exception 'ERR_INVALID_STATUS';
  end if;

  if not exists (select 1 from public.buffet_session_dishes
    where session_id = p_session_id and recipe_id = p_recipe_id) then
    raise exception 'ERR_BUFFET_DISH_NOT_IN_SESSION';
  end if;

  select portions_per_batch into v_ppb from public.recipes
  where id = p_recipe_id and org_id = v_session.org_id;
  v_portions := coalesce(p_portions, v_ppb);
  if v_portions is null or v_portions <= 0 then
    raise exception 'ERR_INVALID_VALUE';
  end if;

  perform set_config('app.restaurant_guard_bypass', 'on', true);

  insert into public.buffet_batches
    (org_id, legal_entity_id, property_id, session_id, recipe_id,
     portions, note)
  values
    (v_session.org_id, v_session.legal_entity_id, p_property_id,
     p_session_id, p_recipe_id, v_portions,
     nullif(btrim(coalesce(p_note, '')), ''))
  returning id into v_id;

  if v_session.status = 'planned' then
    update public.buffet_sessions set status = 'open'
    where id = p_session_id;
  end if;

  return jsonb_build_object('ok', true, 'id', v_id, 'portions', v_portions);
end;
$$;

revoke all on function public.buffet_batch_record(uuid, uuid, uuid, numeric, text)
  from public, anon, authenticated;
grant execute on function public.buffet_batch_record(uuid, uuid, uuid, numeric, text)
  to authenticated;

-- ---------------------------------------------------------------------------
-- Hủy 1 mẻ ghi nhầm (bắt buộc lý do; chỉ khi phiên chưa đóng).
-- ---------------------------------------------------------------------------
create or replace function public.buffet_batch_void(
  p_property_id uuid, p_batch_id uuid, p_reason text
)
returns jsonb
language plpgsql security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_batch public.buffet_batches%rowtype;
  v_status text;
begin
  perform public.require_perm(p_property_id, 'restaurant.buffet.manage');

  if btrim(coalesce(p_reason, '')) = '' then
    raise exception 'ERR_INVALID_VALUE';
  end if;

  select * into v_batch from public.buffet_batches
  where id = p_batch_id and property_id = p_property_id;
  if not found then raise exception 'ERR_INVALID_VALUE'; end if;
  if v_batch.status <> 'active' then raise exception 'ERR_INVALID_STATUS'; end if;

  select status into v_status from public.buffet_sessions
  where id = v_batch.session_id;
  if v_status not in ('planned', 'open') then
    raise exception 'ERR_INVALID_STATUS';
  end if;

  perform set_config('app.restaurant_guard_bypass', 'on', true);

  update public.buffet_batches set
    status = 'voided', void_reason = btrim(p_reason),
    voided_by = auth.uid(), voided_at = now()
  where id = p_batch_id;

  return jsonb_build_object('ok', true, 'id', p_batch_id);
end;
$$;

revoke all on function public.buffet_batch_void(uuid, uuid, text)
  from public, anon, authenticated;
grant execute on function public.buffet_batch_void(uuid, uuid, text)
  to authenticated;

-- ---------------------------------------------------------------------------
-- Ghi số phần thừa cuối phiên (upsert theo món). Cho phép khi phiên chưa
-- hủy (kể cả đã đóng — chỉ là số liệu báo cáo, không đụng sổ cái).
-- p_lines = [{recipe_id, leftover_portions, note}]
-- ---------------------------------------------------------------------------
create or replace function public.buffet_leftover_save(
  p_property_id uuid, p_session_id uuid, p_lines jsonb
)
returns jsonb
language plpgsql security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_session public.buffet_sessions%rowtype;
  v_line jsonb;
  v_recipe_id uuid;
  v_left numeric;
  v_cooked numeric;
  v_n integer := 0;
begin
  perform public.require_perm(p_property_id, 'restaurant.buffet.manage');

  if p_lines is null or jsonb_typeof(p_lines) <> 'array'
    or jsonb_array_length(p_lines) = 0 then
    raise exception 'ERR_INVALID_VALUE';
  end if;

  select * into v_session from public.buffet_sessions
  where id = p_session_id and property_id = p_property_id;
  if not found then raise exception 'ERR_INVALID_VALUE'; end if;
  if v_session.status = 'cancelled' then
    raise exception 'ERR_INVALID_STATUS';
  end if;

  perform set_config('app.restaurant_guard_bypass', 'on', true);

  for v_line in select * from jsonb_array_elements(p_lines) loop
    v_recipe_id := nullif(v_line ->> 'recipe_id', '')::uuid;
    v_left := (v_line ->> 'leftover_portions')::numeric;
    if v_recipe_id is null or v_left is null or v_left < 0 then
      raise exception 'ERR_INVALID_VALUE';
    end if;
    if not exists (select 1 from public.buffet_session_dishes
      where session_id = p_session_id and recipe_id = v_recipe_id) then
      raise exception 'ERR_BUFFET_DISH_NOT_IN_SESSION';
    end if;

    select coalesce(sum(portions), 0) into v_cooked
    from public.buffet_batches
    where session_id = p_session_id and recipe_id = v_recipe_id
      and status = 'active';
    if v_left > v_cooked then
      raise exception 'ERR_BUFFET_LEFTOVER_OVER';
    end if;

    insert into public.buffet_leftovers
      (org_id, legal_entity_id, property_id, session_id, recipe_id,
       leftover_portions, note)
    values
      (v_session.org_id, v_session.legal_entity_id, p_property_id,
       p_session_id, v_recipe_id, v_left,
       nullif(btrim(coalesce(v_line ->> 'note', '')), ''))
    on conflict (session_id, recipe_id) do update set
      leftover_portions = excluded.leftover_portions,
      note = excluded.note;
    v_n := v_n + 1;
  end loop;

  return jsonb_build_object('ok', true, 'id', p_session_id, 'lines', v_n);
end;
$$;

revoke all on function public.buffet_leftover_save(uuid, uuid, jsonb)
  from public, anon, authenticated;
grant execute on function public.buffet_leftover_save(uuid, uuid, jsonb)
  to authenticated;

-- ---------------------------------------------------------------------------
-- Tổng hợp theo mẻ + giá vốn thật của phiên.
-- Giá vốn/phần = recipe foodcost (giá trần hiện hành). Món chưa tính được
-- giá vốn → cost NULL, has_unknown_cost = true (tổng chỉ cộng món biết giá).
-- ---------------------------------------------------------------------------
create or replace function public.buffet_session_batches_get(
  p_property_id uuid, p_session_id uuid
)
returns jsonb
language plpgsql stable security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_session public.buffet_sessions%rowtype;
  v_lines jsonb;
  v_batches jsonb;
  v_cost_cooked numeric;
  v_cost_waste numeric;
  v_cooked numeric;
  v_leftover numeric;
  v_unknown boolean;
  v_leftover_known boolean;
  v_revenue numeric;
begin
  perform public.require_perm(p_property_id, 'restaurant.view');

  select * into v_session from public.buffet_sessions
  where id = p_session_id and property_id = p_property_id;
  if not found then raise exception 'ERR_INVALID_VALUE'; end if;

  with t as (
    select d.recipe_id, r.name as recipe_name, d.planned_qty,
      coalesce(b.portions, 0) as cooked, coalesce(b.n, 0) as batches,
      l.leftover_portions as leftover, f.foodcost as unit_cost,
      coalesce(f.has_unknown_cost, true) as unknown
    from public.buffet_session_dishes d
    join public.recipes r on r.id = d.recipe_id
    left join lateral (
      select sum(bb.portions) as portions, count(*)::integer as n
      from public.buffet_batches bb
      where bb.session_id = d.session_id and bb.recipe_id = d.recipe_id
        and bb.status = 'active'
    ) b on true
    left join public.buffet_leftovers l
      on l.session_id = d.session_id and l.recipe_id = d.recipe_id
    left join public._restaurant_foodcost_list(p_property_id) f
      on f.recipe_id = d.recipe_id
    where d.session_id = p_session_id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'recipe_id', recipe_id,
      'recipe_name', recipe_name,
      'planned_qty', planned_qty,
      'cooked_portions', cooked,
      'batch_count', batches,
      'leftover_portions', leftover,
      'eaten_portions', case when leftover is null then null
        else cooked - leftover end,
      'unit_cost', unit_cost,
      'cost_cooked', case when unit_cost is null then null
        else round(cooked * unit_cost, 2) end,
      'cost_waste', case when unit_cost is null or leftover is null then null
        else round(leftover * unit_cost, 2) end,
      'has_unknown_cost', unknown
    ) order by recipe_name), '[]'::jsonb),
    coalesce(sum(round(cooked * unit_cost, 2)), 0),
    coalesce(sum(round(leftover * unit_cost, 2)), 0),
    coalesce(sum(cooked), 0),
    coalesce(sum(leftover), 0),
    coalesce(bool_or(unknown and cooked > 0), false),
    coalesce(bool_and(leftover is not null) filter (where cooked > 0), false)
  into v_lines, v_cost_cooked, v_cost_waste, v_cooked, v_leftover,
    v_unknown, v_leftover_known
  from t;

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', bb.id,
      'recipe_id', bb.recipe_id,
      'recipe_name', r.name,
      'portions', bb.portions,
      'note', bb.note,
      'status', bb.status,
      'void_reason', bb.void_reason,
      'made_at', bb.created_at
    ) order by bb.created_at), '[]'::jsonb)
  into v_batches
  from public.buffet_batches bb
  join public.recipes r on r.id = bb.recipe_id
  where bb.session_id = p_session_id;

  select coalesce(sum(amount), 0) into v_revenue
  from public.dish_sales
  where source = 'buffet' and ref_id = p_session_id and voided_at is null;

  return jsonb_build_object(
    'ok', true,
    'session_id', p_session_id,
    'status', v_session.status,
    'guest_count', v_session.guest_count,
    'lines', v_lines,
    'batches', v_batches,
    'total_cooked_portions', v_cooked,
    'total_leftover_portions', v_leftover,
    'cost_cooked', v_cost_cooked,
    'cost_waste', v_cost_waste,
    'has_unknown_cost', v_unknown,
    'leftover_complete', v_leftover_known,
    'waste_pct', case when v_cost_cooked > 0 and v_leftover_known
      then round(v_cost_waste / v_cost_cooked * 100, 1) end,
    'cost_per_guest', case when v_session.guest_count > 0
      then round(v_cost_cooked / v_session.guest_count, 2) end,
    'revenue', v_revenue,
    'foodcost_pct', case when v_revenue > 0 and not v_unknown
      then round(v_cost_cooked / v_revenue * 100, 1) end
  );
end;
$$;

revoke all on function public.buffet_session_batches_get(uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.buffet_session_batches_get(uuid, uuid)
  to authenticated;
