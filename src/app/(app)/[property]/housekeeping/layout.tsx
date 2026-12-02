import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { ModuleDisabled } from "@/components/common/module-disabled";
import { getPropertyModules } from "@/lib/modules/server";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";

/**
 * Khu buồng phòng — minibar văn phòng (T-035) + tiêu chuẩn phòng và
 * ca xe đẩy (C7). Chặn người không có quyền buồng phòng nào ở tầng
 * layout; từng màn tự kiểm quyền chi tiết của mình.
 */
export default async function HousekeepingLayout({
  children,
  params,
}: Readonly<{
  children: ReactNode;
  params: Promise<{ property: string }>;
}>) {
  const { property: propertyId } = await params;
  const supabase = await createClient();
  const modules = await getPropertyModules(supabase, propertyId);
  if (!modules.hk_frontdesk) {
    return <ModuleDisabled name={vi.admin.modules.hkFrontdesk} />;
  }

  const { data: myPerms } = await supabase.rpc("my_permissions", {
    p_property: propertyId,
  });

  const perms = new Set(myPerms ?? []);
  const canAccess =
    perms.has("minibar.check") ||
    perms.has("minibar.refill") ||
    perms.has("minibar.price.manage") ||
    perms.has("minibar.reconcile") ||
    perms.has("report.view.rpt_minibar") ||
    perms.has("hk.standard.manage") ||
    perms.has("hk.trolley.operate") ||
    // Q308: người chỉ được xem/cập nhật trạng thái phòng (lễ tân, quản lý) vẫn vào được khu này.
    perms.has("room.status.view") ||
    // Q322: đồ vải giặt.
    perms.has("linen.send") ||
    perms.has("linen.receive") ||
    perms.has("linen.manage") ||
    perms.has("linen.view") ||
    perms.has("linen.count") ||
    perms.has("linen.par.manage") ||
    // Q328: phân phòng buồng phòng + đối soát.
    perms.has("hk.assign.manage") ||
    perms.has("hk.assign.view");

  if (!canAccess) {
    notFound();
  }

  return <div className="space-y-6">{children}</div>;
}
