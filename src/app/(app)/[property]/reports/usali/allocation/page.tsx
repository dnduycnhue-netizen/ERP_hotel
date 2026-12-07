import Link from "next/link";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { UsaliAllocationEditor } from "@/components/report/usali-allocation-editor";
import { PageHeader } from "@/components/shell/page-header";
import { getUsaliAllocations } from "@/features/usali/queries";
import { vi } from "@/i18n/vi";

/** Quy tắc phân bổ chi phí chung (Q347): xem (report.view.rpt_opex) / đặt (usali.allocation.manage), kiểm trong Postgres. */
export default async function UsaliAllocationPage({ params }: { params: Promise<{ property: string }> }) {
  const { property: propertyId } = await params;
  const res = await getUsaliAllocations(propertyId);
  if (!res.ok) return <ErrorState description={res.error} />;
  const { editable, departments, sources } = res.data;

  return (
    <div className="space-y-4">
      <PageHeader title={vi.usali.allocTitle} description={vi.usali.allocDescription} />
      <Link className="text-sm underline" href={`/${propertyId}/reports/usali`}>
        {vi.usali.allocBack}
      </Link>
      {departments.length === 0 ? <EmptyState description={vi.usali.allocNoDepartments} /> : null}
      {departments.length > 0 && sources.length === 0 ? <EmptyState description={vi.usali.allocEmpty} /> : null}
      {sources.map((s) => (
        <UsaliAllocationEditor
          key={s.source_department}
          propertyId={propertyId}
          source={s}
          departments={departments}
          editable={editable}
        />
      ))}
      {editable && departments.length > 0 ? (
        <section className="space-y-2">
          <h2 className="text-base font-semibold">{vi.usali.allocNew}</h2>
          <UsaliAllocationEditor
            propertyId={propertyId}
            source={null}
            departments={departments}
            editable
            usedSources={sources.map((s) => s.source_department)}
          />
        </section>
      ) : null}
    </div>
  );
}
