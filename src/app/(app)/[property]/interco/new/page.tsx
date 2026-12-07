import { ErrorState } from "@/components/common/error-state";
import { IntercoForm } from "@/components/interco/interco-form";
import { PageHeader } from "@/components/shell/page-header";
import { getIntercoDestinations } from "@/features/interco/queries";
import { listWarehouses } from "@/features/master/queries";
import { vi } from "@/i18n/vi";
import { getUomNames } from "@/lib/uom/server";

/** Lập phiếu điều chuyển liên khách sạn (Q359). Quyền interco.send kiểm trong Postgres. */
export default async function IntercoNewPage({ params }: { params: Promise<{ property: string }> }) {
  const { property: propertyId } = await params;
  const [dest, warehouses, uomNames] = await Promise.all([getIntercoDestinations(propertyId), listWarehouses(propertyId), getUomNames()]);
  if (!dest.ok) return <ErrorState description={dest.error} />;
  const source = warehouses.filter((w) => w.kind === "main" || w.kind === "outlet").map((w) => ({ id: w.id, name: w.name }));
  return (
    <div className="space-y-4">
      <PageHeader title={vi.interco.newTitle} description={vi.interco.newDescription} />
      <IntercoForm propertyId={propertyId} warehouses={source} destinations={dest.data.properties} uomNames={uomNames} />
    </div>
  );
}
