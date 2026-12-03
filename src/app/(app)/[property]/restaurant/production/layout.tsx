import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Sản xuất lô (Q341): không có quyền nào của nhóm `production.*` thì 404 (không lộ tên quyền); RPC vẫn kiểm lại. */
export default async function ProductionLayout({
  children,
  params,
}: Readonly<{ children: ReactNode; params: Promise<{ property: string }> }>) {
  const { property: propertyId } = await params;
  const supabase = await createClient();
  const { data: myPerms } = await supabase.rpc("my_permissions", { p_property: propertyId });
  const perms = myPerms ?? [];
  const ok = ["production.record", "production.approve", "production.view", "production.standard.manage"].some((p) =>
    perms.includes(p),
  );
  if (!ok) notFound();
  return <>{children}</>;
}
