import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Điều chuyển liên khách sạn (Q359): thiếu mọi quyền interco.* → 404 (không lộ tên quyền); RPC vẫn kiểm lại. */
export default async function IntercoLayout({
  children,
  params,
}: Readonly<{ children: ReactNode; params: Promise<{ property: string }> }>) {
  const { property: propertyId } = await params;
  const supabase = await createClient();
  const { data: myPerms } = await supabase.rpc("my_permissions", { p_property: propertyId });
  const perms = myPerms ?? [];
  if (!["interco.send", "interco.approve", "interco.receive", "interco.close", "interco.view"].some((p) => perms.includes(p))) notFound();
  return <>{children}</>;
}
