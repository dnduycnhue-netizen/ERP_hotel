import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Đếm tồn đồ vải trên điện thoại (W1-B): người không có `linen.count`
 * gặp 404 như các màn khác (không lộ tên quyền); RPC vẫn kiểm lại.
 */
export default async function MobileLinenCountLayout({
  children,
  params,
}: Readonly<{
  children: ReactNode;
  params: Promise<{ p: string }>;
}>) {
  const { p: propertyId } = await params;
  const supabase = await createClient();
  const { data: myPerms } = await supabase.rpc("my_permissions", { p_property: propertyId });
  if (!(myPerms ?? []).includes("linen.count")) {
    notFound();
  }
  return <>{children}</>;
}
