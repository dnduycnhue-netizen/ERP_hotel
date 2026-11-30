-- ============================================================================
-- Q310 — 20261109604000_bar_spirit_weighing  (M-08, docs/modules/M06b-bar-spirit-weighing.md)
--   Can ruou quay bar cuoi ngay: bartender can tung chai da mo + dem chai nguyen; he thong tinh ml con
--   (gram - vo) / ty trong, so voi ml ly thuyet da ban theo cong thuc, bao lech (nguong 1,5% / 30 ml),
--   dem lai dung 1 lan khong lo so, canh bao SPIRIT_VARIANCE. KHONG tu dieu chinh ton kho.
--   * Quyen: spirit.weigh.perform / spirit.weigh.review / alert.receive.spirit_variance.
--   * Bang: spirit_weigh_sessions, spirit_weigh_lines (RLS chi SELECT cho review; ghi qua RPC).
--   * RPC: spirit_weigh_open/today/save_line/submit/review_list/review_get/void.
-- ============================================================================

insert into public.permissions (code, module, name_vi, description_vi, risk_level, sort_order)
values
  ('spirit.weigh.perform', 'Nhà hàng', 'Cân rượu quầy bar',
   'Mở phiên cân rượu cuối ngày, nhập cân từng chai và nộp (mù: không thấy số sổ/chênh lệch).', 'normal', 381),
  ('spirit.weigh.review', 'Nhà hàng', 'Xem kết quả cân rượu',
   'Xem chênh lệch cân rượu so với bán theo công thức và hủy phiên cân.', 'sensitive', 382),
  ('alert.receive.spirit_variance', 'Cảnh báo', 'Nhận cảnh báo lệch rượu',
   'Nhận cảnh báo khi cân rượu lệch ngoài ngưỡng.', 'normal', 1590)
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_code)
select r.id, g.code
from public.roles r
join (values
  ('bartender', 'spirit.weigh.perform'),
  ('outlet_head', 'spirit.weigh.perform'),
  ('sm_kitchen', 'spirit.weigh.perform'),
  ('gm', 'spirit.weigh.review'), ('owner', 'spirit.weigh.review'),
  ('cost_controller', 'spirit.weigh.review'), ('internal_audit', 'spirit.weigh.review'),
  ('outlet_head', 'spirit.weigh.review'),
  ('sm_manager', 'spirit.weigh.review'), ('sm_owner', 'spirit.weigh.review'),
  ('gm', 'alert.receive.spirit_variance'), ('owner', 'alert.receive.spirit_variance'),
  ('cost_controller', 'alert.receive.spirit_variance'), ('internal_audit', 'alert.receive.spirit_variance'),
  ('sm_manager', 'alert.receive.spirit_variance'), ('sm_owner', 'alert.receive.spirit_variance')
) as g(role_code, code) on g.role_code = r.code
where r.is_system
on conflict do nothing;

create table if not exists public.spirit_weigh_sessions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  legal_entity_id uuid not null references public.legal_entities(id),
  property_id uuid not null references public.properties(id),
  warehouse_id uuid not null,
  business_date date not null,
  status text not null default 'open' check (status in ('open', 'recount', 'submitted', 'voided')),
  is_baseline boolean not null default false,
  prev_session_id uuid references public.spirit_weigh_sessions(id),
  recount_used boolean not null default false,
  created_by uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now(),
  submitted_by uuid references auth.users(id),
  submitted_at timestamptz,
  voided_by uuid references auth.users(id),
  voided_at timestamptz,
  void_reason text,
  updated_at timestamptz not null default now(),
  foreign key (warehouse_id, property_id) references public.warehouses(id, property_id),
  check ((status = 'voided') = (voided_at is not null))
);
create unique index if not exists spirit_weigh_sessions_live_uniq
  on public.spirit_weigh_sessions (warehouse_id, business_date) where status <> 'voided';
create index if not exists spirit_weigh_sessions_prop_idx
  on public.spirit_weigh_sessions (property_id, business_date desc);

