import { ErrorState } from "@/components/common/error-state";
import { MaintenanceBoard } from "@/components/maintenance/maintenance-board";
import { PageHeader } from "@/components/shell/page-header";
import { listAssignees, listMaintenance, listRoomOptions } from "@/features/maintenance/queries";
import { vi } from "@/i18n/vi";

/** Phiếu sửa chữa (Q320): báo sự cố, nhận việc, hoàn thành, đóng. Quyền/SoD do RPC kiểm; nút bọc `useCan`. */
export default async function MaintenancePage({
  params,
}: {
  params: Promise<{ property: string }>;
}) {
  const { property: propertyId } = await params;
  const [res, rooms, assignees] = await Promise.all([
    listMaintenance(propertyId),
    listRoomOptions(propertyId),
    listAssignees(propertyId),
  ]);
  if (!res.ok) return <ErrorState description={res.error} />;
  return (
    <div className="space-y-4">
      <PageHeader title={vi.maintenance.title} description={vi.maintenance.description} />
      <MaintenanceBoard
        propertyId={propertyId}
        tickets={res.data}
        rooms={rooms}
        assignees={assignees}
        detailBase={`/${propertyId}/engineering/maintenance`}
      />
    </div>
  );
}
