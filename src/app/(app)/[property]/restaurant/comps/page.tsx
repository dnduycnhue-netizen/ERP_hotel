import { connection } from "next/server";
import { CompsBoard } from "@/components/restaurant/comps-board";
import { ErrorState } from "@/components/common/error-state";
import { PageHeader } from "@/components/shell/page-header";
import { listCompRecipes, listComps } from "@/features/comp/queries";
import { vi } from "@/i18n/vi";

/** Tặng món có duyệt (Q314): danh sách, ghi và duyệt. Quyền/SoD do RPC kiểm; nút bọc `useCan` ở client. */
export default async function CompsPage({
  params,
}: {
  params: Promise<{ property: string }>;
}) {
  // Buộc render theo request (Q202/COMP-01): không có dòng này, Next 16
  // Cache Components phục vụ bản đã lưu của trang, `router.refresh()` sau
  // ghi/duyệt/từ chối/hủy không tải lại danh sách — phải tải lại trang mới thấy.
  await connection();
  const { property: propertyId } = await params;
  const [listRes, recipesRes] = await Promise.all([
    listComps(propertyId, null, null),
    listCompRecipes(propertyId),
  ]);
  if (!listRes.ok) return <ErrorState description={listRes.error} />;
  return (
    <div className="space-y-4">
      <PageHeader title={vi.comps.title} description={vi.comps.description} />
      <CompsBoard
        propertyId={propertyId}
        list={listRes.data}
        recipes={recipesRes.ok ? recipesRes.data : []}
      />
    </div>
  );
}
