import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Đồ vải giặt (Q323): người không có quyền `linen.*` nào gặp 404 như các khu khác (không lộ tên quyền); RPC vẫn kiểm lại. */
export default async function LinenLayout({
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
  if (!(perms.has("linen.send") || perms.has("linen.receive") || perms.has("linen.manage") || perms.has("linen.view") || perms.has("linen.count") || perms.has("linen.par.manage"))) {
    notFound();
  }
  return <>{children}</>;
}
