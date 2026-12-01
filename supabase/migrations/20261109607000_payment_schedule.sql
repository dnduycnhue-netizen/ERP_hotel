-- ============================================================================
-- Q318 — 20261109607000_payment_schedule  (docs/modules/M09b-payment-schedule.md)
--   Lich thanh toan (chi doc): cong no mo theo tuan den han (FIFO nhu export_payables), de nghi thanh toan
--   dang cho, du bao hop dong dich vu chua co hoa don. Khong quyen moi (ap.view), khong bang moi.
-- ============================================================================
-- Khoan cong no con mo cua mot phap nhan tai ngay p_today (phan bo thanh toan FIFO theo han, nhu export_payables).
create or replace function public._payment_open_items(p_le uuid, p_today date)
returns table (supplier_id uuid, due date, remaining numeric)
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  with ledger as (
    select l.supplier_id, coalesce(l.due_date, l.entry_date) as due, l.entry_date, l.amount
    from public.ap_ledger l where l.legal_entity_id = p_le and l.entry_date <= p_today
  ),
  paid as (
    select supplier_id, sum(-amount) as pool from ledger where amount < 0 group by supplier_id
  ),
  pos as (
    select supplier_id, due, amount,
           coalesce(sum(amount) over (partition by supplier_id order by due, entry_date
                    rows between unbounded preceding and 1 preceding), 0) as cum_before
    from ledger where amount > 0
  )
  select p.supplier_id, p.due,
         (p.amount - least(p.amount, greatest(0, coalesce(pa.pool, 0) - p.cum_before)))::numeric(18,2)
  from pos p left join paid pa on pa.supplier_id = p.supplier_id
  where p.amount - least(p.amount, greatest(0, coalesce(pa.pool, 0) - p.cum_before)) > 0
$$;

revoke all on function public._payment_open_items(uuid, date) from public, anon, authenticated;

create or replace function public.payment_schedule(p_property uuid, p_weeks integer default 8)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_weeks integer := coalesce(p_weeks, 8);
  v_le uuid;
  v_end date;
  v_buckets jsonb;
  v_requests jsonb;
  v_service jsonb;
  v_total numeric(18,2);
  v_overdue numeric(18,2);
  v_7 numeric(18,2);
  v_30 numeric(18,2);
  v_requested numeric(18,2);
  v_forecast numeric(18,2);
begin
  if auth.uid() is null or not public.has_perm(p_property, 'ap.view') then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:ap.view';
  end if;
  if v_weeks < 1 or v_weeks > 26 then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;
  select legal_entity_id into v_le from public.properties where id = p_property;
  if v_le is null then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;
  v_end := v_today + v_weeks * 7 - 1;

  select coalesce(sum(remaining), 0),
         coalesce(sum(remaining) filter (where due < v_today), 0),
         coalesce(sum(remaining) filter (where due >= v_today and due <= v_today + 6), 0),
         coalesce(sum(remaining) filter (where due >= v_today and due <= v_today + 29), 0)
  into v_total, v_overdue, v_7, v_30 from public._payment_open_items(v_le, v_today);

  select coalesce(sum(total), 0) into v_requested
  from public.payment_requests where property_id = p_property and status in ('submitted', 'approved');

  -- Nhom theo han: overdue, w1..wN, later.
  with b as (
    select o.*,
      case when o.due < v_today then 0
           when o.due > v_end then v_weeks + 1
           else 1 + (o.due - v_today) / 7 end as idx
    from public._payment_open_items(v_le, v_today) o
  ),
  per as (
    select b.idx, b.supplier_id, s.code, s.name, sum(b.remaining)::numeric(18,2) as amount, min(b.due) as earliest
    from b join public.suppliers s on s.id = b.supplier_id
    group by b.idx, b.supplier_id, s.code, s.name
  ),
  idxs as (select g as idx from generate_series(0, v_weeks + 1) g)
  select jsonb_agg(jsonb_build_object(
      'key', case when i.idx = 0 then 'overdue' when i.idx = v_weeks + 1 then 'later' else 'w' || i.idx end,
      'from', case when i.idx = 0 or i.idx = v_weeks + 1 then null else v_today + (i.idx - 1) * 7 end,
      'to', case when i.idx = 0 then v_today - 1
                 when i.idx = v_weeks + 1 then null
                 else v_today + (i.idx - 1) * 7 + 6 end,
      'total', coalesce((select sum(amount) from per where per.idx = i.idx), 0),
      'suppliers', coalesce((select jsonb_agg(jsonb_build_object(
          'supplier_id', per.supplier_id, 'code', per.code, 'name', per.name,
          'amount', per.amount, 'earliest_due', per.earliest) order by per.earliest, per.name)
        from per where per.idx = i.idx), '[]'::jsonb)
    ) order by i.idx)
  into v_buckets from idxs i;

  select coalesce(jsonb_agg(jsonb_build_object(
      'supplier_id', pr.supplier_id, 'code', s.code, 'name', s.name, 'status', pr.status,
      'total', pr.total, 'due_date', pr.due_date, 'doc_no', pr.doc_no) order by pr.due_date nulls last, pr.doc_no), '[]'::jsonb)
  into v_requests
  from public.payment_requests pr join public.suppliers s on s.id = pr.supplier_id
  where pr.property_id = p_property and pr.status in ('submitted', 'approved');

  select coalesce(jsonb_agg(jsonb_build_object(
      'due_date', ss.due_date, 'title', sc.title, 'supplier_name', s.name,
      'amount', sc.amount_per_cycle, 'status', ss.status) order by ss.due_date, sc.title), '[]'::jsonb),
         coalesce(sum(sc.amount_per_cycle), 0)
  into v_service, v_forecast
  from public.service_schedules ss
  join public.service_contracts sc on sc.id = ss.contract_id
  join public.suppliers s on s.id = sc.supplier_id
  where ss.property_id = p_property and ss.status in ('scheduled', 'performed', 'accepted')
    and ss.due_date between v_today and v_end;

  return jsonb_build_object(
    'ok', true, 'as_of', v_today, 'weeks', v_weeks,
    'summary', jsonb_build_object(
      'total_open', v_total, 'overdue', v_overdue, 'due_7d', v_7, 'due_30d', v_30,
      'requested', v_requested, 'unrequested', greatest(v_total - v_requested, 0),
      'service_forecast', v_forecast),
    'buckets', v_buckets, 'requests', v_requests, 'service', v_service);
end;
$$;

revoke all on function public.payment_schedule(uuid, integer) from public, anon;
grant execute on function public.payment_schedule(uuid, integer) to authenticated;
