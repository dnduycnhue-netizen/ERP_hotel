import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Pha lóc (Q339): không có quyền nào của nhóm `breakdown.*` thì 404 (không lộ tên quyền); RPC vẫn kiểm lại. */
export default async function BreakdownLayout({
  children,
  params,
}: Readonly<{ children: ReactNode; params: Promise<{ property: string }> }>) {
  const { property: propertyId } = await params;
  const supabase = await createClient();
  const { data: myPerms } = await supabase.rpc("my_permissions", { p_property: propertyId });
  const perms = myPerms ?? [];
  const ok = ["breakdown.record", "breakdown.approve", "breakdown.view", "breakdown.standard.manage"].some((p) =>
    perms.includes(p),
  );
  if (!ok) notFound();
  return <>{children}</>;
}