create table if not exists public.spirit_weigh_lines (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  session_id uuid not null references public.spirit_weigh_sessions(id) on delete cascade,
  item_id uuid not null,
  sealed_count integer not null default 0 check (sealed_count >= 0 and sealed_count <= 500),
  open_weights_g numeric(10,1)[] not null default '{}',
  counted_ml numeric(18,4) not null default 0,
  first_counted_ml numeric(18,4),
  needs_recount boolean not null default false,
  opening_ml numeric(18,4),
  in_ml numeric(18,4),
  actual_ml numeric(18,4),
  theoretical_ml numeric(18,4),
  variance_ml numeric(18,4),
  variance_pct numeric(10,2),
  over_threshold boolean not null default false,
  unconverted_lines integer not null default 0,
  created_by uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (session_id, item_id),
  foreign key (item_id, org_id) references public.items(id, org_id)
);

alter table public.spirit_weigh_sessions enable row level security;
alter table public.spirit_weigh_lines enable row level security;

drop policy if exists spirit_weigh_sessions_select on public.spirit_weigh_sessions;
create policy spirit_weigh_sessions_select on public.spirit_weigh_sessions for select to authenticated
  using (property_id in (select public.my_property_ids()) and public.has_perm(property_id, 'spirit.weigh.review'));
drop policy if exists spirit_weigh_lines_select on public.spirit_weigh_lines;
create policy spirit_weigh_lines_select on public.spirit_weigh_lines for select to authenticated
  using (exists (
    select 1 from public.spirit_weigh_sessions s
    where s.id = session_id
      and s.property_id in (select public.my_property_ids())
      and public.has_perm(s.property_id, 'spirit.weigh.review')));
revoke insert, update, delete on public.spirit_weigh_sessions from anon, authenticated;
revoke insert, update, delete on public.spirit_weigh_lines from anon, authenticated;

drop trigger if exists trg_spirit_weigh_sessions_updated_at on public.spirit_weigh_sessions;
create trigger trg_spirit_weigh_sessions_updated_at before update on public.spirit_weigh_sessions
  for each row execute function public.set_updated_at();
drop trigger if exists trg_spirit_weigh_lines_updated_at on public.spirit_weigh_lines;
create trigger trg_spirit_weigh_lines_updated_at before update on public.spirit_weigh_lines
  for each row execute function public.set_updated_at();
drop trigger if exists trg_spirit_weigh_sessions_audit on public.spirit_weigh_sessions;
create trigger trg_spirit_weigh_sessions_audit after insert or update or delete on public.spirit_weigh_sessions
  for each row execute function public.audit_trigger();
drop trigger if exists trg_spirit_weigh_lines_audit on public.spirit_weigh_lines;
create trigger trg_spirit_weigh_lines_audit after insert or update or delete on public.spirit_weigh_lines
  for each row execute function public.audit_trigger();

-- ml con cua mot mat hang: chai nguyen x ml/chai + tong (gram - vo) / ty trong (khong am).
create or replace function public._spirit_ml(
  p_sealed integer, p_weights numeric[], p_bottle_ml numeric, p_tare numeric, p_density numeric
)
returns numeric
language sql
immutable
as $$
  select round(
    coalesce(p_sealed, 0) * p_bottle_ml
    + coalesce((select sum(greatest(w - p_tare, 0) / p_density) from unnest(p_weights) as w), 0), 4)
$$;

-- Mat hang can duoc cua mot to chuc.
create or replace function public._spirit_items(p_org uuid)
returns table (id uuid, code text, name text, bottle_ml numeric, tare_g numeric, density_g_ml numeric,
               stock_uom text, recipe_uom text)
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select i.id, i.code, i.name, i.stock_to_recipe, i.tare_g, i.density_g_ml, i.stock_uom, i.recipe_uom
  from public.items i
  where i.org_id = p_org and i.status = 'active'
    and i.tare_g is not null and i.density_g_ml is not null and i.density_g_ml > 0
    and i.recipe_uom = 'ml' and i.stock_to_recipe is not null and i.stock_to_recipe > 0
