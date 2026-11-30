-- Q309 (30/11/2026, Duy duyet theo bao cao Muse RS-01): vai tro gop sm_housekeeping khong con
-- quyen dat/go phong Hong (room.status.oos). Giu room.status.view/update/inspect (kiem phong co SoD
-- SOD_ROOM_INSPECT). Chi giam sat (hk_supervisor), ky thuat, GM va sm_manager dat/go Hong.
delete from public.role_permissions rp
using public.roles r
where rp.role_id = r.id
  and r.code = 'sm_housekeeping'
  and rp.permission_code = 'room.status.oos';
