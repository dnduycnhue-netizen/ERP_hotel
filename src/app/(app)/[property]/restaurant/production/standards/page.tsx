import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { ProductionStandardEditor } from "@/components/restaurant/production-standard-editor";
import { PageHeader } from "@/components/shell/page-header";
import { getProductionItems, getProductionStandards } from "@/features/production/queries";
import { vi } from "@/i18n/vi";
import { getUomNames } from "@/lib/uom/server";

/** Định mức lô (Q341): xem/đặt số lượng nguyên liệu cho 1 đơn vị thành phẩm. Người lập phiếu không vào được (RPC từ chối). */
export default async function ProductionStandardsPage({ params }: { params: Promise<{ property: string }> }) {
  const { property: propertyId } = await params;
  const [stdRes, itemsRes, uomNames] = await Promise.all([
    getProductionStandards(propertyId),
    getProductionItems(propertyId),
    getUomNames(),
  ]);
  if (!stdRes.ok) return <ErrorState description={stdRes.error} />;
  if (!itemsRes.ok) return <ErrorState description={itemsRes.error} />;
  const { editable, outputs } = stdRes.data;

  return (
    <div className="space-y-4">
      <PageHeader title={vi.production.standardsTitle} description={vi.production.standardsDescription} />
      {outputs.length === 0 ? <EmptyState description={vi.production.standardsEmpty} /> : null}
      {outputs.map((o) => (
        <ProductionStandardEditor
          key={`${o.output_item_id}-${o.tolerance_pct}-${o.inputs.map((i) => i.qty_per_unit).join(",")}`}
          propertyId={propertyId}
          output={o}
          items={itemsRes.data}
          uomNames={uomNames}
          editable={editable}
        />
      ))}
      {editable ? (
        <section className="space-y-2">
          <h2 className="text-base font-semibold">{vi.production.standardNew}</h2>
          <ProductionStandardEditor propertyId={propertyId} output={null} items={itemsRes.data} uomNames={uomNames} editable />
        </section>
      ) : null}
    </div>
  );
}
