-- ============================================================================
-- Q314 — 20261109605000_dish_comps  (docs/modules/M06c-comps.md)
--   Tang mon (comp) co duyet: ghi (restaurant.comp.request) + duyet (restaurant.comp.approve),
--   SoD SOD_COMP_APPROVE (nguoi duyet != nguoi ghi). Comp da duyet cong vao ly thuyet tieu hao
--   cua can ruou (BUSINESS-RULES 6.2). Khong tao doanh thu, khong tu tru kho.
--   * Bang dish_comps: RLS chi SELECT; ghi qua RPC; trigger audit.
--   * RPC: comp_request / comp_decide / comp_cancel / comp_list.
--   * spirit_weigh_submit tai tao: them comp da duyet vao ly thuyet (giu nguyen ten/tham so/quyen).
-- ============================================================================

insert into public.permissions (code, module, name_vi, description_vi, risk_level, sort_order)
values
  ('restaurant.comp.request', 'Nhà hàng', 'Ghi món tặng',
   'Ghi món tặng khách (comp) kèm lý do và hủy món tặng do mình ghi khi chưa duyệt.', 'normal', 391),
  ('restaurant.comp.approve', 'Nhà hàng', 'Duyệt món tặng',
   'Duyệt hoặc từ chối món tặng; không được tự duyệt món do mình ghi.', 'sensitive', 392)
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_code)
select r.id, g.code
from public.roles r
join (values
  ('bartender', 'restaurant.comp.request'), ('chef', 'restaurant.comp.request'),
  ('outlet_head', 'restaurant.comp.request'), ('sm_kitchen', 'restaurant.comp.request'),
  ('gm', 'restaurant.comp.approve'), ('owner', 'restaurant.comp.approve'),
  ('outlet_head', 'restaurant.comp.approve'), ('sm_manager', 'restaurant.comp.approve'),
  ('sm_owner', 'restaurant.comp.approve')
) as g(role_code, code) on g.role_code = r.code
where r.is_system
on conflict do nothing;

create table if not exists public.dish_comps (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  legal_entity_id uuid not null references public.legal_entities(id),
  property_id uuid not null references public.properties(id),
  business_date date not null,
  recipe_id uuid not null,
  qty numeric(18,4) not null check (qty > 0 and qty <= 10000),
  reason_code text not null check (reason_code in
    ('guest_complaint', 'vip', 'tasting', 'staff_meal', 'marketing', 'other')),
  note text check (note is null or char_length(note) <= 300),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'cancelled')),
  value_amount numeric(18,2) not null default 0 check (value_amount >= 0),
  requested_by uuid references auth.users(id) default auth.uid(),
  requested_at timestamptz not null default now(),
  decided_by uuid references auth.users(id),
  decided_at timestamptz,
  decision_note text check (decision_note is null or char_length(decision_note) <= 300),
  updated_at timestamptz not null default now(),
  foreign key (recipe_id, org_id) references public.recipes(id, org_id),
  check ((status in ('approved', 'rejected', 'cancelled')) = (decided_at is not null))
);
create index if not exists dish_comps_prop_date_idx on public.dish_comps (property_id, business_date desc);
create index if not exists dish_comps_status_idx on public.dish_comps (property_id, status);

alter table public.dish_comps enable row level security;
drop policy if exists dish_comps_select on public.dish_comps;
create policy dish_comps_select on public.dish_comps for select to authenticated
  using (
    property_id in (select public.my_property_ids())
    and (public.has_perm(property_id, 'restaurant.comp.request')
         or public.has_perm(property_id, 'restaurant.comp.approve'))
  );
revoke insert, update, delete on public.dish_comps from anon, authenticated;

drop trigger if exists trg_dish_comps_updated_at on public.dish_comps;
create trigger trg_dish_comps_updated_at before update on public.dish_comps
  for each row execute function public.set_updated_at();
drop trigger if exists trg_dish_comps_audit on public.dish_comps;
create trigger trg_dish_comps_audit after insert or update or delete on public.dish_comps
  for each row execute function public.audit_trigger();

create or replace function public.comp_request(
  p_property uuid,
  p_recipe uuid,
  p_qty numeric,
  p_reason_code text,
  p_note text default null,
  p_date date default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_date date := coalesce(p_date, (now() at time zone 'Asia/Ho_Chi_Minh')::date);
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  v_prop record;
  v_price numeric;
  v_id uuid;
begin
  perform public.require_perm(p_property, 'restaurant.comp.request');
  select pr.org_id, pr.legal_entity_id into v_prop from public.properties pr where pr.id = p_property;
  if v_prop.org_id is null
     or p_qty is null or p_qty <= 0 or p_qty > 10000
     or p_reason_code is null
     or p_reason_code not in ('guest_complaint', 'vip', 'tasting', 'staff_meal', 'marketing', 'other')
     or v_date > v_today or v_date < v_today - 2
     or (v_note is not null and char_length(v_note) > 300)
     or (p_reason_code = 'other' and (v_note is null or char_length(v_note) < 5)) then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;
  select coalesce(r.sale_price, 0) into v_price from public.recipes r
  where r.id = p_recipe and r.org_id = v_prop.org_id and r.is_active;
  if not found then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;

  insert into public.dish_comps
    (org_id, legal_entity_id, property_id, business_date, recipe_id, qty, reason_code, note, value_amount)
  values
    (v_prop.org_id, v_prop.legal_entity_id, p_property, v_date, p_recipe, p_qty, p_reason_code, v_note,
     round(p_qty * v_price, 2))
  returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id);
