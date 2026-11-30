import { ErrorState } from "@/components/common/error-state";
import { RoomStatusBoard } from "@/components/housekeeping/room-status-board";
import { PageHeader } from "@/components/shell/page-header";
import { getRoomBoard } from "@/features/room-status/queries";
import { vi } from "@/i18n/vi";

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
  return (
    <div className="space-y-4">
      <PageHeader
        title={vi.roomStatus.title}
        description={vi.roomStatus.description}
      />
      <RoomStatusBoard board={res.data} />
    </div>
  );
}
