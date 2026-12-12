-- ============================================================================
-- Q372 — Bảng giá bậc theo TỔNG số lượng cả chuỗi cho thu mua tập trung (dựng theo giả định mặc định):
--   * Mỗi dòng hợp đồng khung (price_agreement_lines) có thể có các BẬC: từ min_qty trở lên (tổng số lượng còn lại của
--     mặt hàng đó, cùng đơn vị mua, trên TẤT CẢ khách sạn được chọn trong một lần mua tập trung) thì đơn giá là unit_price.
--   * Bậc phải rẻ hơn giá dòng hợp đồng và giảm dần khi min_qty tăng (chỉ ưu đãi, không bao giờ làm tăng giá).
--   * central_po_create (kênh 'contract') áp bậc cao nhất đạt được lên các dòng đơn nháp có nguồn giá 'agreement'; nguồn giá
--     vẫn là 'agreement'; giá trần và vượt trần tính lại theo giá mới. Đơn mua thường (một khách sạn) KHÔNG đổi.
--   * Quyền đặt bậc: price.agreement.manage (như sửa hợp đồng khung). Xem bậc: price.view.
-- ============================================================================

create table if not exists public.price_agreement_tiers (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  line_id uuid not null references public.price_agreement_lines(id) on delete cascade,
  min_qty numeric(18,4) not null check (min_qty > 0),
  unit_price numeric(18,4) not null check (unit_price >= 0),
  updated_by uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (line_id, min_qty)
);
create index if not exists price_agreement_tiers_line_idx on public.price_agreement_tiers (line_id);

alter table public.price_agreement_tiers enable row level security;
drop policy if exists price_agreement_tiers_select on public.price_agreement_tiers;
create policy price_agreement_tiers_select on public.price_agreement_tiers for select to authenticated using (
  exists (select 1 from public.properties p where p.org_id = price_agreement_tiers.org_id
    and p.id in (select public.my_property_ids()) and public.has_perm(p.id, 'price.view'))
);
revoke all on public.price_agreement_tiers from anon, authenticated;
grant select on public.price_agreement_tiers to authenticated;

drop trigger if exists trg_price_agreement_tiers_updated_at on public.price_agreement_tiers;
create trigger trg_price_agreement_tiers_updated_at before update on public.price_agreement_tiers
  for each row execute function public.set_updated_at();
drop trigger if exists trg_price_agreement_tiers_audit on public.price_agreement_tiers;
create trigger trg_price_agreement_tiers_audit after insert or update or delete on public.price_agreement_tiers
  for each row execute function public.audit_trigger();

-- Thay toàn bộ bậc của một dòng hợp đồng khung. p_tiers = [{min_qty, unit_price}]; mảng rỗng = xóa hết bậc.
create or replace function public.price_tiers_set(p_property uuid, p_line_id uuid, p_tiers jsonb)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_line public.price_agreement_lines%rowtype;
  v_org uuid;
  v_e jsonb;
  v_prev_q numeric(18,4) := 0;
  v_prev_p numeric(18,4);
  v_q numeric(18,4);
  v_p numeric(18,4);
  v_n integer := 0;
