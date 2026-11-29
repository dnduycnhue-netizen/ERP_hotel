-- ============================================================================
-- Q298 — 20261109596000_scorecard_quality_no_double_count
--   Cau hoi cua Muse (blocked-flows 29/11): xac nhan phieu tra SRT-0004 co lam diem Chat luong
--   doi / dem trung khong. Cong thuc Q290 (20261109591000) cong CA so hong tren dong phieu nhan
--   (rejected_qty_stock) LAN so luong tren phieu tra da ghi so (status 'posted'); nhung phieu tra
--   tu lap tu hang hong (QC fail) khi xac nhan chuyen 'recorded' -> 'posted' (20261109250000), nen
--   sau khi xac nhan CUNG MOT lo hang hong bi tinh hai lan (vd SUP0004: 94,5% -> ~89,0%).
--   Sua: moi DONG PHIEU NHAN, hang loi = max(so hong, so da tra [phieu tra posted cua dong do]).
--   Phieu tra tu lap + xac nhan khong con bi dem trung; tra them hang da nhan (vuot so hong) van
--   duoc cong. loss_pct o man chi tiet tinh cung cach. Chi sinh lai 2 ham (_supplier_scorecard_calc,
--   supplier_scorecard_detail); ten, tham so, quyen khong doi.
-- ============================================================================
create or replace function public._supplier_scorecard_calc(
  p_property uuid,
  p_days integer,
  p_supplier uuid default null
)
returns table (
  supplier_id uuid,
  supplier_code text,
  supplier_name text,
  deliveries integer,
  on_time_pct numeric,
  full_qty_pct numeric,
  quality_pct numeric,
  price_pct numeric,
  score numeric,
  grade text
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with win as (
    select ((now() at time zone 'Asia/Ho_Chi_Minh')::date - (p_days - 1)) as d_from
  ),
  grs as (
    select
      gr.id,
      gr.supplier_id,
      (gr.received_at at time zone 'Asia/Ho_Chi_Minh')::date as received_date,
      po.expected_date
    from public.goods_receipts gr
    cross join win
    left join public.purchase_orders po on po.id = gr.po_id
    where gr.property_id = p_property
      and gr.status = 'posted'
      and gr.supplier_id is not null
      and (p_supplier is null or gr.supplier_id = p_supplier)
      and (gr.received_at at time zone 'Asia/Ho_Chi_Minh')::date >= win.d_from
  ),
  pos_in as (
    select po.id, po.supplier_id
    from public.purchase_orders po
    cross join win
    where po.property_id = p_property
      and po.supplier_id is not null
      and (p_supplier is null or po.supplier_id = p_supplier)
      and po.order_date >= win.d_from
      and po.status not in ('draft', 'cancelled', 'rejected')
  ),
  base as (
    select supplier_id from grs
    union
    select supplier_id from pos_in
  ),
  m_deliv as (
    select supplier_id, count(*)::integer as deliveries from grs group by supplier_id
  ),
  m_time as (
    select supplier_id,
      round(100.0 * count(*) filter (where received_date <= expected_date) / count(*), 1) as pct
    from grs
    where expected_date is not null
    group by supplier_id
  ),
  m_qty as (
    select po.supplier_id,
      round(100.0 * avg(least(1.0, pol.received_qty_stock / pol.qty_stock)), 1) as pct
    from pos_in po
    join public.purchase_orders p on p.id = po.id
    join public.purchase_order_lines pol on pol.po_id = po.id
    where p.status in ('partially_received', 'received', 'closed')
      and pol.qty_stock > 0
    group by po.supplier_id
  ),
  q_lines as (
    select grs.supplier_id,
      coalesce(grl.unit_cost, 0) as cost,
      coalesce(grl.rejected_qty_stock, 0) as rejected,
      coalesce(grl.accepted_qty_stock, 0) + coalesce(grl.rejected_qty_stock, 0) as received,
      coalesce((
        select sum(srl.qty_stock)
        from public.supplier_return_lines srl
        join public.supplier_returns sr on sr.id = srl.return_id and sr.status = 'posted'
        where srl.gr_line_id = grl.id
      ), 0) as returned
    from grs
    join public.goods_receipt_lines grl on grl.gr_id = grs.id
  ),
  m_quality as (
    -- Hang loi cua mot dong phieu nhan = max(so hong, so da tra): phieu tra tu lap tu hang hong
    -- (QC fail) khi xac nhan thanh 'posted' KHONG bi dem trung voi chinh so hong do; chi phan
    -- tra them vuot so hong (tra hang da nhan) moi cong them.
    select q.supplier_id,
      round(greatest(0, least(100,
        100 - 100.0 * sum(greatest(q.rejected, q.returned) * q.cost) / sum(q.received * q.cost)
      )), 1) as pct
    from q_lines q
    group by q.supplier_id
    having sum(q.received * q.cost) > 0
  ),
  m_price as (
    select po.supplier_id,
      round(100.0 * count(*) filter (where not coalesce(pol.over_ceiling, false)) / count(*), 1) as pct
    from pos_in po
    join public.purchase_order_lines pol on pol.po_id = po.id
    where pol.ceiling_price is not null
    group by po.supplier_id
  ),
  joined as (
    select
      b.supplier_id,
      coalesce(d.deliveries, 0) as deliveries,
      t.pct as on_time_pct,
      q.pct as full_qty_pct,
      ql.pct as quality_pct,
      p.pct as price_pct
    from base b
    left join m_deliv d on d.supplier_id = b.supplier_id
    left join m_time t on t.supplier_id = b.supplier_id
    left join m_qty q on q.supplier_id = b.supplier_id
    left join m_quality ql on ql.supplier_id = b.supplier_id
    left join m_price p on p.supplier_id = b.supplier_id
  ),
  scored as (
    select j.*,
      case
        when j.deliveries < 3 then null
        else (
          select case when w.wsum = 0 then null else round(w.num / w.wsum, 1) end
          from (
            select
              coalesce(30 * j.on_time_pct, 0) + coalesce(25 * j.full_qty_pct, 0)
                + coalesce(30 * j.quality_pct, 0) + coalesce(15 * j.price_pct, 0) as num,
              (case when j.on_time_pct is null then 0 else 30 end)
                + (case when j.full_qty_pct is null then 0 else 25 end)
                + (case when j.quality_pct is null then 0 else 30 end)
                + (case when j.price_pct is null then 0 else 15 end) as wsum
          ) w
        )
      end as score
    from joined j
  )
  select
    s.id,
    s.code,
    s.name,
    sc.deliveries,
    sc.on_time_pct,
    sc.full_qty_pct,
    sc.quality_pct,
    sc.price_pct,
    sc.score,
    case
      when sc.score is null then null
      when sc.score >= 90 then 'A'
      when sc.score >= 75 then 'B'
      when sc.score >= 60 then 'C'
      else 'D'
    end
  from scored sc
  join public.suppliers s on s.id = sc.supplier_id;
$$;

revoke all on function public._supplier_scorecard_calc(uuid, integer, uuid)
  from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- RPC doc: bang diem toan khach san
-- ----------------------------------------------------------------------------
create or replace function public.supplier_scorecard_list(
  p_property uuid,
  p_days integer default 90
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_rows jsonb;
begin
  if not public.has_perm(p_property, 'supplier.score.view') then
    raise exception using errcode = 'P0001',
      message = 'ERR_FORBIDDEN:supplier.score.view';
  end if;

  if p_days is null or p_days < 1 or p_days > 366 then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;

  select coalesce(jsonb_agg(to_jsonb(r) order by r.score desc nulls last, r.supplier_name), '[]'::jsonb)
  into v_rows
  from public._supplier_scorecard_calc(p_property, p_days, null) r;

  return jsonb_build_object('ok', true, 'days', p_days, 'rows', v_rows);
end;
$$;

-- ----------------------------------------------------------------------------
-- RPC doc: chi tiet mot NCC (toi da 50 PO gan nhat)
-- ----------------------------------------------------------------------------
create or replace function public.supplier_scorecard_detail(
  p_property uuid,
  p_supplier uuid,
  p_days integer default 90
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_summary jsonb;
  v_orders jsonb;
  v_from date;
begin
  if not public.has_perm(p_property, 'supplier.score.view') then
    raise exception using errcode = 'P0001',
      message = 'ERR_FORBIDDEN:supplier.score.view';
  end if;

  if p_days is null or p_days < 1 or p_days > 366 then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;

  v_from := (now() at time zone 'Asia/Ho_Chi_Minh')::date - (p_days - 1);

  select to_jsonb(r) into v_summary
  from public._supplier_scorecard_calc(p_property, p_days, p_supplier) r
  limit 1;

  if v_summary is null then
    -- NCC khong phat sinh trong cua so: van tra khung rong neu NCC ton tai.
    select jsonb_build_object(
      'supplier_id', s.id, 'supplier_code', s.code, 'supplier_name', s.name,
      'deliveries', 0, 'on_time_pct', null, 'full_qty_pct', null,
      'quality_pct', null, 'price_pct', null, 'score', null, 'grade', null)
    into v_summary
    from public.suppliers s
    where s.id = p_supplier;

    if v_summary is null then
      raise exception using errcode = 'P0001', message = 'ERR_SUPPLIER_NOT_FOUND';
    end if;
  end if;

  select coalesce(jsonb_agg(o order by o.order_date desc, o.po_doc_no desc), '[]'::jsonb)
  into v_orders
  from (
    select
      po.id as po_id,
      po.doc_no as po_doc_no,
      po.order_date,
      po.expected_date,
      g.last_received_date,
      case
        when po.expected_date is null or g.last_received_date is null then null
        else g.last_received_date <= po.expected_date
      end as on_time,
      case
        when po.status in ('partially_received', 'received', 'closed') then (
          select round(100.0 * avg(least(1.0, pol.received_qty_stock / pol.qty_stock)), 1)
          from public.purchase_order_lines pol
          where pol.po_id = po.id and pol.qty_stock > 0
        )
        else null
      end as full_qty_pct,
      g.loss_pct,
      (select count(*)::integer from public.purchase_order_lines pol
        where pol.po_id = po.id and pol.ceiling_price is not null and coalesce(pol.over_ceiling, false)) as over_ceiling_lines,
      (select count(*)::integer from public.purchase_order_lines pol
        where pol.po_id = po.id and pol.ceiling_price is not null) as ceiling_lines
    from public.purchase_orders po
    left join lateral (
      select
        (select max((gr.received_at at time zone 'Asia/Ho_Chi_Minh')::date)
           from public.goods_receipts gr
           where gr.po_id = po.id and gr.status = 'posted') as last_received_date,
        (select case when sum(x.received * x.cost) > 0
            then round(greatest(0, least(100,
              100.0 * sum(greatest(x.rejected, x.returned) * x.cost) / sum(x.received * x.cost))), 1)
            else null end
         from (
           select coalesce(grl.unit_cost, 0) as cost,
             coalesce(grl.rejected_qty_stock, 0) as rejected,
             coalesce(grl.accepted_qty_stock, 0) + coalesce(grl.rejected_qty_stock, 0) as received,
             coalesce((
               select sum(srl.qty_stock)
               from public.supplier_return_lines srl
               join public.supplier_returns sr on sr.id = srl.return_id and sr.status = 'posted'
               where srl.gr_line_id = grl.id
             ), 0) as returned
           from public.goods_receipts gr2
           join public.goods_receipt_lines grl on grl.gr_id = gr2.id
           where gr2.po_id = po.id and gr2.status = 'posted'
         ) x) as loss_pct
    ) g on true
    where po.property_id = p_property
      and po.supplier_id = p_supplier
      and po.order_date >= v_from
      and po.status not in ('draft', 'cancelled', 'rejected')
    order by po.order_date desc, po.doc_no desc
    limit 50
  ) o;

  return jsonb_build_object(
    'ok', true, 'days', p_days, 'summary', v_summary, 'orders', v_orders);
end;
$$;

revoke all on function public.supplier_scorecard_list(uuid, integer) from public, anon;
revoke all on function public.supplier_scorecard_detail(uuid, uuid, integer) from public, anon;
grant execute on function public.supplier_scorecard_list(uuid, integer) to authenticated;
grant execute on function public.supplier_scorecard_detail(uuid, uuid, integer) to authenticated;

comment on function public.supplier_scorecard_list(uuid, integer) is
  'Q290: bang diem NCC cua khach san (4 tieu chi, cua so p_days ngay). Can supplier.score.view.';
comment on function public.supplier_scorecard_detail(uuid, uuid, integer) is
  'Q290: chi tiet diem mot NCC + toi da 50 PO gan nhat. Can supplier.score.view.';
