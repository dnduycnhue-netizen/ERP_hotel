-- ============================================================================
-- Q299 — 20261109597000_photo_waiver_return_confirm_and_waste
--   Quyet dinh Duy 29/11/2026 (bao cao Muse M-05 / Q274): them DUONG MIEN ANH cho
--   (1) xac nhan NCC da lay hang ve (supplier_return_confirm) va (2) gui duyet phieu huy
--   hang (waste_submit), giong luong nhan hang (Q274 receiving_photo_waivers): thiet bi khong
--   co camera thi tich xac nhan + ly do (>= 5 ky tu) la duoc. KHONG bo vet: moi lan ghi vao
--   doc_photo_waivers (RLS chi xem, audit_trigger), nguoi hau kiem xem duoc.
--   * supplier_return_confirm: them tham so p_photo_waived_reason (default null).
--   * waste_submit: them tham so p_photo_waived_reason (default null).
--   Hai ham sinh lai NGUYEN VAN tu ban dang chay, chi doi doan kiem tra bang chung; DROP ban
--   cu (khac danh sach tham so) roi tao lai de khong sinh ham chong tai (PostgREST goi theo
--   ten tham so). Quyen EXECUTE gan lai y nhu cu.
-- ============================================================================
create table if not exists public.doc_photo_waivers (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id),
  property_id uuid not null references public.properties(id),
  doc_type text not null check (doc_type in ('supplier_return', 'waste')),
  doc_id uuid not null,
  reason text not null check (char_length(btrim(reason)) >= 5),
  created_by uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists doc_photo_waivers_doc_idx on public.doc_photo_waivers (doc_type, doc_id);
alter table public.doc_photo_waivers enable row level security;
drop policy if exists doc_photo_waivers_select on public.doc_photo_waivers;
create policy doc_photo_waivers_select on public.doc_photo_waivers for select to authenticated
  using (
    property_id in (select public.my_property_ids())
    and (
      public.has_perm(property_id, 'supplier_return.post')
      or public.has_perm(property_id, 'receiving.view')
      or public.has_perm(property_id, 'waste.propose')
      or public.has_perm(property_id, 'waste.approve')
      or public.has_perm(property_id, 'waste.approve.large')
    )
  );
revoke insert, update, delete on public.doc_photo_waivers from anon, authenticated;
drop trigger if exists trg_doc_photo_waivers_audit on public.doc_photo_waivers;
create trigger trg_doc_photo_waivers_audit after insert or update or delete on public.doc_photo_waivers
  for each row execute function public.audit_trigger();

drop function if exists public.supplier_return_confirm(uuid, text, uuid[]);
drop function if exists public.waste_submit(uuid, uuid);

