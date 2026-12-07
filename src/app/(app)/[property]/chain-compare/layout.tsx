import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** So sánh khách sạn (Q342): người không có `chain.compare.view` gặp 404 (không lộ tên quyền); RPC vẫn kiểm lại từng khách sạn. */
export default async function ChainCompareLayout({
  children,
  params,
}: Readonly<{
  children: ReactNode;
  params: Promise<{ property: string }>;
}>) {
  const { property: propertyId } = await params;
  const supabase = await createClient();
  const { data: myPerms } = await supabase.rpc("my_permissions", { p_property: propertyId });
  if (!(myPerms ?? []).includes("chain.compare.view")) notFound();
  return <>{children}</>;
}
