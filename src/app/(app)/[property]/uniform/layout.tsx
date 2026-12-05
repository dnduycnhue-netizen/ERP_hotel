import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Sổ đồng phục (Q350): người không có quyền cấp/xem gặp 404 (không lộ tên quyền); RPC vẫn kiểm lại. */
export default async function UniformLayout({
  children,
  params,
}: Readonly<{
  children: ReactNode;
  params: Promise<{ property: string }>;
}>) {
  const { property: propertyId } = await params;
  const supabase = await createClient();
  const { data: myPerms } = await supabase.rpc("my_permissions", { p_property: propertyId });
  const perms = myPerms ?? [];
  if (!["uniform.issue", "uniform.view"].some((p) => perms.includes(p))) notFound();
  return <>{children}</>;
}
