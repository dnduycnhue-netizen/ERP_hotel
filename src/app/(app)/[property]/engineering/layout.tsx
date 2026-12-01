import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Khu Kỹ thuật (Q316): chặn người không có quyền đồng hồ nào ở tầng layout; RPC từng màn kiểm lại quyền riêng. */
export default async function EngineeringLayout({
  children,
  params,
}: Readonly<{
  children: ReactNode;
  params: Promise<{ property: string }>;
}>) {
  const { property: propertyId } = await params;
  const supabase = await createClient();
  const { data: myPerms } = await supabase.rpc("my_permissions", { p_property: propertyId });
  const perms = new Set(myPerms ?? []);
  if (
    !(
      perms.has("meter.read") ||
      perms.has("meter.view") ||
      perms.has("meter.manage") ||
      // Q320: người dùng chức năng bảo trì cũng vào được khu Kỹ thuật.
      perms.has("maintenance.report") ||
      perms.has("maintenance.work") ||
      perms.has("maintenance.manage") ||
      perms.has("maintenance.view")
    )
  ) {
    notFound();
  }
  return <div className="space-y-6">{children}</div>;
}
