import { ErrorState } from "@/components/common/error-state";
import { RoomStatusBoard } from "@/components/housekeeping/room-status-board";
import { PageHeader } from "@/components/shell/page-header";
import { getRoomBoard } from "@/features/room-status/queries";
import { vi } from "@/i18n/vi";
import { createClient, getAuthenticatedUserId } from "@/lib/supabase/server";

/**
 * Id các phòng đang Sạch do chính người xem đặt (RS-01/SoD): RPC bảng phòng
 * chỉ trả tên người đặt (`status_by_name`), không trả id nên trang đọc
 * thẳng cột `hk_status_by` để so đúng người (không so tên).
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

/**
 * Bảng trạng thái phòng (Q308, M-09) cho văn phòng buồng phòng, lễ tân và quản lý.
 * Quyền và nút hợp lệ do RPC `room_status_board` tính (`next`), UI không tự suy ra.
 */
export default async function RoomStatusPage({
  params,
}: {
  params: Promise<{ property: string }>;
}) {
  const { property: propertyId } = await params;
  const res = await getRoomBoard(propertyId);
  if (!res.ok) {
    return <ErrorState description={res.error} />;
  }
  const supabase = await createClient();
  const cleanedByMe = await getCleanedByMe(supabase, propertyId);
  return (
    <div className="space-y-4">
      <PageHeader
        title={vi.roomStatus.title}
        description={vi.roomStatus.description}
      />
      <RoomStatusBoard board={res.data} cleanedByMe={cleanedByMe} />
    </div>
  );
}
