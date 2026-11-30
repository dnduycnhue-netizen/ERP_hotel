import { ErrorState } from "@/components/common/error-state";
import { MeterBoard } from "@/components/meters/meter-board";
import { listMeters } from "@/features/meter/queries";
import { vi } from "@/i18n/vi";

/** Ghi chỉ số đồng hồ trên điện thoại cho kỹ thuật (Q316): mỗi sáng và mỗi tối. */
export default async function MobileMetersPage({
  params,
}: {
  params: Promise<{ p: string }>;
}) {
  const { p: propertyId } = await params;
  const res = await listMeters(propertyId);
  if (!res.ok) return <ErrorState description={res.error} />;
  return (
    <div className="space-y-3">
      <div>
        <h1 className="text-xl font-semibold">{vi.meters.mobileTitle}</h1>
        <p className="mt-1 text-base text-muted-foreground">{vi.meters.mobileHint}</p>
      </div>
      <MeterBoard propertyId={propertyId} meters={res.data} />
    </div>
  );
}
