-- ============================================================================
-- Q299 (O-03) — 20261109599000_count_cycle_book_with_movements
--   Quyet dinh Duy 29/11/2026 (theo de xuat Claude Code, Muse O-03): kiem ke CHU KY khong dong bang
--   kho, nhung "so so" (stock_count_lines.book_qty) chup LUC MO VONG; moi phieu nhan/xuat ghi so
--   trong luc dem lam chenh lech ao (vd NVL0388: so 25, ton 41, dem 25 -> lech thuc -16).
--   Nay count_submit so so dem voi: so chup luc mo + bien dong da ghi so tu luc mo vong den luc
--   nop (stock_moves.qty co dau, khong tinh bu tru dieu chinh cua chinh dot nay). Chi kind <> 'monthly_full'
--   (monthly_full dong bang kho nen so chup luon dung). So chup goc luu o cot moi book_qty_open
--   (null = chua nop lan nao -> lay book_qty hien co) de nop lan sau (dem lai) khong cong bien dong 2 lan;
--   book_qty cap nhat thanh so so da hieu chinh nen v_count_result/chenh lech/duyet dieu chinh dung chung.
--   count_submit sinh lai NGUYEN VAN tu ban dang chay, chi thay 2 cho gan v_book; ten/tham so/quyen khong doi.
-- ============================================================================
alter table public.stock_count_lines
  add column if not exists book_qty_open numeric(18,4);

comment on column public.stock_count_lines.book_qty_open is
  'Q299: so so chup luc mo vong (goc). book_qty = book_qty_open + bien dong tu luc mo vong den luc nop (kiem ke chu ky).';

create or replace function public._count_book_for_submit(
  p_count_id uuid,
  p_kind text,
  p_warehouse_id uuid,
  p_opened_at timestamptz,
  p_item_id uuid,
  p_book_open numeric
)
returns numeric
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(p_book_open, 0)
    + case when p_kind = 'monthly_full' then 0 else coalesce((
        select sum(m.qty)
        from public.stock_moves m
        where m.warehouse_id = p_warehouse_id
          and m.item_id = p_item_id
          and m.posted_at > p_opened_at
          and not (m.move_type = 'adjust_count'
                   and m.source_doc_type = 'stock_count'
                   and m.source_doc_id = p_count_id)
      ), 0) end;
$$;

