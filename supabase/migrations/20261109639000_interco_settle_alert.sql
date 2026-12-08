-- ============================================================================
-- Q360 — Điều chuyển liên pháp nhân, phần 2: thanh toán công nợ nội bộ + cảnh báo hàng đi đường quá hạn
--   * Thanh toán: bên TRẢ (pháp nhân phải trả) ghi nhận đã chuyển khoản; bên THU (pháp nhân phải thu) xác nhận.
--     Người xác nhận ≠ người ghi nhận (SOD_INTERCO_SETTLE). Chỉ khi xác nhận mới ghi sổ nợ: dòng 'paid' của bên trả và
--     'collected' của bên thu (sổ chỉ INSERT). Không vượt số còn phải trả. Hệ thống KHÔNG chuyển tiền.
--   * Cảnh báo INTERCO_STALE (vàng): phiếu `in_transit` quá 3 ngày, 1 cảnh báo / phiếu, gắn vào quét định kỳ ops_alerts_scan_all.
--     Kèm quyền nhận alert.receive.interco_stale (bài học Q343: mã cảnh báo mới PHẢI có quyền nhận cùng migration).
--   * Quyền mới interco.settle (chief_accountant).
-- ============================================================================

insert into public.permissions (code, module, name_vi, description_vi, risk_level, sort_order)
values
  ('interco.settle', 'Kho', 'Ghi nhận và xác nhận thanh toán công nợ nội bộ',
   'Ghi nhận đã trả hoặc xác nhận đã thu công nợ chuyển hàng giữa các pháp nhân (hệ thống không chuyển tiền).', 'sensitive', 505),
  ('alert.receive.interco_stale', 'Cảnh báo', 'Nhận cảnh báo hàng chuyển liên khách sạn đi quá lâu',
   'Nhận cảnh báo khi phiếu chuyển hàng liên khách sạn đang đi đường quá 3 ngày chưa được nhận.', 'normal', 1543)
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_code)
select r.id, g.code
from public.roles r
join (values
  ('chief_accountant', 'interco.settle'), ('cost_controller', 'interco.settle'),
  ('gm', 'alert.receive.interco_stale'), ('sm_manager', 'alert.receive.interco_stale'),
  ('owner', 'alert.receive.interco_stale'), ('storekeeper', 'alert.receive.interco_stale'),
  ('receiver', 'alert.receive.interco_stale')
) as g(role_code, code) on g.role_code = r.code
where r.is_system
on conflict do nothing;

create table if not exists public.interco_settlements (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  payer_entity_id uuid not null references public.legal_entities(id),
  payee_entity_id uuid not null references public.legal_entities(id),
  amount numeric(18,2) not null check (amount > 0),
  paid_date date not null,
  reference text not null check (btrim(reference) <> '' and char_length(reference) <= 120),
  note text check (note is null or char_length(note) <= 300),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'rejected')),
  reject_reason text,
  created_by uuid not null references auth.users(id) default auth.uid(),
  confirmed_by uuid references auth.users(id),
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (payer_entity_id <> payee_entity_id)
);
create index if not exists interco_settlements_payer_idx on public.interco_settlements (payer_entity_id, payee_entity_id, status);

alter table public.interco_ledger drop constraint if exists interco_ledger_direction_check;
alter table public.interco_ledger add constraint interco_ledger_direction_check
  check (direction in ('receivable', 'payable', 'paid', 'collected'));
alter table public.interco_ledger alter column transfer_id drop not null;
alter table public.interco_ledger add column if not exists settlement_id uuid references public.interco_settlements(id);
alter table public.interco_ledger drop constraint if exists interco_ledger_doc_check;
alter table public.interco_ledger add constraint interco_ledger_doc_check
  check ((transfer_id is not null and direction in ('receivable', 'payable'))
      or (settlement_id is not null and direction in ('paid', 'collected')));

alter table public.interco_settlements enable row level security;
drop policy if exists interco_settlements_select on public.interco_settlements;
create policy interco_settlements_select on public.interco_settlements for select to authenticated
  using (exists (
    select 1 from public.properties p
    where p.legal_entity_id in (interco_settlements.payer_entity_id, interco_settlements.payee_entity_id)
      and p.id in (select public.my_property_ids())
      and ((select public.has_perm(p.id, 'interco.settle')) or (select public.has_perm(p.id, 'interco.view')))));
