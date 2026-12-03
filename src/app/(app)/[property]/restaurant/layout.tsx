import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { RestaurantNav } from "@/components/restaurant/restaurant-nav";
import { ModuleDisabled } from "@/components/common/module-disabled";
import { getPropertyModules } from "@/lib/modules/server";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";

/**
 * Khu Nhà hàng (M06): món ăn, bếp, bán hàng, buffet, đặt tiệc.
 * Chặn người không có quyền nhà hàng nào ở tầng layout (RPC từng màn
 * hình kiểm tra lại quyền riêng của nó).
 */
export default async function RestaurantLayout({
  children,
  params,
}: Readonly<{
  children: ReactNode;
  params: Promise<{ property: string }>;
}>) {
  const { property: propertyId } = await params;
  const supabase = await createClient();
  const modules = await getPropertyModules(supabase, propertyId);
  if (!modules.restaurant) {
    return <ModuleDisabled name={vi.admin.modules.restaurant} />;
  }

  const { data: myPerms } = await supabase.rpc("my_permissions", {
    p_property: propertyId,
  });

  const perms = new Set(myPerms ?? []);
  const canAccess =
    perms.has("restaurant.view") ||
    perms.has("restaurant.dish.manage") ||
    perms.has("restaurant.sale.record") ||
    perms.has("restaurant.buffet.manage") ||
    perms.has("restaurant.banquet.manage") ||
    // Q310: người chỉ xem kết quả cân rượu vẫn vào được khu Nhà hàng.
    perms.has("spirit.weigh.review") ||
    // Q324: người chỉ xem kết quả kiểm kê Key Items vẫn vào được khu Nhà hàng.
    perms.has("keycount.review") ||
    // Q334: người chỉ xem AvT hằng ngày vẫn vào được khu Nhà hàng.
    perms.has("avt.view") ||
    // Q336/Q337: người chỉ xem báo cáo F&B vẫn vào được khu Nhà hàng.
    perms.has("report.view.rpt_fnb_revenue") ||
    // Q314: người chỉ ghi/duyệt món tặng vẫn vào được khu Nhà hàng.
    perms.has("restaurant.comp.request") ||
    perms.has("restaurant.comp.approve");

  if (!canAccess) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <RestaurantNav propertyId={propertyId} />
      {children}
    </div>
  );
}
