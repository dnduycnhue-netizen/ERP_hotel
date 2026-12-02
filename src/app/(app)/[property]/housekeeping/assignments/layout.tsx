import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Phân phòng (Q328): người không có `hk.assign.*` gặp 404 như các khu khác (không lộ tên quyền); RPC vẫn kiểm lại. */
export default async function HkAssignLayout({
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
  if (!(perms.has("hk.assign.manage") || perms.has("hk.assign.view"))) {
    notFound();
  }
  return <>{children}</>;
}
