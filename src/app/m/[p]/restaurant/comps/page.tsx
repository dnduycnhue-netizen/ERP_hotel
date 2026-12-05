import { connection } from "next/server";
import { CompsBoard } from "@/components/restaurant/comps-board";
import { ErrorState } from "@/components/common/error-state";
import { listCompRecipes, listComps } from "@/features/comp/queries";
import { vi } from "@/i18n/vi";

/** Tặng món trên điện thoại (Q314): cùng thành phần với desktop, cột hẹp. */
export default async function MobileCompsPage({
  params,
}: {
  params: Promise<{ p: string }>;
}) {
  // Buộc render theo request (Q202/COMP-01): như trang văn phòng — không có
  // dòng này, `router.refresh()` sau thao tác không tải lại danh sách.
  await connection();
  const { p: propertyId } = await params;
  const [listRes, recipesRes] = await Promise.all([
    listComps(propertyId, null, null),
    listCompRecipes(propertyId),
  ]);
  if (!listRes.ok) return <ErrorState description={listRes.error} />;
  return (
    <div className="space-y-3">
      <div>
        <h1 className="text-xl font-semibold">{vi.comps.title}</h1>
        <p className="mt-1 text-base text-muted-foreground">{vi.comps.mobileHint}</p>
      </div>
      <CompsBoard
        propertyId={propertyId}
        list={listRes.data}
        recipes={recipesRes.ok ? recipesRes.data : []}
      />
    </div>
  );
}
