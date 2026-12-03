import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ErrorState } from "@/components/common/error-state";
import { RoomStatusBoard } from "@/components/housekeeping/room-status-board";
import { getMyRooms } from "@/features/hk-assign/queries";
import { getRoomBoard } from "@/features/room-status/queries";
import { vi } from "@/i18n/vi";
import { getPropertyModules } from "@/lib/modules/server";
import { createClient, getAuthenticatedUserId } from "@/lib/supabase/server";
import { ModuleDisabled } from "@/components/common/module-disabled";

/**
 * Id các phòng đang Sạch do chính người xem đặt (RS-01/SoD) — xem trang
 * văn phòng: RPC bảng phòng chỉ trả tên người đặt, không trả id.
 */
async function getCleanedByMe(
  supabase: Awaited<ReturnType<typeof createClient>>,
  propertyId: string,
): Promise<ReadonlySet<string>> {
  const userId = await getAuthenticatedUserId(supabase);
  if (!userId) return new Set<string>();
  const { data } = await supabase
    .from("rooms")
    .select("id")
    .eq("property_id", propertyId)
    .eq("hk_status", "clean")
    .eq("hk_status_by", userId);
  return new Set((data ?? []).map((r) => r.id));
}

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
  const [res, mine, myPerms] = await Promise.all([
    getRoomBoard(propertyId),
    getMyRooms(propertyId),
    supabase.rpc("my_permissions", { p_property: propertyId }),
  ]);
  if (!res.ok) {
    // Không có quyền xem bảng phòng: 404 như các khu khác, không lộ tên quyền.
    if (!(myPerms.data ?? []).includes("room.status.view")) notFound();
    return <ErrorState description={res.error} />;
  }
  const canCountLinen = (myPerms.data ?? []).includes("linen.count");
  const cleanedByMe = await getCleanedByMe(supabase, propertyId);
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
      {canCountLinen ? (
        <Link
          href={`/m/${propertyId}/linen-count`}
          className="flex min-h-14 items-center justify-between gap-2 rounded-xl border bg-card p-4 text-base font-medium hover:bg-muted"
        >
          <span>{vi.linenStock.countTitle}</span>
          <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        </Link>
      ) : null}
      <RoomStatusBoard board={res.data} cleanedByMe={cleanedByMe} />
    </div>
  );
}