revoke all on public.interco_settlements from anon, authenticated;
grant select on public.interco_settlements to authenticated;
drop trigger if exists trg_interco_settlements_audit on public.interco_settlements;
create trigger trg_interco_settlements_audit after insert or update or delete on public.interco_settlements
  for each row execute function public.audit_trigger();
drop trigger if exists trg_interco_settlements_updated_at on public.interco_settlements;
create trigger trg_interco_settlements_updated_at before update on public.interco_settlements
  for each row execute function public.set_updated_at();

-- Số còn phải trả của pháp nhân p_payer cho p_payee (đã trừ phần thanh toán ĐÃ XÁC NHẬN).
create or replace function public._interco_outstanding(p_payer uuid, p_payee uuid)
returns numeric
language sql stable security definer set search_path = public, auth, pg_temp
as $$
  select coalesce(sum(amount) filter (where direction = 'payable'), 0) - coalesce(sum(amount) filter (where direction = 'paid'), 0)
  from public.interco_ledger where legal_entity_id = p_payer and counterparty_entity_id = p_payee;
$$;
revoke all on function public._interco_outstanding(uuid, uuid) from public, anon, authenticated;

-- Bên trả ghi nhận đã chuyển khoản (chờ bên thu xác nhận).
create or replace function public.interco_settle_create(
  p_property uuid, p_counterparty uuid, p_amount numeric, p_paid_date date, p_reference text, p_note text default null)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_p public.properties%rowtype;
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_out numeric;
  v_id uuid;
begin
  perform public.require_perm(p_property, 'interco.settle');
  select * into v_p from public.properties where id = p_property;
  if p_counterparty is null or p_counterparty = v_p.legal_entity_id
     or not exists (select 1 from public.legal_entities where id = p_counterparty and org_id = v_p.org_id) then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  if p_amount is null or p_amount <= 0 or p_paid_date is null or p_paid_date > v_today or p_paid_date < v_today - 90
     or nullif(btrim(p_reference), '') is null or char_length(btrim(p_reference)) > 120 then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  v_out := public._interco_outstanding(v_p.legal_entity_id, p_counterparty);
  if p_amount > v_out then raise exception 'ERR_INTERCO_SETTLE_OVER'; end if;
  insert into public.interco_settlements (org_id, payer_entity_id, payee_entity_id, amount, paid_date, reference, note)
  values (v_p.org_id, v_p.legal_entity_id, p_counterparty, round(p_amount, 2), p_paid_date, btrim(p_reference), nullif(btrim(p_note), ''))
  returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id, 'status', 'pending');
end;
$$;
revoke all on function public.interco_settle_create(uuid, uuid, numeric, date, text, text) from public, anon, authenticated;
grant execute on function public.interco_settle_create(uuid, uuid, numeric, date, text, text) to authenticated;

-- Bên thu xác nhận đã nhận tiền: ghi sổ 'paid' (bên trả) và 'collected' (bên thu).
create or replace function public.interco_settle_confirm(p_property uuid, p_id uuid)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_s public.interco_settlements%rowtype;
  v_p public.properties%rowtype;
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  perform public.require_perm(p_property, 'interco.settle');
  select * into v_p from public.properties where id = p_property;
  select * into v_s from public.interco_settlements where id = p_id for update;
  if not found or v_s.payee_entity_id <> v_p.legal_entity_id then raise exception 'ERR_INTERCO_NOT_FOUND'; end if;
  if v_s.status <> 'pending' then raise exception 'ERR_INVALID_STATUS'; end if;
  if v_s.created_by = auth.uid() then perform public._sod_check(p_property, 'SOD_INTERCO_SETTLE'); end if;
  if v_s.amount > public._interco_outstanding(v_s.payer_entity_id, v_s.payee_entity_id) then raise exception 'ERR_INTERCO_SETTLE_OVER'; end if;
  insert into public.interco_ledger (org_id, legal_entity_id, counterparty_entity_id, settlement_id, direction, amount, entry_date, due_date)
  values (v_s.org_id, v_s.payer_entity_id, v_s.payee_entity_id, p_id, 'paid', v_s.amount, v_today, v_today),
         (v_s.org_id, v_s.payee_entity_id, v_s.payer_entity_id, p_id, 'collected', v_s.amount, v_today, v_today);
  update public.interco_settlements set status = 'confirmed', confirmed_by = auth.uid(), confirmed_at = now() where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id, 'status', 'confirmed');