begin
  perform public.require_perm(p_property, 'price.agreement.manage');
  select org_id into v_org from public.properties where id = p_property;
  select * into v_line from public.price_agreement_lines where id = p_line_id and org_id = v_org;
  if not found then raise exception 'ERR_PRICE_LINE_NOT_FOUND'; end if;
  if jsonb_typeof(coalesce(p_tiers, '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(p_tiers, '[]'::jsonb)) > 10 then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  v_prev_p := v_line.unit_price;
  -- Kiểm theo thứ tự min_qty tăng dần: min_qty tăng thật sự, giá thấp hơn giá dòng và thấp hơn bậc trước.
  for v_e in select e from jsonb_array_elements(coalesce(p_tiers, '[]'::jsonb)) e
             order by (e ->> 'min_qty')::numeric loop
    v_q := (v_e ->> 'min_qty')::numeric(18,4);
    v_p := (v_e ->> 'unit_price')::numeric(18,4);
    if v_q is null or v_p is null or v_q <= v_prev_q or v_p < 0 or v_p >= v_prev_p then
      raise exception 'ERR_INVALID_VALUE';
    end if;
    v_prev_q := v_q; v_prev_p := v_p; v_n := v_n + 1;
  end loop;
  delete from public.price_agreement_tiers where line_id = p_line_id;
  insert into public.price_agreement_tiers (org_id, line_id, min_qty, unit_price)
  select v_org, p_line_id, (e ->> 'min_qty')::numeric(18,4), (e ->> 'unit_price')::numeric(18,4)
  from jsonb_array_elements(coalesce(p_tiers, '[]'::jsonb)) e;
  return jsonb_build_object('ok', true, 'id', p_line_id, 'tiers', v_n);
end;
$$;
revoke all on function public.price_tiers_set(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.price_tiers_set(uuid, uuid, jsonb) to authenticated;

-- Doi chu ky tra ve cua central_po_create (them tier_lines) nen thay the nguyen ham (cung chu ky tham so).
-- Tạo đơn mua nháp: một đơn cho mỗi khách sạn có dòng được chọn, cùng nhà cung cấp và kênh mua.
create or replace function public.central_po_create(p_anchor uuid, p_pr_line_ids uuid[], p_supplier uuid, p_channel text)
returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare
  v_ids uuid[];
  v_prop uuid;
  v_lines uuid[];
  v_res jsonb;
  v_out jsonb := '[]'::jsonb;
  v_found integer;
  v_totals jsonb;
  v_date date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_po_id uuid;
  v_tier_lines integer;
  v_tier_total integer := 0;
begin
  perform public.require_perm(p_anchor, 'central.purchase');
  if p_pr_line_ids is null or array_length(p_pr_line_ids, 1) is null or array_length(p_pr_line_ids, 1) > 200 then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  select array_agg(distinct x) into v_ids from unnest(p_pr_line_ids) x;
  select count(*) into v_found from public.purchase_request_lines where id = any (v_ids);
  if v_found <> array_length(v_ids, 1) then raise exception 'ERR_INVALID_STATUS'; end if;

  -- Q372: tong so luong con lai theo (mat hang, don vi mua) tren CA CHUOI cac dong duoc chon (tinh truoc khi tao don).
  select coalesce(jsonb_object_agg(k, q), '{}'::jsonb) into v_totals from (
    select l.item_id::text || '|' || l.uom as k, sum(l.qty - l.converted_qty) as q
    from public.purchase_request_lines l where l.id = any (v_ids) and l.item_id is not null group by 1) t;

  for v_prop in
    select distinct pr.property_id from public.purchase_request_lines l
    join public.purchase_requests pr on pr.id = l.pr_id where l.id = any (v_ids)
    order by 1
  loop
    perform public.require_perm(v_prop, 'central.purchase');
    select array_agg(l.id order by l.created_at, l.id) into v_lines
    from public.purchase_request_lines l join public.purchase_requests pr on pr.id = l.pr_id
    where l.id = any (v_ids) and pr.property_id = v_prop;
    v_res := public.po_create_from_pr(v_prop, v_lines, p_supplier, p_channel);
    v_po_id := (v_res ->> 'id')::uuid;
    v_tier_lines := 0;
    if p_channel = 'contract' then
      -- Gia bac theo tong so luong ca chuoi (chi ha gia so voi gia hop dong khung; khong bao gio tang).
      perform set_config('app.pr_po_guard_bypass', 'on', true);
      with picked as (
        select pol.id, pol.unit_price as old_price,
          (select t.unit_price from public.price_agreement_tiers t
             join public.price_agreement_lines pal on pal.id = t.line_id
             join public.price_agreements pa on pa.id = pal.agreement_id and pa.org_id = pal.org_id
            where pa.org_id = pol.org_id and pa.supplier_id = p_supplier and pa.status = 'active'
              and pa.valid_from <= v_date and v_date <= pa.valid_to
              and pal.item_id = pol.item_id and pal.uom = pol.uom
              and t.min_qty <= coalesce((v_totals ->> (pol.item_id::text || '|' || pol.uom))::numeric, 0)
            order by t.min_qty desc limit 1) as tier_price
        from public.purchase_order_lines pol
        where pol.po_id = v_po_id and pol.price_source = 'agreement' and pol.item_id is not null)
      update public.purchase_order_lines pol
         set unit_price = picked.tier_price,
             over_ceiling = (pol.ceiling_price is not null and picked.tier_price > pol.ceiling_price)
        from picked
       where pol.id = picked.id and picked.tier_price is not null and picked.tier_price < picked.old_price;
      get diagnostics v_tier_lines = row_count;
      v_tier_total := v_tier_total + v_tier_lines;
    end if;
    v_out := v_out || jsonb_build_array(jsonb_build_object(
      'property_id', v_prop, 'property_name', (select name from public.properties where id = v_prop),
      'id', v_res ->> 'id', 'doc_no', v_res ->> 'doc_no', 'lines', (v_res ->> 'lines')::integer,
      'tier_lines', v_tier_lines));
  end loop;
  return jsonb_build_object('ok', true, 'orders', v_out, 'tier_lines', v_tier_total);
end;
$$;

revoke all on function public.central_po_create(uuid, uuid[], uuid, text) from public, anon, authenticated;
grant execute on function public.central_po_create(uuid, uuid[], uuid, text) to authenticated;
