import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Chuẩn yield (Q339 A2): người không xem được chuẩn gặp 404 (không lộ tên quyền); RPC vẫn kiểm lại. */
export default async function BreakdownStandardsLayout({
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
  const ok = ["breakdown.view", "breakdown.approve", "breakdown.standard.manage"].some((p) =>
    perms.includes(p),
  );
  if (!ok) notFound();
  return <>{children}</>;
}
