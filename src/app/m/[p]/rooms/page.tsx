import { ErrorState } from "@/components/common/error-state";
import { RoomStatusBoard } from "@/components/housekeeping/room-status-board";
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
  const res = await getRoomBoard(propertyId);
  if (!res.ok) {
    return <ErrorState description={res.error} />;
  }
  return (
    <div className="space-y-3">
      <h1 className="text-xl font-semibold">{vi.roomStatus.title}</h1>
      <RoomStatusBoard board={res.data} />
    </div>
  );
}
