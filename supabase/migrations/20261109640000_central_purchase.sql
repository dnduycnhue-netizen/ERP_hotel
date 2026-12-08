-- ============================================================================
-- Q361 — Thu mua tập trung (P3): gom nhu cầu đã duyệt của nhiều khách sạn, tạo đơn mua NHÁP theo từng pháp nhân
--   Mỗi khách sạn vẫn lập và duyệt đề nghị mua riêng (đề nghị đã `approved`). Người mua tập trung (quyền central.purchase,
--   thường vai trò cấp chuỗi) xem nhu cầu còn lại của các khách sạn mình có quyền, chọn nhiều dòng, chọn MỘT nhà cung cấp và kênh
--   mua; hệ thống tạo MỘT đơn mua nháp cho MỖI khách sạn (mỗi pháp nhân tự đứng tên, giá và giá trần giải theo từng khách sạn bằng
--   chính `po_create_from_pr`). Tất cả hoặc không gì (một giao dịch). Duyệt đơn, gửi NCC, nhận hàng, hóa đơn vẫn theo luồng
--   của từng khách sạn (SoD không đổi). Cần cả central.purchase và po.create ở MỖI khách sạn có dòng được chọn.
-- ============================================================================

insert into public.permissions (code, module, name_vi, description_vi, risk_level, sort_order)
values
  ('central.purchase', 'Thu mua', 'Thu mua tập trung',
   'Xem nhu cầu đã duyệt của nhiều khách sạn và tạo đơn mua nháp cho từng khách sạn với cùng một nhà cung cấp.', 'sensitive', 510)
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_code)
select r.id, g.code
from public.roles r
join (values
  ('purchaser', 'central.purchase'), ('sm_purchasing_store', 'central.purchase'), ('cost_controller', 'central.purchase')
) as g(role_code, code) on g.role_code = r.code
where r.is_system
on conflict do nothing;

-- Dòng đề nghị mua đã duyệt còn số lượng chưa chuyển thành đơn, ở các khách sạn (cùng tổ chức) mà người gọi có central.purchase + po.create.
create or replace function public.central_pending(p_property uuid)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare v_org uuid;
begin
  perform public.require_perm(p_property, 'central.purchase');
  select org_id into v_org from public.properties where id = p_property;
  return jsonb_build_object('ok', true, 'lines', coalesce((select jsonb_agg(jsonb_build_object(
      'pr_line_id', l.id, 'property_id', p.id, 'property_name', p.name,
      'pr_id', pr.id, 'pr_doc_no', pr.doc_no, 'need_date', pr.need_date,
      'item_id', i.id, 'code', i.code, 'name', i.name, 'uom', l.uom,
      'remaining', l.qty - l.converted_qty, 'reason', l.reason)
      order by i.name, p.name, pr.doc_no)
    from public.purchase_request_lines l
    join public.purchase_requests pr on pr.id = l.pr_id
    join public.properties p on p.id = pr.property_id
    join public.items i on i.id = l.item_id
    where p.org_id = v_org and pr.status = 'approved' and pr.kind = 'stock'
      and l.item_id is not null and l.qty - l.converted_qty > 0
      and public.has_perm(p.id, 'central.purchase') and public.has_perm(p.id, 'po.create')), '[]'::jsonb));
end;
$$;
revoke all on function public.central_pending(uuid) from public, anon, authenticated;
grant execute on function public.central_pending(uuid) to authenticated;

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
begin
  perform public.require_perm(p_anchor, 'central.purchase');
  if p_pr_line_ids is null or array_length(p_pr_line_ids, 1) is null or array_length(p_pr_line_ids, 1) > 200 then
    raise exception 'ERR_INVALID_VALUE';
  end if;
  select array_agg(distinct x) into v_ids from unnest(p_pr_line_ids) x;
  select count(*) into v_found from public.purchase_request_lines where id = any (v_ids);
  if v_found <> array_length(v_ids, 1) then raise exception 'ERR_INVALID_STATUS'; end if;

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
    v_out := v_out || jsonb_build_array(jsonb_build_object(
      'property_id', v_prop, 'property_name', (select name from public.properties where id = v_prop),
      'id', v_res ->> 'id', 'doc_no', v_res ->> 'doc_no', 'lines', (v_res ->> 'lines')::integer));
  end loop;
  return jsonb_build_object('ok', true, 'orders', v_out);
end;
$$;
revoke all on function public.central_po_create(uuid, uuid[], uuid, text) from public, anon, authenticated;
grant execute on function public.central_po_create(uuid, uuid[], uuid, text) to authenticated;
