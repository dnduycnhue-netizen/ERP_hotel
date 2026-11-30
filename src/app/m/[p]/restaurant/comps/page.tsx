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