revoke all on function public._count_book_for_submit(uuid, text, uuid, timestamptz, uuid, numeric)
  from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.count_submit(p_count_id uuid, p_pins text[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth', 'pg_temp'
AS $function$
declare
  v_count public.stock_counts%rowtype;
  v_counter uuid;
  v_pin text;
  v_hash text;
  v_pin_ok boolean;
  v_recount uuid[] := '{}';
  v_red uuid[] := '{}';
  r_line public.stock_count_lines%rowtype;
  v_final numeric(18,4);
  v_var numeric(18,4);
  v_book numeric(18,4);
  v_threshold numeric;
  v_within boolean;
begin
  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN';
  end if;

  if p_count_id is null then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;

  select * into v_count from public.stock_counts where id = p_count_id;
  if not found then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_VALUE';
  end if;

  -- R26 theo nhom (560000): nguong tinh THEO TUNG DONG qua
  -- _count_line_threshold_pct (nhom cua vat tu -> nguong chung -> nhan
  -- he so without_cc). Ton so = 0 thi moi lech khac 0 deu vuot nguong
  -- (tranh chia cho 0, xem v_within ben duoi).

  if v_count.status not in ('counting', 'recount') then
    raise exception using errcode = 'P0001', message = 'ERR_INVALID_STATUS';
  end if;

  perform public.require_perm(v_count.property_id, 'count.perform', v_count.warehouse_id);

  if not (auth.uid() = any(v_count.counter_ids)) then
    raise exception using errcode = '42501', message = 'ERR_FORBIDDEN:count.perform';
  end if;

  -- R25 (co rule.R25.enabled): khi co BAT (mac dinh) yeu cau du PIN moi
  -- nguoi dem (06 §3.2); khi co TAT chi can PIN nguoi nop. R21 (>=2 nguoi
  -- dem) va R22 (SoD doc lap) o tren/duoi khong doi.
  if public._rule_enabled(v_count.property_id, 'R25') then
    if p_pins is null
      or array_length(p_pins, 1) is null
      or array_length(p_pins, 1) <> array_length(v_count.counter_ids, 1) then
      raise exception using errcode = 'P0001', message = 'ERR_PIN_INVALID';
    end if;
    foreach v_counter in array v_count.counter_ids loop
      select pin_hash into v_hash from public.profiles where id = v_counter;
      v_pin_ok := false;
      if v_hash is not null then
        foreach v_pin in array p_pins loop
          if v_pin is not null and v_hash = extensions.crypt(v_pin, v_hash) then
            v_pin_ok := true;
          end if;
        end loop;
      end if;
      if not v_pin_ok then
        raise exception using errcode = 'P0001', message = 'ERR_PIN_INVALID';
      end if;
    end loop;
  else
    -- Chi can PIN nguoi nop (nguoi nop van phai la 1 trong 2 nguoi dem,
    -- kiem tra o tren khong doi).
    select pin_hash into v_hash from public.profiles where id = auth.uid();
    v_pin_ok := false;
    if v_hash is not null and p_pins is not null then
      foreach v_pin in array p_pins loop
        if v_pin is not null and v_hash = extensions.crypt(v_pin, v_hash) then
          v_pin_ok := true;
        end if;
      end loop;
    end if;
    if not v_pin_ok then
      raise exception using errcode = 'P0001', message = 'ERR_PIN_INVALID';
    end if;
  end if;

  -- SOD_COUNT_INDEPENDENT (04 §6): kiem lai o luc submit.
  if v_count.kind = 'monthly_full' and not exists (
    select 1 from unnest(v_count.counter_ids) as u(uid)
    where not public._count_user_has_perm(u.uid, v_count.property_id, 'receiving.post', v_count.warehouse_id)
      and not public._count_user_has_perm(u.uid, v_count.property_id, 'requisition.issue', v_count.warehouse_id)
  ) then
    perform public._sod_check(v_count.property_id, 'SOD_COUNT_INDEPENDENT');
  end if;

  -- Mọi dòng phải được đếm đủ: monthly_full cần cả 2 vòng.
  if exists (
    select 1 from public.stock_count_lines
    where count_id = p_count_id
      and (counted_qty_1 is null
        or (v_count.kind = 'monthly_full' and counted_qty_2 is null))
  ) then
    raise exception using errcode = 'P0001', message = 'ERR_COUNT_INCOMPLETE';
  end if;

  perform set_config('app.count_guard_bypass', 'on', true);

  if v_count.status = 'counting' then
    -- Vong 1: hai nguoi khop nhau va lech trong nguong moi co final;
    -- lech vuot nguong -> dem lai (variance_qty van luu khi khop).
    for r_line in
      select * from public.stock_count_lines
      where count_id = p_count_id
      for update
    loop
      -- Q299 (O-03): kiem ke CHU KY khong dong bang kho -> so so = so chup luc mo vong CONG bien dong
      -- da ghi so tu luc mo vong den luc nop (khong tinh dieu chinh cua chinh dot nay); monthly_full
      -- dong bang kho nen giu nguyen so chup. So chup goc luu o book_qty_open (khong cong lai lan nop sau).
      v_book := public._count_book_for_submit(
        v_count.id, v_count.kind, v_count.warehouse_id, v_count.created_at,
        r_line.item_id, coalesce(r_line.book_qty_open, r_line.book_qty, 0));
      update public.stock_count_lines
      set book_qty_open = coalesce(book_qty_open, book_qty),
          book_qty = v_book
      where id = r_line.id;
      v_threshold := public._count_line_threshold_pct(
        v_count.org_id, v_count.property_id, r_line.item_id);
      if r_line.counted_qty_1 = r_line.counted_qty_2 then
        v_final := r_line.counted_qty_1;
        v_var := v_final - v_book;
        v_within := v_var = 0
          or (v_book <> 0 and abs(v_var / v_book * 100) <= v_threshold);
        if not v_within then
          update public.stock_count_lines set
            final_qty = null, variance_qty = null, variance_pct = null,
            flag = 'recount',
            counted_qty_1 = null, counted_qty_2 = null,
            counted_by_1 = null, counted_by_2 = null,
            count_detail = '{}'::jsonb, count_detail_by = null,
            bottle_weight_g = null
          where id = r_line.id;
          v_recount := array_append(v_recount, r_line.id);
        else
          update public.stock_count_lines set
            final_qty = v_final, variance_qty = v_var,
            variance_pct = case when v_book <> 0
              then round(v_var / v_book * 100, 4) else null end,
            flag = 'ok'
          where id = r_line.id;
        end if;
      else
        update public.stock_count_lines set
          final_qty = null, variance_qty = null, variance_pct = null,
          flag = 'recount',
          counted_qty_1 = null, counted_qty_2 = null,
          counted_by_1 = null, counted_by_2 = null,
          count_detail = '{}'::jsonb, count_detail_by = null,
          bottle_weight_g = null
        where id = r_line.id;
        v_recount := array_append(v_recount, r_line.id);
      end if;
    end loop;

    if array_length(v_recount, 1) is not null then
      update public.stock_counts set status = 'recount' where id = p_count_id;
    else
      update public.stock_counts set status = 'submitted' where id = p_count_id;
    end if;
  else
    -- Vong 2 (sau dem lai): final = vong 2 neu co, khong thi vong 1;
    -- con lech vuot nguong hoac hai nguoi van khac nhau -> 'red'.
    for r_line in
      select * from public.stock_count_lines
      where count_id = p_count_id and flag = 'recount'
      for update
    loop
      -- Q299 (O-03): kiem ke CHU KY khong dong bang kho -> so so = so chup luc mo vong CONG bien dong
      -- da ghi so tu luc mo vong den luc nop (khong tinh dieu chinh cua chinh dot nay); monthly_full
      -- dong bang kho nen giu nguyen so chup. So chup goc luu o book_qty_open (khong cong lai lan nop sau).
      v_book := public._count_book_for_submit(
        v_count.id, v_count.kind, v_count.warehouse_id, v_count.created_at,
        r_line.item_id, coalesce(r_line.book_qty_open, r_line.book_qty, 0));
      update public.stock_count_lines
      set book_qty_open = coalesce(book_qty_open, book_qty),
          book_qty = v_book
      where id = r_line.id;
      v_threshold := public._count_line_threshold_pct(
        v_count.org_id, v_count.property_id, r_line.item_id);
      v_final := coalesce(r_line.counted_qty_2, r_line.counted_qty_1);
      v_var := v_final - v_book;
      v_within := v_var = 0
        or (v_book <> 0 and abs(v_var / v_book * 100) <= v_threshold);
      update public.stock_count_lines set
        final_qty = v_final, variance_qty = v_var,
        variance_pct = case when v_book <> 0
          then round(v_var / v_book * 100, 4) else null end,
        flag = case
          when r_line.counted_qty_1 is distinct from r_line.counted_qty_2
            then 'red'
          when not v_within then 'red'
          else 'ok'
        end
      where id = r_line.id;
      if r_line.counted_qty_1 is distinct from r_line.counted_qty_2
        or not v_within then
        v_red := array_append(v_red, r_line.id);
      end if;
    end loop;

    update public.stock_counts set status = 'submitted' where id = p_count_id;
  end if;

  return jsonb_build_object(
    'ok', true, 'id', p_count_id,
    'recount_line_ids', coalesce(to_jsonb(v_recount), '[]'::jsonb),
    'red_line_ids', coalesce(to_jsonb(v_red), '[]'::jsonb)
  );
end;
$function$;
