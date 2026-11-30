import { ErrorState } from "@/components/common/error-state";
import { MeterBoard } from "@/components/meters/meter-board";
import { MeterUsageTable } from "@/components/meters/meter-usage-table";
import { PageHeader } from "@/components/shell/page-header";
import { getMeterUsage, listMeters } from "@/features/meter/queries";
import { vi } from "@/i18n/vi";

/** Chỉ số điện – nước (Q316): ghi chỉ số, quản lý đồng hồ và xem tiêu thụ. Quyền do RPC kiểm; nút bọc `useCan`. */
export default async function MetersPage({
  params,
}: {
  params: Promise<{ property: string }>;
}) {
  const { property: propertyId } = await params;
  const [metersRes, usageRes] = await Promise.all([listMeters(propertyId), getMeterUsage(propertyId)]);
  if (!metersRes.ok) return <ErrorState description={metersRes.error} />;
  return (
    <div className="space-y-6">
      <PageHeader title={vi.meters.title} description={vi.meters.description} />
      <MeterBoard propertyId={propertyId} meters={metersRes.data} />
      {usageRes.ok ? (
        <section className="space-y-3">
          <h2 className="text-base font-semibold">{vi.meters.usage.title}</h2>
          <MeterUsageTable meters={usageRes.data} />
        </section>
      ) : null}
    </div>
  );
}
