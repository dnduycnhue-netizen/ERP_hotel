-- ============================================================================
-- Q290 — 20261109591000_supplier_scorecard
--   Cham diem NCC (P2) theo docs/modules/M03b-supplier-scorecard.md (Duy chot 28/11/2026).
--   * Quyen moi supplier.score.view: thu mua, quan ly, chu dau tu, ke toan (khong gan cho
--     nhan hang/thu kho: vai tro mu, quy tac 9). Gan vao ca bo vai tro cu va bo sm_*.
--   * Chi DOC. Khong bang moi, khong ghi so, khong dung vao so cai.
--   * _supplier_scorecard_calc: hai ham public goi chung mot cong thuc, KHONG ai goi truc
--     tiep tu client (thu hoi EXECUTE).
--   * supplier_scorecard_list / supplier_scorecard_detail: SECURITY DEFINER, tu kiem quyen.
--   Cong thuc (cua so p_days ngay theo gio Asia/Ho_Chi_Minh, chi phieu nhan da ghi so):
--     dung han 30% | du so luong 25% | chat luong 30% | gia 15%; tieu chi khong co du lieu
--     thi chia lai trong so; NCC < 3 lan giao thi khong co diem tong.
-- ============================================================================

insert into public.permissions (code, module, name_vi, description_vi, risk_level, sort_order)
values ('supplier.score.view', 'Thu mua', 'Xem điểm nhà cung cấp',
  'Xem bảng điểm và chi tiết chấm điểm nhà cung cấp của khách sạn (thông tin nội bộ).',
  'sensitive', 360)
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_code)
select r.id, 'supplier.score.view'
from public.roles r
where r.is_system
  and r.code in (
    'purchaser', 'gm', 'owner', 'chief_accountant', 'accountant', 'cost_controller',
    'sm_purchasing_store', 'sm_manager', 'sm_owner', 'sm_accountant'
  )
on conflict do nothing;

-- ----------------------------------------------------------------------------
-- Cong thuc dung chung. p_supplier NULL = moi NCC co phat sinh trong cua so.
-- ----------------------------------------------------------------------------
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
  q_gr as (
    select grs.supplier_id,
      coalesce(sum(coalesce(grl.rejected_qty_stock, 0) * coalesce(grl.unit_cost, 0)), 0) as rejected_value,
      coalesce(sum((coalesce(grl.accepted_qty_stock, 0) + coalesce(grl.rejected_qty_stock, 0)) * coalesce(grl.unit_cost, 0)), 0) as received_value
    from grs
    join public.goods_receipt_lines grl on grl.gr_id = grs.id
    group by grs.supplier_id
  ),
  q_ret as (
    select grs.supplier_id,
      coalesce(sum(srl.qty_stock * coalesce(srl.unit_cost, 0)), 0) as returned_value
    from grs
    join public.goods_receipt_lines grl on grl.gr_id = grs.id
    join public.supplier_return_lines srl on srl.gr_line_id = grl.id
    join public.supplier_returns sr on sr.id = srl.return_id and sr.status = 'posted'
    group by grs.supplier_id
  ),
  m_quality as (
    select g.supplier_id,
      round(greatest(0, least(100,
        100 - 100.0 * (g.rejected_value + coalesce(r.returned_value, 0)) / g.received_value
      )), 1) as pct
    from q_gr g
    left join q_ret r on r.supplier_id = g.supplier_id
    where g.received_value > 0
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
        max((gr.received_at at time zone 'Asia/Ho_Chi_Minh')::date) as last_received_date,
        case
          when sum((coalesce(grl.accepted_qty_stock, 0) + coalesce(grl.rejected_qty_stock, 0)) * coalesce(grl.unit_cost, 0)) > 0
          then round(greatest(0, least(100,
            100.0 * (
              sum(coalesce(grl.rejected_qty_stock, 0) * coalesce(grl.unit_cost, 0))
              + coalesce((
                  select sum(srl.qty_stock * coalesce(srl.unit_cost, 0))
                  from public.supplier_return_lines srl
                  join public.supplier_returns sr on sr.id = srl.return_id and sr.status = 'posted'
                  join public.goods_receipt_lines grl2 on grl2.id = srl.gr_line_id
                  join public.goods_receipts gr2 on gr2.id = grl2.gr_id
                  where gr2.po_id = po.id and gr2.status = 'posted'
                ), 0)
            ) / sum((coalesce(grl.accepted_qty_stock, 0) + coalesce(grl.rejected_qty_stock, 0)) * coalesce(grl.unit_cost, 0))
          )), 1)
          else null
        end as loss_pct
      from public.goods_receipts gr
      join public.goods_receipt_lines grl on grl.gr_id = gr.id
      where gr.po_id = po.id and gr.status = 'posted'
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