$$;

create or replace function public.spirit_weigh_open(p_property uuid, p_warehouse uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_prop record;
  v_wh record;
  v_ex record;
  v_prev uuid;
  v_id uuid;
begin
  perform public.require_perm(p_property, 'spirit.weigh.perform');
  select pr.org_id, pr.legal_entity_id into v_prop from public.properties pr where pr.id = p_property;
  select w.id into v_wh from public.warehouses w
  where w.id = p_warehouse and w.property_id = p_property and w.kind = 'outlet';
  if v_prop.org_id is null or v_wh.id is null then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;

  select s.id, s.status into v_ex from public.spirit_weigh_sessions s
  where s.warehouse_id = p_warehouse and s.business_date = v_today and s.status <> 'voided';
  if found then
    if v_ex.status = 'submitted' then
      raise exception using errcode = 'P0001', message = 'ERR_INVALID_STATUS';
    end if;
    return jsonb_build_object('ok', true, 'id', v_ex.id);
  end if;

  select s.id into v_prev from public.spirit_weigh_sessions s
  where s.warehouse_id = p_warehouse and s.status = 'submitted' and s.business_date < v_today
  order by s.business_date desc, s.submitted_at desc limit 1;

  insert into public.spirit_weigh_sessions
    (org_id, legal_entity_id, property_id, warehouse_id, business_date, is_baseline, prev_session_id)
  values (v_prop.org_id, v_prop.legal_entity_id, p_property, p_warehouse, v_today, v_prev is null, v_prev)
  returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id);
end;
$$;

create or replace function public.spirit_weigh_today(p_property uuid, p_warehouse uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_org uuid;
  v_s record;
  v_items jsonb;
begin
  perform public.require_perm(p_property, 'spirit.weigh.perform');
  select pr.org_id into v_org from public.properties pr where pr.id = p_property;
  if v_org is null or not exists (
    select 1 from public.warehouses w where w.id = p_warehouse and w.property_id = p_property and w.kind = 'outlet') then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;
  select s.id, s.status into v_s from public.spirit_weigh_sessions s
  where s.warehouse_id = p_warehouse and s.business_date = v_today and s.status <> 'voided';

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', it.id, 'code', it.code, 'name', it.name,
      'bottle_ml', it.bottle_ml, 'tare_g', it.tare_g, 'density_g_ml', it.density_g_ml,
      'sealed_count', coalesce(l.sealed_count, 0),
      'open_weights_g', to_jsonb(coalesce(l.open_weights_g, '{}'::numeric[])),
      'has_line', l.id is not null,
      'needs_recount', coalesce(l.needs_recount, false)
    ) order by it.name), '[]'::jsonb)
  into v_items
  from public._spirit_items(v_org) it
  left join public.spirit_weigh_lines l on l.session_id = v_s.id and l.item_id = it.id;

  return jsonb_build_object(
    'ok', true,
    'session', case when v_s.id is null then null
                    else jsonb_build_object('id', v_s.id, 'status', v_s.status) end,
    'items', v_items);
end;
$$;

