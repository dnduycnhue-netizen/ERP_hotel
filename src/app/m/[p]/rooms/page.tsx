import { ErrorState } from "@/components/common/error-state";
import { RoomStatusBoard } from "@/components/housekeeping/room-status-board";
import { getMyRooms } from "@/features/hk-assign/queries";
import { getRoomBoard } from "@/features/room-status/queries";
import { vi } from "@/i18n/vi";
import { getPropertyModules } from "@/lib/modules/server";
import { createClient } from "@/lib/supabase/server";
import { ModuleDisabled } from "@/components/common/module-disabled";

/** Bảng phòng trên điện thoại cho nhân viên buồng (Q308): bấm nút bước kế của từng phòng. */
export default async function MobileRoomsPage({
  params,
}: {
  params: Promise<{ p: string }>;
}) {
  const { p: propertyId } = await params;
  const supabase = await createClient();
  const modules = await getPropertyModules(supabase, propertyId);
  if (!modules.hk_frontdesk) {
    return <ModuleDisabled name={vi.admin.modules.hkFrontdesk} />;
  }
  const [res, mine] = await Promise.all([getRoomBoard(propertyId), getMyRooms(propertyId)]);
  if (!res.ok) {
    return <ErrorState description={res.error} />;
  }
  return (
    <div className="space-y-3">
      <h1 className="text-xl font-semibold">{vi.roomStatus.title}</h1>
      {mine.ok ? (
        <section className="space-y-2 rounded-xl border bg-card p-4">
          <h2 className="text-base font-semibold">{vi.hkAssign.myRoomsTitle}</h2>
          {mine.data.rooms.length === 0 ? (
            <p className="text-base text-muted-foreground">{vi.hkAssign.myRoomsEmpty}</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {mine.data.rooms.map((r) => (
                <li key={r.room_id} className="rounded-lg border px-3 py-2 text-base">
                  <span className="font-medium">{r.room_no}</span> ·{" "}
                  {vi.roomStatus.status[r.status as keyof typeof vi.roomStatus.status] ?? r.status}
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
      <RoomStatusBoard board={res.data} />
    </div>
  );
}
