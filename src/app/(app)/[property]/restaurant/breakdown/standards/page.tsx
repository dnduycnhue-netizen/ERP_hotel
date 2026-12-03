import { ErrorState } from "@/components/common/error-state";
import { EmptyState } from "@/components/common/empty-state";
import { BreakdownStandardEditor } from "@/components/restaurant/breakdown-standard-editor";
import { PageHeader } from "@/components/shell/page-header";
import { getBreakdownItems, getBreakdownStandards } from "@/features/breakdown/queries";
import { vi } from "@/i18n/vi";
import { getUomNames } from "@/lib/uom/server";

/** Chuẩn yield (Q339): xem/đặt tỷ lệ thành phẩm chuẩn. Người lập biên bản không vào được (RPC từ chối). */
export default async function BreakdownStandardsPage({ params }: { params: Promise<{ property: string }> }) {
  const { property: propertyId } = await params;
  const [stdRes, itemsRes, uomNames] = await Promise.all([
    getBreakdownStandards(propertyId),
    getBreakdownItems(propertyId),
    getUomNames(),
  ]);
  if (!stdRes.ok) return <ErrorState description={stdRes.error} />;
  if (!itemsRes.ok) return <ErrorState description={itemsRes.error} />;
  const { editable, raws } = stdRes.data;

  return (
    <div className="space-y-4">
      <PageHeader title={vi.breakdown.standardsTitle} description={vi.breakdown.standardsDescription} />
      {raws.length === 0 ? <EmptyState description={vi.breakdown.standardsEmpty} /> : null}
      {raws.map((r) => (
        <BreakdownStandardEditor
          key={`${r.raw_item_id}-${r.total_yield_pct}-${r.tolerance_pct}`}
          propertyId={propertyId}
          raw={r}
          items={itemsRes.data}
          uomNames={uomNames}
          editable={editable}
        />
      ))}
      {editable ? (
        <section className="space-y-2">
          <h2 className="text-base font-semibold">{vi.breakdown.standardNew}</h2>
          <BreakdownStandardEditor propertyId={propertyId} raw={null} items={itemsRes.data} uomNames={uomNames} editable />
        </section>
      ) : null}
    </div>
  );
}