create or replace function public.spirit_weigh_save_line(
  p_session uuid, p_item uuid, p_sealed integer, p_open_weights numeric[]
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_s record;
  v_it record;
  v_old record;
  v_w numeric;
  v_ml numeric;
  v_weights numeric[] := coalesce(p_open_weights, '{}'::numeric[]);
begin
  select s.id, s.property_id, s.org_id, s.status into v_s
  from public.spirit_weigh_sessions s where s.id = p_session for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ERR_SPIRIT_NOT_FOUND';
  end if;
  perform public.require_perm(v_s.property_id, 'spirit.weigh.perform');
  if v_s.status not in ('open', 'recount') then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_STATUS';
  end if;

  select * into v_it from public._spirit_items(v_s.org_id) it where it.id = p_item;
  if not found then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;
  if p_sealed is null or p_sealed < 0 or p_sealed > 500 or coalesce(array_length(v_weights, 1), 0) > 100 then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;
  foreach v_w in array v_weights loop
    if v_w is null or v_w < v_it.tare_g
       or v_w > v_it.tare_g + v_it.bottle_ml * v_it.density_g_ml * 1.05 then
      raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
    end if;
  end loop;

  v_ml := public._spirit_ml(p_sealed, v_weights, v_it.bottle_ml, v_it.tare_g, v_it.density_g_ml);

  select l.id, l.counted_ml, l.needs_recount, l.first_counted_ml into v_old
  from public.spirit_weigh_lines l where l.session_id = p_session and l.item_id = p_item;

  if v_s.status = 'recount' and (not found or not v_old.needs_recount) then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_STATUS';
  end if;

  if found then
    update public.spirit_weigh_lines
    set sealed_count = p_sealed,
        open_weights_g = v_weights,
        counted_ml = v_ml,
        first_counted_ml = case when v_old.needs_recount then coalesce(v_old.first_counted_ml, v_old.counted_ml)
                                else v_old.first_counted_ml end,
        needs_recount = false
    where id = v_old.id;
  else
    insert into public.spirit_weigh_lines (org_id, session_id, item_id, sealed_count, open_weights_g, counted_ml)
    values (v_s.org_id, p_session, p_item, p_sealed, v_weights, v_ml);
  end if;
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.spirit_weigh_submit(p_session uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_s record;
  v_prev record;
  v_line record;
  v_open numeric;
  v_in numeric;
  v_theo numeric;
  v_unconv integer;
  v_actual numeric;
  v_var numeric;
  v_pct numeric;
  v_over boolean;
  v_n_items integer;
  v_n_lines integer;
  v_over_ids uuid[] := '{}';
  v_status text;
begin
  select s.* into v_s from public.spirit_weigh_sessions s where s.id = p_session for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ERR_SPIRIT_NOT_FOUND';
  end if;
  perform public.require_perm(v_s.property_id, 'spirit.weigh.perform');
  if v_s.status not in ('open', 'recount') then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_STATUS';
  end if;

  select count(*) into v_n_items from public._spirit_items(v_s.org_id);
  select count(*) into v_n_lines from public.spirit_weigh_lines l where l.session_id = p_session;
  if v_n_items = 0 or v_n_lines < v_n_items then
    raise exception using errcode = 'P0001', message = 'ERR_SPIRIT_INCOMPLETE';
  end if;

  if v_s.prev_session_id is not null then
    select ps.business_date, ps.submitted_at into v_prev
    from public.spirit_weigh_sessions ps where ps.id = v_s.prev_session_id;
  end if;

  if not v_s.is_baseline then
    for v_line in
      select l.id, l.item_id, l.counted_ml, it.stock_to_recipe, it.stock_uom, it.recipe_uom
      from public.spirit_weigh_lines l
      join public.items it on it.id = l.item_id and it.org_id = l.org_id
      where l.session_id = p_session
    loop
      select pl.counted_ml into v_open from public.spirit_weigh_lines pl
      where pl.session_id = v_s.prev_session_id and pl.item_id = v_line.item_id;

      if v_open is null then
        -- Mat hang moi them vao danh sach can: coi la moc goc rieng, chua tinh lech.
        update public.spirit_weigh_lines
        set opening_ml = null, in_ml = null, actual_ml = null, theoretical_ml = null,
            variance_ml = null, variance_pct = null, over_threshold = false, needs_recount = false,
            unconverted_lines = 0
        where id = v_line.id;
        continue;
      end if;

      select coalesce(sum(m.qty), 0) * v_line.stock_to_recipe into v_in
      from public.stock_moves m
      where m.warehouse_id = v_s.warehouse_id and m.item_id = v_line.item_id
        and m.posted_at > v_prev.submitted_at and m.move_type <> 'adjust_count';

      with sold as (
        select ds.qty * rl.qty * (1 + rl.loss_pct / 100.0) as base_qty,
               case when rl.uom = v_line.recipe_uom then 1::numeric
                    when rl.uom = v_line.stock_uom then v_line.stock_to_recipe end as factor
        from public.dish_sales ds
        join lateral (
          select rv.id from public.recipe_versions rv
          where rv.recipe_id = ds.recipe_id and rv.valid_from <= ds.business_date
          order by rv.valid_from desc, rv.version_no desc limit 1
        ) ver on true
        join public.recipe_lines rl on rl.version_id = ver.id and rl.item_id = v_line.item_id
        where ds.property_id = v_s.property_id and ds.voided_at is null and ds.recipe_id is not null
          and ds.business_date > v_prev.business_date and ds.business_date <= v_s.business_date
      )
      select coalesce(sum(base_qty * factor), 0), count(*) filter (where factor is null)
      into v_theo, v_unconv from sold;

      v_actual := v_open + v_in - v_line.counted_ml;
      v_var := v_actual - v_theo;
      v_pct := case when v_theo > 0 then round(v_var / v_theo * 100, 2) end;
      v_over := case when v_theo > 0 then abs(v_pct) > 1.5 else abs(v_var) > 30 end;

      update public.spirit_weigh_lines
      set opening_ml = v_open, in_ml = v_in, actual_ml = v_actual, theoretical_ml = v_theo,
          variance_ml = v_var, variance_pct = v_pct, over_threshold = v_over,
          unconverted_lines = v_unconv, needs_recount = false
      where id = v_line.id;

      if v_over then v_over_ids := v_over_ids || v_line.item_id; end if;
    end loop;
  end if;

  if coalesce(array_length(v_over_ids, 1), 0) > 0 and not v_s.recount_used then
    update public.spirit_weigh_lines set needs_recount = true
    where session_id = p_session and item_id = any(v_over_ids);
    update public.spirit_weigh_sessions set status = 'recount', recount_used = true where id = p_session;
    return jsonb_build_object('ok', true, 'status', 'recount', 'recount_items', to_jsonb(v_over_ids));
  end if;

  update public.spirit_weigh_sessions
  set status = 'submitted', submitted_by = auth.uid(), submitted_at = now()
  where id = p_session;

  if coalesce(array_length(v_over_ids, 1), 0) > 0 then
    perform public._create_alert(
      v_s.property_id, 'SPIRIT_VARIANCE', 'warn', 'Rượu quầy bar lệch ngoài ngưỡng',
      jsonb_build_object('business_date', v_s.business_date, 'items_over', coalesce(array_length(v_over_ids, 1), 0)),
      'spirit_weigh', p_session);
  end if;
  return jsonb_build_object('ok', true, 'status', 'submitted', 'recount_items', '[]'::jsonb);
end;
$$;

create or replace function public.spirit_weigh_review_list(p_property uuid, p_from date, p_to date)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_rows jsonb;
begin
  perform public.require_perm(p_property, 'spirit.weigh.review');
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', s.id, 'business_date', s.business_date, 'status', s.status, 'is_baseline', s.is_baseline,
      'warehouse_name', w.name, 'recount_used', s.recount_used,
      'lines', (select count(*) from public.spirit_weigh_lines l where l.session_id = s.id),
      'over_count', (select count(*) from public.spirit_weigh_lines l where l.session_id = s.id and l.over_threshold),
      'submitted_by_name', pf.full_name, 'submitted_at', s.submitted_at
    ) order by s.business_date desc, s.created_at desc), '[]'::jsonb)
  into v_rows
  from public.spirit_weigh_sessions s
  join public.warehouses w on w.id = s.warehouse_id
  left join public.profiles pf on pf.id = s.submitted_by
  where s.property_id = p_property
    and s.business_date between coalesce(p_from, date '2000-01-01') and coalesce(p_to, date '2999-12-31');
  return jsonb_build_object('ok', true, 'sessions', v_rows);