end;
$$;
revoke all on function public.interco_settle_confirm(uuid, uuid) from public, anon, authenticated;
grant execute on function public.interco_settle_confirm(uuid, uuid) to authenticated;

create or replace function public.interco_settle_reject(p_property uuid, p_id uuid, p_reason text)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_s public.interco_settlements%rowtype;
  v_p public.properties%rowtype;
begin
  perform public.require_perm(p_property, 'interco.settle');
  select * into v_p from public.properties where id = p_property;
  select * into v_s from public.interco_settlements where id = p_id for update;
  if not found or v_s.payee_entity_id <> v_p.legal_entity_id then raise exception 'ERR_INTERCO_NOT_FOUND'; end if;
  if p_reason is null or char_length(btrim(p_reason)) < 3 then raise exception 'ERR_REASON_REQUIRED'; end if;
  if v_s.status <> 'pending' then raise exception 'ERR_INVALID_STATUS'; end if;
  update public.interco_settlements set status = 'rejected', reject_reason = btrim(p_reason), confirmed_by = auth.uid(), confirmed_at = now() where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_id, 'status', 'rejected');
end;
$$;
revoke all on function public.interco_settle_reject(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.interco_settle_reject(uuid, uuid, text) to authenticated;

-- Danh sách thanh toán của pháp nhân (bên trả hoặc bên thu) kèm số còn phải trả theo đối tác.
create or replace function public.interco_settle_list(p_property uuid)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare v_p public.properties%rowtype;
begin
  if not (public.has_perm(p_property, 'interco.settle') or public.has_perm(p_property, 'interco.view')) then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:interco.view';
  end if;
  select * into v_p from public.properties where id = p_property;
  return jsonb_build_object('ok', true, 'can_settle', public.has_perm(p_property, 'interco.settle'), 'me', auth.uid(),
    'outstanding_payable', coalesce((select jsonb_agg(jsonb_build_object(
        'counterparty_entity_id', x.cp, 'counterparty', le.name, 'amount', x.amt) order by le.name)
      from (select counterparty_entity_id as cp, public._interco_outstanding(v_p.legal_entity_id, counterparty_entity_id) as amt
        from public.interco_ledger where legal_entity_id = v_p.legal_entity_id group by counterparty_entity_id) x
      join public.legal_entities le on le.id = x.cp where x.amt > 0), '[]'::jsonb),
    'rows', coalesce((select jsonb_agg(jsonb_build_object(
        'id', s.id, 'amount', s.amount, 'paid_date', s.paid_date, 'reference', s.reference, 'note', s.note,
        'status', s.status, 'reject_reason', s.reject_reason,
        'role', case when s.payer_entity_id = v_p.legal_entity_id then 'payer' else 'payee' end,
        'counterparty', (select name from public.legal_entities where id = case when s.payer_entity_id = v_p.legal_entity_id then s.payee_entity_id else s.payer_entity_id end),
        'created_by', s.created_by, 'created_by_name', pr.full_name) order by s.created_at desc)
      from public.interco_settlements s left join public.profiles pr on pr.id = s.created_by
      where s.payer_entity_id = v_p.legal_entity_id or s.payee_entity_id = v_p.legal_entity_id), '[]'::jsonb));
end;
$$;
revoke all on function public.interco_settle_list(uuid) from public, anon, authenticated;
grant execute on function public.interco_settle_list(uuid) to authenticated;

-- Báo cáo công nợ: thêm đã thu / đã trả và số còn lại theo từng đối tác.
create or replace function public.interco_ledger_report(p_property uuid, p_from date, p_to date)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare v_entity uuid;
begin
  perform public.require_perm(p_property, 'interco.view');
  if p_from is null or p_to is null or p_from > p_to or p_to - p_from > 366 then raise exception 'ERR_INVALID_VALUE'; end if;
  select legal_entity_id into v_entity from public.properties where id = p_property;
  return jsonb_build_object('ok', true, 'from', p_from, 'to', p_to,
    'pairs', coalesce((select jsonb_agg(jsonb_build_object(
        'counterparty_entity_id', x.cp, 'counterparty', le.name,
        'receivable', x.rec, 'payable', x.pay, 'collected', x.col, 'paid', x.pd,
        'outstanding_receivable', x.rec - x.col, 'outstanding_payable', x.pay - x.pd,
        'net', (x.rec - x.col) - (x.pay - x.pd)) order by le.name)
      from (select counterparty_entity_id as cp,
          coalesce(sum(amount) filter (where direction = 'receivable'), 0) as rec,
          coalesce(sum(amount) filter (where direction = 'payable'), 0) as pay,
          coalesce(sum(amount) filter (where direction = 'collected'), 0) as col,
          coalesce(sum(amount) filter (where direction = 'paid'), 0) as pd
        from public.interco_ledger where legal_entity_id = v_entity and entry_date between p_from and p_to
        group by counterparty_entity_id) x
      join public.legal_entities le on le.id = x.cp), '[]'::jsonb),
    'docs', coalesce((select jsonb_agg(jsonb_build_object(
        'transfer_id', g.transfer_id, 'doc_no', coalesce(t.doc_no, s.reference), 'direction', g.direction, 'amount', g.amount,
        'entry_date', g.entry_date, 'due_date', g.due_date, 'counterparty', le.name) order by g.entry_date desc, g.id desc)
      from public.interco_ledger g
      left join public.interco_transfers t on t.id = g.transfer_id
      left join public.interco_settlements s on s.id = g.settlement_id
      join public.legal_entities le on le.id = g.counterparty_entity_id
      where g.legal_entity_id = v_entity and g.entry_date between p_from and p_to), '[]'::jsonb));
end;
$$;
revoke all on function public.interco_ledger_report(uuid, date, date) from public, anon, authenticated;
grant execute on function public.interco_ledger_report(uuid, date, date) to authenticated;

-- Cảnh báo hàng chuyển liên khách sạn đi đường quá 3 ngày (1 cảnh báo / phiếu); trả số cảnh báo mới tạo.
create or replace function public.ops_interco_alert_scan(p_property uuid, p_date date default null)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_today date := coalesce(p_date, (now() at time zone 'Asia/Ho_Chi_Minh')::date);
  v_t record;
  v_n integer := 0;
begin
  for v_t in
    select t.id, t.doc_no, t.sent_at, tp.name as to_name
    from public.interco_transfers t join public.properties tp on tp.id = t.to_property_id
    where t.from_property_id = p_property and t.status = 'in_transit'
      and (t.sent_at at time zone 'Asia/Ho_Chi_Minh')::date <= v_today - 3
      and not exists (select 1 from public.alerts a where a.code = 'INTERCO_STALE' and a.doc_id = t.id)
  loop
    perform public._create_alert(p_property, 'INTERCO_STALE', 'warn',
      'Hàng chuyển liên khách sạn đi đường quá 3 ngày: ' || v_t.doc_no,
      jsonb_build_object('doc_no', v_t.doc_no, 'to_property', v_t.to_name, 'sent_at', v_t.sent_at), 'interco_transfer', v_t.id);
    v_n := v_n + 1;
  end loop;
  return jsonb_build_object('ok', true, 'interco_stale', v_n);
end;
$$;
revoke all on function public.ops_interco_alert_scan(uuid, date) from public, anon, authenticated;

create or replace function public.ops_alerts_scan_all()
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_prop record;
  v_n integer := 0;
  v_created integer := 0;
  v_r jsonb;
begin
  for v_prop in select id from public.properties loop
    v_r := public.ops_alerts_scan(v_prop.id, null);
    v_n := v_n + 1;
    v_created := v_created + (v_r ->> 'stock_expiry')::int + (v_r ->> 'budget_over')::int
      + (v_r ->> 'linen_below_par')::int + (v_r ->> 'linen_unexplained')::int;
    v_r := public.ops_avt_alert_scan(v_prop.id, null);
    v_created := v_created + (v_r ->> 'avt_daily')::int;
    v_r := public.ops_interco_alert_scan(v_prop.id, null);
    v_created := v_created + (v_r ->> 'interco_stale')::int;
  end loop;
  return jsonb_build_object('ok', true, 'properties', v_n, 'alerts_created', v_created);
end;
$$;
revoke all on function public.ops_alerts_scan_all() from public, anon, authenticated;
