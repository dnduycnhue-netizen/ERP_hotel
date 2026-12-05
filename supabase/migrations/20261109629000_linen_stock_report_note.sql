-- ============================================================================
-- Q344 — Hiện ghi chú lần đếm tồn đồ vải gần nhất (Muse LC-01)
--   linen_counts.note đã lưu (linen_count_submit nhận p_note ≤ 300 ký tự) nhưng báo cáo tồn
--   không trả ra. Thêm 'last_count_note' vào linen_stock_report; quyền xem giữ nguyên
--   (người đếm "mù" vẫn không gọi được báo cáo).
-- ============================================================================
create or replace function public.linen_stock_report(p_property uuid)
returns jsonb
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
declare
  v_last_date date;
  v_last_id uuid;
  v_last_by text;
  v_last_note text;
begin
  if auth.uid() is null or not public._linen_can_see_stock(p_property) then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:linen.view';
  end if;
  select c.business_date, c.id, p.full_name, nullif(btrim(c.note), '')
    into v_last_date, v_last_id, v_last_by, v_last_note
  from public.linen_counts c left join public.profiles p on p.id = c.counted_by
  where c.property_id = p_property and c.status = 'submitted'
  order by c.business_date desc, c.counted_at desc limit 1;
  return jsonb_build_object(
    'ok', true, 'last_count_date', v_last_date, 'last_count_id', v_last_id,
    'last_count_by', v_last_by, 'last_count_note', v_last_note,
    'can_void', public.has_perm(p_property, 'linen.manage'),
    'items', public._linen_stock_items(p_property));
end;
$$;
revoke all on function public.linen_stock_report(uuid) from public, anon, authenticated;
grant execute on function public.linen_stock_report(uuid) to authenticated;
