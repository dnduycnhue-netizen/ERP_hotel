import { ErrorState } from "@/components/common/error-state";
import { MobileSpiritWeigh } from "@/components/restaurant/mobile-spirit-weigh";
import { getSpiritToday, listBarWarehouses } from "@/features/spirit-weigh/queries";
import { vi } from "@/i18n/vi";

/** Cân rượu cuối ngày trên điện thoại cho bartender (Q310, M-08): mù, không thấy số sổ. */
export default async function MobileBarWeighPage({
  params,
  searchParams,
}: {
  params: Promise<{ p: string }>;
  searchParams: Promise<{ w?: string }>;
}) {
  const { p: propertyId } = await params;
  const { w } = await searchParams;

  const whRes = await listBarWarehouses(propertyId);
  if (!whRes.ok) return <ErrorState description={whRes.error} />;
  if (whRes.data.length === 0) {
    return <p className="rounded-lg border bg-card p-4 text-base">{vi.spiritWeigh.noWarehouse}</p>;
  }
  const warehouseId = whRes.data.find((x) => x.id === w)?.id ?? whRes.data[0].id;

  const todayRes = await getSpiritToday(propertyId, warehouseId);
  if (!todayRes.ok) return <ErrorState description={todayRes.error} />;

  return (
    <MobileSpiritWeigh
      key={`${warehouseId}-${todayRes.data.session?.status ?? "none"}`}
      propertyId={propertyId}
      warehouses={whRes.data}
      warehouseId={warehouseId}
      today={todayRes.data}
    />
  );
}
