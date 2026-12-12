-- Q374: lai/lo chuyen noi bo (M13) cho phap nhan DI.
-- Bao cao chi doc, khong them but toan: lai/lo = so thuc nhan x (gia chuyen - gia von chot luc gui),
-- ghi nhan theo ngay nhan (gio Viet Nam) cua phieu. Chi phap nhan gui thay (gia von la so lieu cua ben gui).
-- Phan hang thieu (da ve kho di) khong co doanh thu chuyen nen khong tinh.
create or replace function public.interco_margin_report(p_property uuid, p_from date, p_to date)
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
        'revenue', x.rev, 'cost', x.cost, 'margin', x.rev - x.cost,
        'margin_pct', case when x.cost > 0 then round((x.rev - x.cost) / x.cost * 100, 2) else null end) order by le.name)
      from (select t.to_legal_entity_id as cp,
          round(sum(l.received_qty * l.unit_price), 2) as rev,
          round(sum(l.received_qty * l.unit_cost), 2) as cost
        from public.interco_transfers t
        join public.interco_transfer_lines l on l.transfer_id = t.id
        where t.from_legal_entity_id = v_entity
          and t.status in ('received', 'short_pending', 'closed_short')
          and l.received_qty > 0
          and (t.received_at at time zone 'Asia/Ho_Chi_Minh')::date between p_from and p_to
        group by t.to_legal_entity_id) x
      join public.legal_entities le on le.id = x.cp), '[]'::jsonb),
    'docs', coalesce((select jsonb_agg(jsonb_build_object(
        'transfer_id', d.id, 'doc_no', d.doc_no, 'received_date', d.rd, 'counterparty', d.cpn,
        'markup_pct', d.markup_pct, 'revenue', d.rev, 'cost', d.cost, 'margin', d.rev - d.cost) order by d.rd desc, d.doc_no desc)
      from (select t.id, t.doc_no, t.markup_pct, (t.received_at at time zone 'Asia/Ho_Chi_Minh')::date as rd, le.name as cpn,
          round(sum(l.received_qty * l.unit_price), 2) as rev,
          round(sum(l.received_qty * l.unit_cost), 2) as cost
        from public.interco_transfers t
        join public.interco_transfer_lines l on l.transfer_id = t.id
        join public.legal_entities le on le.id = t.to_legal_entity_id
        where t.from_legal_entity_id = v_entity
          and t.status in ('received', 'short_pending', 'closed_short')
          and l.received_qty > 0
          and (t.received_at at time zone 'Asia/Ho_Chi_Minh')::date between p_from and p_to
        group by t.id, t.doc_no, t.markup_pct, t.received_at, le.name) d), '[]'::jsonb));
end;
$$;
revoke all on function public.interco_margin_report(uuid, date, date) from public, anon, authenticated;
grant execute on function public.interco_margin_report(uuid, date, date) to authenticated;
