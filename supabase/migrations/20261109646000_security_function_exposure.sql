-- QA P4 (SEC-01..05): thu hep be mat RPC lo ra PostgREST.
--  SEC-01 report_build_daily: khong kiem quyen nhung tra bao cao ngay cua khach san bat ky.
--  SEC-02 _restaurant_foodcost_list / _restaurant_expand_recipe / _minibar_price_at: ham tro giup SECURITY DEFINER lo gia von, cong thuc, bang gia.
--  SEC-03 ham cron/bao tri (pg_cron chay bang postgres): moi nguoi dang nhap deu goi duoc.
--  SEC-04 user_has_perm(user bat ky, ...): do quyen nguoi khac.
--  SEC-05 pgtap nam trong schema public tren production: hang tram ham hien qua /rpc cho anon.
-- Chi THU HOI quyen execute. Khong doi than ham, khong doi du lieu. Chu so huu (postgres) va service_role van goi duoc.
-- Giu nguyen: _breakdown_can_see, _production_can_see (RLS policy goi bang quyen nguoi dung),
--             _check_price_agreement_overlap (ham trigger loai invoker goi),
--             report_refresh_stock_card_mv (RPC nguoi dung, da kiem report.view.rpt_stock_card).

do $$
declare
  r record;
begin
  for r in
    select p.oid::regprocedure as sig
      from pg_proc p
     where p.pronamespace = 'public'::regnamespace
       and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
       and (
         p.proname in (
           'report_build_daily',
           'user_has_perm',
           'notification_build_daily_all', 'notification_dispatch_pending', 'notification_reconcile_sending',
           'notification_send_digest', 'notification_send_digest_all', 'notification_worker',
           'minibar_reconcile_all', 'advance_overdue_maintenance', 'service_maintenance',
           'temp_code_maintenance', 'ops_alerts_scan_all'
         )
         or (
           p.proname like '\_%'
           and p.proname not in ('_breakdown_can_see', '_production_can_see', '_check_price_agreement_overlap')
         )
       )
  loop
    execute format('revoke all on function %s from public, anon, authenticated', r.sig);
    execute format('grant execute on function %s to service_role', r.sig);
  end loop;
end $$;

-- SEC-05: dua pgtap ve schema extensions nhu moi truong dev (cac test da dung `create extension ... with schema extensions`).
do $$
begin
  if exists (
    select 1 from pg_extension e join pg_namespace n on n.oid = e.extnamespace
     where e.extname = 'pgtap' and n.nspname = 'public'
  ) then
    alter extension pgtap set schema extensions;
  end if;
end $$;
