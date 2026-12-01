import Link from "next/link";
import { notFound } from "next/navigation";
import { ErrorState } from "@/components/common/error-state";
import { PageHeader } from "@/components/shell/page-header";
import { MaintenanceBoard } from "@/components/maintenance/maintenance-board";
import { getMaintenance, listAssignees } from "@/features/maintenance/queries";
import type { MaintTicket } from "@/features/maintenance/types";
import { vi } from "@/i18n/vi";

const when = (iso: string): string =>
  new Date(iso).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });

/** Chi tiết phiếu sửa chữa (Q320): thông tin, kết quả và lịch sử (thao tác ở trang danh sách). */
export default async function MaintenanceDetailPage({
  params,
}: {
  params: Promise<{ property: string; ticketId: string }>;
}) {
  const { property: propertyId, ticketId } = await params;
  const res = await getMaintenance(ticketId);
  if (!res.ok) {
    if (res.error === vi.maintenance.detail.notFound) notFound();
    return <ErrorState description={res.error} />;
  }
  const t = res.data;
  const assignees = await listAssignees(propertyId);
  // Một dòng tóm tắt để dùng lại các nút thao tác của danh sách (quyền/trạng thái kiểm trong RPC).
  const summary: MaintTicket = {
    id: t.id,
    docNo: t.docNo,
    title: t.title,
    priority: t.priority,
    status: t.status,
    location: t.location,
    locationKind: "area",
    roomStatus: t.roomStatus,
    reportedByName: t.reportedByName,
    reportedAt: t.reportedAt,
    assignedToName: t.assignedToName,
    mineReported: t.mineReported,
    mineAssigned: t.mineAssigned,
  };
  const D = vi.maintenance.detail;
  const rows: Array<[string, string]> = [
    [D.reportedBy, t.reportedByName ?? D.none],
    [D.reportedAt, when(t.reportedAt)],
    [D.assignedTo, t.assignedToName ?? D.none],
    [D.doneBy, t.doneByName ?? D.none],
  ];
  if (t.roomStatus) {
    rows.push([D.roomStatus, vi.roomStatus.status[t.roomStatus as keyof typeof vi.roomStatus.status] ?? t.roomStatus]);
  }
  return (
    <div className="flex flex-col gap-4">
      <Link href={`/${propertyId}/engineering/maintenance`} className="text-sm text-muted-foreground hover:underline">
        ← {D.back}
      </Link>
      <PageHeader
        title={`${t.docNo} · ${t.title}`}
        description={`${t.location} · ${vi.maintenance.priority[t.priority]} · ${vi.maintenance.status[t.status]}`}
      />
      {t.description ? <p className="rounded-lg border bg-card p-4 text-sm">{t.description}</p> : null}
      <dl className="grid grid-cols-2 gap-x-6 gap-y-2 rounded-lg border bg-card p-4 text-sm sm:grid-cols-3">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      <section className="space-y-2">
        <h2 className="text-base font-semibold">{D.actions}</h2>
        <MaintenanceBoard
          propertyId={propertyId}
          tickets={[summary]}
          rooms={[]}
          assignees={assignees}
          detailBase={null}
          compact
        />
      </section>
      {t.resolutionNote ? (
        <p className="rounded-lg border bg-card p-4 text-sm">
          <span className="font-medium">{D.resolution}:</span> {t.resolutionNote}
        </p>
      ) : null}
      {t.cancelReason ? (
        <p className="rounded-lg border bg-card p-4 text-sm">
          <span className="font-medium">{D.cancelReason}:</span> {t.cancelReason}
        </p>
      ) : null}
      <section className="space-y-2">
        <h2 className="text-base font-semibold">{D.events}</h2>
        {t.events.length === 0 ? (
          <p className="text-sm text-muted-foreground">{D.eventEmpty}</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {t.events.map((e) => (
              <li key={`${e.at}-${e.to}`}>
                {when(e.at)} · {e.from ? `${vi.maintenance.status[e.from]} → ` : ""}
                {vi.maintenance.status[e.to]} · {e.byName ?? "—"}
                {e.note ? ` · ${e.note}` : ""}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
