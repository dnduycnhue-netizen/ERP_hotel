import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Điểm đáp khu Thu mua: yêu cầu mua nếu có quyền PR/PO/chợ/tạm ứng/dịch vụ,
 * không thì màn đầu tiên người dùng thật sự mở được (điểm NCC, rồi báo giá).
 */
export default async function ProcurementPage({
  params,
}: {
  params: Promise<{ property: string }>;
}) {
  const { property: propertyId } = await params;
  const supabase = await createClient();
  const { data } = await supabase.rpc("my_permissions", {
    p_property: propertyId,
  });
  const perms = new Set(data ?? []);
  const has = (...codes: string[]): boolean =>
    codes.some((code) => perms.has(code));
  const base = `/${propertyId}/procurement`;

  if (
    has(
      "pr.create",
      "pr.approve",
      "po.create",
      "po.view",
      "market.order.create",
      "advance.request",
      "advance.approve",
      "advance.disburse",
      "advance.settle",
      "service.contract.manage",
      "service.accept",
    )
  ) {
    redirect(`${base}/pr`);
  }
  if (perms.has("supplier.score.view")) redirect(`${base}/supplier-scores`);
  redirect(`${base}/quotes`);
}