end;
$$;

create or replace function public.spirit_weigh_review_get(p_session uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_s record;
  v_lines jsonb;
begin
  select s.*, w.name as warehouse_name into v_s
  from public.spirit_weigh_sessions s join public.warehouses w on w.id = s.warehouse_id
  where s.id = p_session;
  if not found then
    raise exception using errcode = 'P0001', message = 'ERR_SPIRIT_NOT_FOUND';
  end if;
  perform public.require_perm(v_s.property_id, 'spirit.weigh.review');

  select coalesce(jsonb_agg(jsonb_build_object(
      'item_id', l.item_id, 'item_code', it.code, 'item_name', it.name,
      'sealed_count', l.sealed_count, 'open_weights_g', to_jsonb(l.open_weights_g),
      'counted_ml', l.counted_ml, 'first_counted_ml', l.first_counted_ml,
      'opening_ml', l.opening_ml, 'in_ml', l.in_ml, 'actual_ml', l.actual_ml,
      'theoretical_ml', l.theoretical_ml, 'variance_ml', l.variance_ml, 'variance_pct', l.variance_pct,
      'over_threshold', l.over_threshold, 'unconverted_lines', l.unconverted_lines
    ) order by it.name), '[]'::jsonb)
  into v_lines
  from public.spirit_weigh_lines l join public.items it on it.id = l.item_id and it.org_id = l.org_id
  where l.session_id = p_session;

  return jsonb_build_object('ok', true,
    'session', jsonb_build_object('id', v_s.id, 'business_date', v_s.business_date, 'status', v_s.status,
      'is_baseline', v_s.is_baseline, 'recount_used', v_s.recount_used, 'warehouse_name', v_s.warehouse_name,
      'void_reason', v_s.void_reason),
    'lines', v_lines);
end;
$$;

create or replace function public.spirit_weigh_void(p_session uuid, p_reason text)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_s record;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  select s.id, s.property_id, s.status into v_s from public.spirit_weigh_sessions s where s.id = p_session for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ERR_SPIRIT_NOT_FOUND';
  end if;
  perform public.require_perm(v_s.property_id, 'spirit.weigh.review');
  if v_s.status = 'voided' then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_STATUS';
  end if;
  if v_reason is null or char_length(v_reason) < 5 or char_length(v_reason) > 300 then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;
  update public.spirit_weigh_sessions
  set status = 'voided', voided_by = auth.uid(), voided_at = now(), void_reason = v_reason
  where id = p_session;
  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public._spirit_ml(integer, numeric[], numeric, numeric, numeric) from public, anon, authenticated;
revoke all on function public._spirit_items(uuid) from public, anon, authenticated;
revoke all on function public.spirit_weigh_open(uuid, uuid) from public, anon;
revoke all on function public.spirit_weigh_today(uuid, uuid) from public, anon;
revoke all on function public.spirit_weigh_save_line(uuid, uuid, integer, numeric[]) from public, anon;
revoke all on function public.spirit_weigh_submit(uuid) from public, anon;
revoke all on function public.spirit_weigh_review_list(uuid, date, date) from public, anon;
revoke all on function public.spirit_weigh_review_get(uuid) from public, anon;
revoke all on function public.spirit_weigh_void(uuid, text) from public, anon;
grant execute on function public.spirit_weigh_open(uuid, uuid) to authenticated;
grant execute on function public.spirit_weigh_today(uuid, uuid) to authenticated;
grant execute on function public.spirit_weigh_save_line(uuid, uuid, integer, numeric[]) to authenticated;
grant execute on function public.spirit_weigh_submit(uuid) to authenticated;
grant execute on function public.spirit_weigh_review_list(uuid, date, date) to authenticated;
grant execute on function public.spirit_weigh_review_get(uuid) to authenticated;
grant execute on function public.spirit_weigh_void(uuid, text) to authenticated;
