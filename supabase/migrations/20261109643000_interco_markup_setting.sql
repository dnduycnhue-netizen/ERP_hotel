-- Q373: giao dien markup gia chuyen noi bo giua cac khach san (M13).
-- Them khoa cau hinh interco_markup_pct (0-100, mac dinh 0) o /admin/settings
-- (toan chuoi hoac theo khach san gui). interco_submit chot gia tri vao
-- interco_transfers.markup_pct luc gui duyet; interco_send van tinh don gia
-- chuyen = gia von * (1 + markup/100) tu cot da chot (khong doi so da gui).
-- Sinh tu ban dang chay: _admin_setting_default, admin_settings_list,
-- admin_setting_save (migration 571), interco_submit (638).

alter table public.settings drop constraint if exists settings_key_check;
alter table public.settings add constraint settings_key_check check (key = any (array[
  'price_spike_pct', 'receiving_tolerance_pct', 'market_advance_deadline_hours',
  'waste_approval_threshold_vnd', 'count_random_items', 'count_variance_threshold_pct',
  'count_recount_threshold_pct', 'count_without_cc_factor', 'invoice_price_tolerance_pct',
  'rule.R25.enabled', 'rule.R18.enabled', 'rule.R32.enabled',
  'rule.SELF_PR.enabled', 'rule.SELF_REQ.enabled', 'rule.SELF_WASTE.enabled',
  'interco_markup_pct'
]));

CREATE OR REPLACE FUNCTION public._admin_setting_default(p_key text)
 RETURNS jsonb
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$

  select case p_key
    when 'price_spike_pct' then '10'::jsonb
    when 'receiving_tolerance_pct' then '5'::jsonb
    when 'market_advance_deadline_hours' then '24'::jsonb
    when 'waste_approval_threshold_vnd' then '1000000'::jsonb
    when 'count_random_items' then '3'::jsonb
    when 'count_variance_threshold_pct' then '3'::jsonb
    when 'count_recount_threshold_pct' then '5'::jsonb
    when 'rule.R25.enabled' then '1'::jsonb
    when 'rule.R18.enabled' then '1'::jsonb
    when 'rule.R32.enabled' then '1'::jsonb
    when 'rule.SELF_PR.enabled' then '1'::jsonb
    when 'rule.SELF_REQ.enabled' then '1'::jsonb
    when 'rule.SELF_WASTE.enabled' then '1'::jsonb
    when 'count_without_cc_factor' then '0.7'::jsonb
    when 'invoice_price_tolerance_pct' then '1'::jsonb
    when 'interco_markup_pct' then '0'::jsonb
    else null
  end
$function$;

