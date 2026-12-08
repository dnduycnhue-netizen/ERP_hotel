import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Thu mua tập trung (Q361): thiếu `central.purchase` → 404 (không lộ tên quyền); RPC vẫn kiểm lại từng khách sạn. */
export default async function CentralPurchaseLayout({
  children,
  params,
}: Readonly<{ children: ReactNode; params: Promise<{ property: string }> }>) {
  const { property: propertyId } = await params;
  const supabase = await createClient();
  const { data: myPerms } = await supabase.rpc("my_permissions", { p_property: propertyId });
  if (!(myPerms ?? []).includes("central.purchase")) notFound();
  return <>{children}</>;
}
