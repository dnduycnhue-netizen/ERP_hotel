import { notFound } from "next/navigation";
import { ErrorState } from "@/components/common/error-state";
import { KeyCountScreen } from "@/components/restaurant/key-count-shell";
import { getKeyCountToday, listOutletWarehouses } from "@/features/keyitem-count/queries";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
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

  // Không có `keycount.perform` (vd thủ kho/lễ tân gõ thẳng URL): 404 chung
  // như các khu khác, không lộ tên quyền (NEW-03 — trước đây lỗi RPC hiện
  // nguyên văn "Bạn chưa được cấp quyền keycount.perform...").
  const supabase = await createClient();
  const { data: myPerms } = await supabase.rpc("my_permissions", {
    p_property: propertyId,
  });
  if (!(myPerms ?? []).includes("keycount.perform")) {
    notFound();
  }

  const whRes = await listOutletWarehouses(propertyId);
  if (!whRes.ok) return <ErrorState description={whRes.error} />;
  if (whRes.data.length === 0) {
    return <p className="rounded-lg border bg-card p-4 text-base">{vi.keyCount.noWarehouse}</p>;
  }
  const warehouseId = whRes.data.find((x) => x.id === w)?.id ?? whRes.data[0].id;

  const [todayRes, uomNames] = await Promise.all([getKeyCountToday(propertyId, warehouseId), getUomNames()]);
  if (!todayRes.ok) return <ErrorState description={todayRes.error} />;

  return (
    <KeyCountScreen
      propertyId={propertyId}
      warehouses={whRes.data}
      warehouseId={warehouseId}
      today={todayRes.data}
      uomNames={uomNames}
    />
  );
}
