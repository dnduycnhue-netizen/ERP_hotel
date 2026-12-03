import { ErrorState } from "@/components/common/error-state";
import { KeyCountShell } from "@/components/restaurant/key-count-shell";
import { MobileKeyItemCount } from "@/components/restaurant/mobile-keyitem-count";
import { getKeyCountToday, listOutletWarehouses } from "@/features/keyitem-count/queries";
import { vi } from "@/i18n/vi";
import { getUomNames } from "@/lib/uom/server";

/** Kiểm kê Key Items cuối ngày trên điện thoại (Q324): đếm mù, không thấy số sổ/lý thuyết/lệch. */
export default async function MobileKeyCountPage({
  params,
  searchParams,
}: {
  params: Promise<{ p: string }>;
  searchParams: Promise<{ w?: string }>;
}) {
  const { p: propertyId } = await params;
  const { w } = await searchParams;

  const whRes = await listOutletWarehouses(propertyId);
  if (!whRes.ok) return <ErrorState description={whRes.error} />;
  if (whRes.data.length === 0) {
    return <p className="rounded-lg border bg-card p-4 text-base">{vi.keyCount.noWarehouse}</p>;
  }
  const warehouseId = whRes.data.find((x) => x.id === w)?.id ?? whRes.data[0].id;

  const [todayRes, uomNames] = await Promise.all([getKeyCountToday(propertyId, warehouseId), getUomNames()]);
  if (!todayRes.ok) return <ErrorState description={todayRes.error} />;

  return (
    <KeyCountShell>
      {(onNotice) => (
        <MobileKeyItemCount
          key={`${warehouseId}-${todayRes.data.session?.status ?? "none"}`}
          propertyId={propertyId}
          warehouses={whRes.data}
          warehouseId={warehouseId}
          today={todayRes.data}
          uomNames={uomNames}
          onNotice={onNotice}
        />
      )}
    </KeyCountShell>
  );
}
