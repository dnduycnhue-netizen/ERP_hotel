import { ErrorState } from "@/components/common/error-state";
import { MaintenanceBoard } from "@/components/maintenance/maintenance-board";
import { listAssignees, listMaintenance, listRoomOptions } from "@/features/maintenance/queries";
import { vi } from "@/i18n/vi";

/** Báo sự cố sửa chữa trên điện thoại (Q320): cùng thành phần với desktop, không link chi tiết. */
export default async function MobileMaintenancePage({
  params,
}: {
  params: Promise<{ p: string }>;
}) {
  const { p: propertyId } = await params;
  const [res, rooms, assignees] = await Promise.all([
    listMaintenance(propertyId),
    listRoomOptions(propertyId),
    listAssignees(propertyId),
  ]);
  if (!res.ok) return <ErrorState description={res.error} />;
  return (
    <div className="space-y-3">
      <h1 className="text-xl font-semibold">{vi.maintenance.mobileTitle}</h1>
      <MaintenanceBoard
        propertyId={propertyId}
        tickets={res.data}
        rooms={rooms}
        assignees={assignees}
        detailBase={null}
      />
    </div>
  );
}