CREATE OR REPLACE FUNCTION public.admin_settings_list(p_org_id uuid, p_property_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'auth', 'pg_temp'
AS $function$

declare
  v_settings jsonb;
begin
  perform public._admin_config_require_perm(
    p_org_id, p_property_id, 'admin.settings.manage'
  );

  select jsonb_agg(
    jsonb_build_object(
      'key', k.key,
      'value', public._setting_get(p_org_id, p_property_id, k.key) #>> '{}',
      'source', case
        when ps.id is not null then 'property'
        when os.id is not null then 'organization'
        else 'default'
      end
    )
    order by k.sort_order
  )
  into v_settings
  from (values
    ('price_spike_pct', 10),
    ('receiving_tolerance_pct', 20),
    ('market_advance_deadline_hours', 30),
    ('waste_approval_threshold_vnd', 40),
    ('count_random_items', 50),
    ('count_variance_threshold_pct', 60),
    ('count_recount_threshold_pct', 65),
    ('count_without_cc_factor', 70),
    ('invoice_price_tolerance_pct', 80),
    ('rule.R25.enabled', 90),
    ('rule.R18.enabled', 100),
    ('rule.R32.enabled', 110),
    ('rule.SELF_PR.enabled', 120),
    ('rule.SELF_REQ.enabled', 130),
    ('rule.SELF_WASTE.enabled', 140),
    ('interco_markup_pct', 150)
  ) as k(key, sort_order)
  left join public.settings ps
    on ps.org_id = p_org_id and ps.property_id = p_property_id and ps.key = k.key
  left join public.settings os
    on os.org_id = p_org_id and os.property_id is null and os.key = k.key;

  return coalesce(v_settings, '[]'::jsonb);
end;
$function$;

CREATE OR REPLACE FUNCTION public.admin_setting_save(p_org_id uuid, p_property_id uuid, p_key text, p_value text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth', 'pg_temp'
AS $function$

declare
  v_value numeric;
  v_min numeric;
  v_max numeric;
  v_old numeric;
  v_prop uuid;
begin
  perform public._admin_config_require_perm(
    p_org_id, p_property_id, 'admin.settings.manage'
  );

  if public._admin_setting_default(p_key) is null then
    raise exception using errcode = 'P0001', message = 'ERR_CONFIG_INVALID';
  end if;

  v_value := p_value::numeric;
  case p_key
    when 'price_spike_pct' then v_min := 0; v_max := 1000;
    when 'receiving_tolerance_pct' then v_min := 0; v_max := 100;
    when 'market_advance_deadline_hours' then v_min := 1; v_max := 720;
    when 'waste_approval_threshold_vnd' then v_min := 0; v_max := 9999999999999999;
    when 'count_random_items' then v_min := 2; v_max := 3;
    when 'count_variance_threshold_pct' then v_min := 0; v_max := 100;
    when 'count_recount_threshold_pct' then v_min := 0; v_max := 100;
    when 'rule.R25.enabled' then v_min := 0; v_max := 1;
    when 'rule.R18.enabled' then v_min := 0; v_max := 1;
    when 'rule.R32.enabled' then v_min := 0; v_max := 1;
    when 'rule.SELF_PR.enabled' then v_min := 0; v_max := 1;
    when 'rule.SELF_REQ.enabled' then v_min := 0; v_max := 1;
    when 'rule.SELF_WASTE.enabled' then v_min := 0; v_max := 1;
    when 'count_without_cc_factor' then v_min := 0; v_max := 1;
    when 'invoice_price_tolerance_pct' then v_min := 0; v_max := 100;
    when 'interco_markup_pct' then v_min := 0; v_max := 100;
    else raise exception using errcode = 'P0001', message = 'ERR_CONFIG_INVALID';
  end case;

  if v_value < v_min or v_value > v_max
    or (p_key in ('market_advance_deadline_hours', 'count_random_items',
      'rule.R25.enabled', 'rule.R18.enabled', 'rule.R32.enabled',
      'rule.SELF_PR.enabled', 'rule.SELF_REQ.enabled', 'rule.SELF_WASTE.enabled')
      and v_value <> trunc(v_value))
    or (p_key = 'waste_approval_threshold_vnd' and v_value <> trunc(v_value))
    or (p_key not in (
      'market_advance_deadline_hours',
      'waste_approval_threshold_vnd',
      'count_random_items',
      'count_without_cc_factor'
    ) and v_value <> round(v_value, 2))
    or (p_key = 'count_without_cc_factor' and v_value <> round(v_value, 4)) then
    raise exception using errcode = 'P0001', message = 'ERR_CONFIG_INVALID';
  end if;

  -- C: gia tri truoc khi doi (cung pham vi; chua luu thi lay mac dinh) de
  -- biet co rule.* co that su doi khong.
  if p_key like 'rule.%' then
    select (s.value #>> '{}')::numeric into v_old
    from public.settings s
    where s.org_id = p_org_id
      and s.property_id is not distinct from p_property_id
      and s.key = p_key;
    if v_old is null then
      v_old := (public._admin_setting_default(p_key) #>> '{}')::numeric;
    end if;
  end if;

  insert into public.settings (org_id, property_id, key, value, updated_by)
  values (p_org_id, p_property_id, p_key, to_jsonb(v_value), auth.uid())
  on conflict (org_id, property_id, key) do update
    set value = excluded.value, updated_by = excluded.updated_by;

  if p_key like 'rule.%' and v_old is distinct from v_value then
    for v_prop in
      select p.id
      from public.properties p
      where p.org_id = p_org_id
        and (p_property_id is null or p.id = p_property_id)
    loop
      perform public._create_alert(
        v_prop,
        'RULE_TOGGLED',
        case when v_value = 0 then 'red' else 'warn' end,
        case when v_value = 0 then 'Tắt ràng buộc ' else 'Bật lại ràng buộc ' end
          || upper(substring(p_key from 'rule\.([A-Za-z0-9_]+)\.enabled')),
        jsonb_build_object(
          'key', p_key,
          'old_value', v_old,
          'new_value', v_value,
          'scope', case when p_property_id is null then 'org' else 'property' end,
          'changed_by', auth.uid()
        ),
        'setting',
        null
      );
    end loop;
  end if;

  return jsonb_build_object('ok', true, 'key', p_key, 'value', v_value::text);
end;
$function$;

create or replace function public.interco_submit(p_id uuid)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_tr public.interco_transfers%rowtype;
  v_value numeric;
  v_status text;
  v_markup numeric;
begin
  select * into v_tr from public.interco_transfers where id = p_id for update;
  if not found then raise exception 'ERR_INTERCO_NOT_FOUND'; end if;
  perform public.require_perm(v_tr.from_property_id, 'interco.send', v_tr.from_warehouse_id);
  if v_tr.status <> 'draft' then raise exception 'ERR_INVALID_STATUS'; end if;
  if not exists (select 1 from public.interco_transfer_lines where transfer_id = p_id) then raise exception 'ERR_INVALID_VALUE'; end if;
  select coalesce(sum(l.qty_stock * coalesce(ic.avg_cost, 0)), 0) into v_value
  from public.interco_transfer_lines l
  left join public.item_costs ic on ic.legal_entity_id = v_tr.from_legal_entity_id and ic.item_id = l.item_id
  where l.transfer_id = p_id;
  v_status := case when v_value >= public._interco_threshold() then 'pending_approval' else 'approved' end;
  -- Chốt phụ trội (markup) theo cấu hình tại lúc gửi duyệt: người duyệt thấy đúng giá chuyển sẽ áp dụng.
  v_markup := least(100, greatest(0, (public._setting_get(v_tr.org_id, v_tr.from_property_id, 'interco_markup_pct') #>> '{}')::numeric));
  update public.interco_transfers set status = v_status, reject_reason = null, markup_pct = v_markup,
    approved_by = case when v_status = 'approved' then auth.uid() end,
    approved_at = case when v_status = 'approved' then now() end
   where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id, 'status', v_status, 'est_value', round(v_value, 2), 'markup_pct', v_markup);
end;
$$;

create or replace function public.interco_get(p_id uuid)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_tr public.interco_transfers%rowtype;
  v_src boolean;
  v_dst boolean;
  v_done boolean;
  v_blind boolean;
  v_hide_recv boolean;
begin
  select * into v_tr from public.interco_transfers where id = p_id;
  if not found then raise exception 'ERR_INTERCO_NOT_FOUND'; end if;
  v_src := public.has_perm(v_tr.from_property_id, 'interco.send') or public.has_perm(v_tr.from_property_id, 'interco.approve')
    or public.has_perm(v_tr.from_property_id, 'interco.close') or public.has_perm(v_tr.from_property_id, 'interco.view');
  v_dst := public.has_perm(v_tr.to_property_id, 'interco.receive') or public.has_perm(v_tr.to_property_id, 'interco.view');
  if not v_src and not v_dst then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:interco.view';
  end if;
  v_done := v_tr.status in ('received', 'short_pending', 'closed_short');
  v_blind := not v_src and not v_done;
  v_hide_recv := not v_dst and not v_done;
  return jsonb_build_object('ok', true,
    'transfer', jsonb_build_object('id', v_tr.id, 'doc_no', v_tr.doc_no, 'status', v_tr.status, 'business_date', v_tr.business_date,
      'from_property_id', v_tr.from_property_id, 'to_property_id', v_tr.to_property_id,
      'from_property', (select name from public.properties where id = v_tr.from_property_id),
      'to_property', (select name from public.properties where id = v_tr.to_property_id),
      'from_warehouse', (select name from public.warehouses where id = v_tr.from_warehouse_id),
      'to_warehouse', (select name from public.warehouses where id = v_tr.to_warehouse_id),
      'markup_pct', case when v_blind then null else v_tr.markup_pct end,
      'note', v_tr.note, 'reject_reason', v_tr.reject_reason, 'cancel_reason', v_tr.cancel_reason, 'close_reason', v_tr.close_reason,
      'created_by', v_tr.created_by, 'created_by_name', (select full_name from public.profiles where id = v_tr.created_by)),
    'can_send', public.has_perm(v_tr.from_property_id, 'interco.send', v_tr.from_warehouse_id),
    'can_approve', public.has_perm(v_tr.from_property_id, 'interco.approve'),
    'can_close', public.has_perm(v_tr.from_property_id, 'interco.close'),
    'can_receive', public.has_perm(v_tr.to_property_id, 'interco.receive', v_tr.to_warehouse_id),
    'blind', v_blind,
    'lines', coalesce((select jsonb_agg(jsonb_build_object(
        'id', l.id, 'item_id', l.item_id, 'code', i.code, 'name', i.name, 'uom', i.stock_uom,
        'lot_no', lt.lot_no, 'expiry_date', lt.expiry_date,
        'qty_stock', case when v_blind then null else l.qty_stock end,
        'sent_qty', case when v_blind then null else l.sent_qty end,
        'unit_cost', case when v_blind or not v_src then null else l.unit_cost end,
        'unit_price', case when v_blind then null else l.unit_price end,
        'received_qty', case when v_hide_recv then null else l.received_qty end
      ) order by i.name)
      from public.interco_transfer_lines l
      join public.items i on i.id = l.item_id
      left join public.lots lt on lt.id = l.lot_id
      where l.transfer_id = p_id), '[]'::jsonb));
end;
$$;
