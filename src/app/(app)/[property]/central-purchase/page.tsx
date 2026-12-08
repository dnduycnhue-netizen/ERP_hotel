import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { CentralPurchaseForm } from "@/components/central-purchase/central-purchase-form";
import { PageHeader } from "@/components/shell/page-header";
import { getCentralPending } from "@/features/central-purchase/queries";
import { listSuppliers } from "@/features/master/queries";
import { vi } from "@/i18n/vi";
import { getUomNames } from "@/lib/uom/server";

/** Thu mua tập trung (Q361): gom nhu cầu đã duyệt của nhiều khách sạn, tạo đơn mua nháp cho từng khách sạn. */
export default async function CentralPurchasePage({ params }: { params: Promise<{ property: string }> }) {
  const { property: propertyId } = await params;
  const [res, suppliers, uomNames] = await Promise.all([
    getCentralPending(propertyId),
    listSuppliers({ propertyId, status: "active" }),
    getUomNames(),
  ]);
  return (
    <div className="space-y-4">
      <PageHeader title={vi.central.title} description={vi.central.description} />
      {!res.ok ? (
        <ErrorState description={res.error} />
      ) : res.data.lines.length === 0 ? (
        <EmptyState description={vi.central.empty} />
      ) : (
        <CentralPurchaseForm
          propertyId={propertyId}
          lines={res.data.lines}
          suppliers={suppliers.map((s) => ({ id: s.id, name: s.name }))}
          uomNames={uomNames}
        />
      )}
      <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
        <li>{vi.central.note1}</li>
        <li>{vi.central.note2}</li>
      </ul>
    </div>
  );
}