end;
$$;

create or replace function public.comp_decide(
  p_comp uuid,
  p_approve boolean,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_c record;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  select c.id, c.property_id, c.status, c.requested_by into v_c
  from public.dish_comps c where c.id = p_comp for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ERR_COMP_NOT_FOUND';
  end if;
  perform public.require_perm(v_c.property_id, 'restaurant.comp.approve');
  if v_c.status <> 'pending' then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_STATUS';
  end if;
  if p_approve is null or (v_note is not null and char_length(v_note) > 300)
     or (not p_approve and (v_note is null or char_length(v_note) < 5)) then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;
  if v_c.requested_by = auth.uid() then
    perform public._sod_check(v_c.property_id, 'SOD_COMP_APPROVE');
  end if;
  update public.dish_comps
  set status = case when p_approve then 'approved' else 'rejected' end,
      decided_by = auth.uid(), decided_at = now(), decision_note = v_note
  where id = p_comp;
  return jsonb_build_object('ok', true, 'status', case when p_approve then 'approved' else 'rejected' end);
end;
$$;

create or replace function public.comp_cancel(p_comp uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_c record;
begin
  select c.id, c.property_id, c.status, c.requested_by into v_c
  from public.dish_comps c where c.id = p_comp for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ERR_COMP_NOT_FOUND';
  end if;
  perform public.require_perm(v_c.property_id, 'restaurant.comp.request');
  if v_c.requested_by is distinct from auth.uid() or v_c.status <> 'pending' then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_STATUS';
  end if;
  update public.dish_comps
  set status = 'cancelled', decided_by = auth.uid(), decided_at = now()
  where id = p_comp;
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.comp_list(
  p_property uuid,
  p_from date,
  p_to date,
  p_status text default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_rows jsonb;
  v_totals jsonb;
begin
  if auth.uid() is null or not (
    public.has_perm(p_property, 'restaurant.comp.request')
    or public.has_perm(p_property, 'restaurant.comp.approve')) then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:restaurant.comp.request';
  end if;
  if p_status is not null and p_status not in ('pending', 'approved', 'rejected', 'cancelled') then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', c.id, 'business_date', c.business_date, 'recipe_name', r.name, 'qty', c.qty,
      'reason_code', c.reason_code, 'note', c.note, 'status', c.status, 'value_amount', c.value_amount,
      'requested_by_name', rp.full_name, 'decided_by_name', dp.full_name,
      'decision_note', c.decision_note, 'mine', c.requested_by is not distinct from auth.uid()
    ) order by c.business_date desc, c.requested_at desc), '[]'::jsonb)
  into v_rows
  from public.dish_comps c
  join public.recipes r on r.id = c.recipe_id and r.org_id = c.org_id
  left join public.profiles rp on rp.id = c.requested_by
  left join public.profiles dp on dp.id = c.decided_by
  where c.property_id = p_property
    and c.business_date between coalesce(p_from, date '2000-01-01') and coalesce(p_to, date '2999-12-31')
    and (p_status is null or c.status = p_status);

  select jsonb_build_object(
      'pending', count(*) filter (where c.status = 'pending'),
      'approved', count(*) filter (where c.status = 'approved'),
      'rejected', count(*) filter (where c.status = 'rejected'),
      'cancelled', count(*) filter (where c.status = 'cancelled'),
      'approved_value', coalesce(sum(c.value_amount) filter (where c.status = 'approved'), 0))
  into v_totals
  from public.dish_comps c
  where c.property_id = p_property
    and c.business_date between coalesce(p_from, date '2000-01-01') and coalesce(p_to, date '2999-12-31');

  return jsonb_build_object('ok', true, 'totals', v_totals, 'comps', v_rows);
end;
$$;

revoke all on function public.comp_request(uuid, uuid, numeric, text, text, date) from public, anon;
revoke all on function public.comp_decide(uuid, boolean, text) from public, anon;
revoke all on function public.comp_cancel(uuid) from public, anon;
revoke all on function public.comp_list(uuid, date, date, text) from public, anon;
grant execute on function public.comp_request(uuid, uuid, numeric, text, text, date) to authenticated;
grant execute on function public.comp_decide(uuid, boolean, text) to authenticated;
grant execute on function public.comp_cancel(uuid) to authenticated;
grant execute on function public.comp_list(uuid, date, date, text) to authenticated;

-- Can ruou: ly thuyet them comp da duyet (tai tao nguyen ban, chi them nhanh union comp).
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
        union all
        -- Q314: mon tang (comp) da duyet cung la tieu hao ly thuyet (BUSINESS-RULES 6.2).
        select dc.qty * rl.qty * (1 + rl.loss_pct / 100.0) as base_qty,
               case when rl.uom = v_line.recipe_uom then 1::numeric
                    when rl.uom = v_line.stock_uom then v_line.stock_to_recipe end as factor
        from public.dish_comps dc
        join lateral (
          select rv.id from public.recipe_versions rv
          where rv.recipe_id = dc.recipe_id and rv.valid_from <= dc.business_date
          order by rv.valid_from desc, rv.version_no desc limit 1
        ) ver on true
        join public.recipe_lines rl on rl.version_id = ver.id and rl.item_id = v_line.item_id
        where dc.property_id = v_s.property_id and dc.status = 'approved'
          and dc.business_date > v_prev.business_date and dc.business_date <= v_s.business_date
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
