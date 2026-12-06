import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Đề xuất nhu cầu vật tư (Q351): người không có `mrp.view` gặp 404 (không lộ tên quyền); RPC vẫn kiểm lại. */
export default async function MrpLayout({
  children,
  params,
}: Readonly<{
  children: ReactNode;
  params: Promise<{ property: string }>;
}>) {
  const { property: propertyId } = await params;
  const supabase = await createClient();
  const { data: myPerms } = await supabase.rpc("my_permissions", { p_property: propertyId });
  if (!(myPerms ?? []).includes("mrp.view")) notFound();
  return <>{children}</>;
}