CREATE OR REPLACE FUNCTION public.supplier_return_confirm(p_return_id uuid, p_supplier_signature_path text DEFAULT NULL::text, p_photo_ids uuid[] DEFAULT NULL::uuid[], p_photo_waived_reason text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_sr record;
  v_waived text := nullif(btrim(coalesce(p_photo_waived_reason, '')), '');
  v_no_evidence boolean;
begin
  select sr.* into v_sr
  from public.supplier_returns sr
  where sr.id = p_return_id;

  if v_sr.id is null then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;

  perform public.require_perm(v_sr.property_id, 'supplier_return.post');

  if v_sr.status <> 'recorded' then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_STATUS';
  end if;

  -- Bat buoc bang chung lay hang MOI o buoc xac nhan (chu ky hoac anh). Q299 (Duy chot 29/11):
  -- thiet bi khong co camera thi duoc xac nhan kem ly do (>= 5 ky tu) nhu luong nhan hang (Q274);
  -- KHONG bo vet: moi lan ghi vao doc_photo_waivers (co nhat ky audit), nguoi hau kiem xem duoc.
  v_no_evidence := (p_supplier_signature_path is null
      or btrim(p_supplier_signature_path) = '')
    and (p_photo_ids is null or cardinality(p_photo_ids) = 0);
  if v_no_evidence and (v_waived is null or char_length(v_waived) < 5) then
    raise exception using errcode = 'P0001', message = 'ERR_PHOTO_REQUIRED';
  end if;
  if v_no_evidence then
    insert into public.doc_photo_waivers (org_id, property_id, doc_type, doc_id, reason)
    values (v_sr.org_id, v_sr.property_id, 'supplier_return', p_return_id, v_waived);
  end if;

  perform set_config('app.receiving_guard_bypass', 'on', true);

  update public.supplier_returns
  set status = 'posted',
      supplier_signature_path = coalesce(
        nullif(btrim(p_supplier_signature_path), ''),
        supplier_signature_path),
      photo_ids = photo_ids || coalesce(p_photo_ids, '{}'),
      confirmed_by = auth.uid(),
      confirmed_at = now(),
      updated_at = now()
  where id = p_return_id;

  return jsonb_build_object(
    'ok', true, 'id', p_return_id, 'doc_no', v_sr.doc_no,
    'status', 'posted'
  );
end;
$function$;

CREATE OR REPLACE FUNCTION public.waste_submit(p_property_id uuid, p_waste_id uuid, p_photo_waived_reason text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth', 'pg_temp'
AS $function$
declare
  v_wr public.waste_reports%rowtype;
  v_total numeric(18,2) := 0;
  v_threshold numeric(18,2);
  v_steps integer;
  v_waived text := nullif(btrim(coalesce(p_photo_waived_reason, '')), '');
begin
  perform public.require_perm(p_property_id, 'waste.propose');

  select * into v_wr
  from public.waste_reports wr where wr.id = p_waste_id;
  if not found or v_wr.property_id <> p_property_id then
    raise exception 'ERR_INVALID_STATUS';
  end if;
  if v_wr.status <> 'draft' then
    raise exception 'ERR_INVALID_STATUS';
  end if;
  if not exists (
    select 1 from public.waste_report_lines wrl
    where wrl.waste_report_id = p_waste_id
  ) then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  -- Q299 (Duy chot 29/11): khong co anh thi duoc gui duyet kem ly do khong chup duoc (>= 5 ky tu)
  -- nhu luong nhan hang (Q274); ghi vao doc_photo_waivers, khong bo vet.
  if coalesce(array_length(v_wr.photo_ids, 1), 0) = 0 then
    if v_waived is null or char_length(v_waived) < 5 then
      raise exception 'ERR_PHOTO_REQUIRED';
    end if;
    insert into public.doc_photo_waivers (org_id, property_id, doc_type, doc_id, reason)
    values (v_wr.org_id, p_property_id, 'waste', p_waste_id, v_waived);
  end if;
  if exists (
    select 1
    from public.waste_report_lines wrl
    join public.items i on i.id = wrl.item_id
    where wrl.waste_report_id = p_waste_id
      and i.track_lot and wrl.lot_id is null
  ) then
    raise exception 'ERR_INVALID_VALUE';
  end if;

  select coalesce(sum(
    wrl.qty_stock * public._inventory_avg_cost(v_wr.legal_entity_id, wrl.item_id)
  ), 0)
  into v_total
  from public.waste_report_lines wrl
  where wrl.waste_report_id = p_waste_id;

  v_threshold := (
    public._setting_get(v_wr.org_id, p_property_id, 'waste_approval_threshold_vnd')
  )::numeric;

  perform set_config('app.pr_po_guard_bypass', 'on', true);
  perform set_config('app.inventory_guard_bypass', 'on', true);
  update public.waste_reports
  set status = 'submitted', total_value = v_total
  where id = p_waste_id;

  v_steps := public._generate_approval_steps(
    'waste', p_waste_id, p_property_id, v_wr.org_id, v_total
  );

  if v_total > v_threshold then
    insert into public.approvals (
      org_id, property_id, doc_type, doc_id, step,
      approver_role_id, approver_user_id, required_perm, decision
    )
    select
      v_wr.org_id,
      p_property_id,
      'waste',
      p_waste_id,
      coalesce((select max(step) from public.approvals where doc_type = 'waste' and doc_id = p_waste_id), 0) + 1,
      r.id,
      null,
      'waste.approve.large',
      'pending'
    from public.roles r
    where r.org_id = v_wr.org_id and r.code = 'gm';
    v_steps := v_steps + 1;

    perform public._create_alert(
      p_property_id,
      'WASTE_LARGE',
      'warn',
      'Phiếu hủy vượt ngưỡng duyệt',
      jsonb_build_object('doc_no', v_wr.doc_no, 'total_value', v_total, 'threshold', v_threshold),
      'waste',
      p_waste_id
    );
  end if;

  return jsonb_build_object(
    'ok', true, 'id', p_waste_id, 'doc_no', v_wr.doc_no,
    'status', 'submitted', 'steps', v_steps,
    'total_value', v_total
  );
end;
$function$;

revoke all on function public.supplier_return_confirm(uuid, text, uuid[], text) from public, anon;
grant execute on function public.supplier_return_confirm(uuid, text, uuid[], text) to authenticated;
revoke all on function public.waste_submit(uuid, uuid, text) from public, anon;
grant execute on function public.waste_submit(uuid, uuid, text) to authenticated;
