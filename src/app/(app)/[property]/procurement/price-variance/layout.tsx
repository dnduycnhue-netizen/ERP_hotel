import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Biến động giá nhập (Q335/W2-A): người không có `stock.view_value` gặp 404 như các khu khác (không lộ tên quyền); RPC vẫn kiểm lại. */
export default async function PriceVarianceLayout({
  children,
  params,
}: Readonly<{
  children: ReactNode;
  params: Promise<{ property: string }>;
}>) {
  const { property: propertyId } = await params;
  const supabase = await createClient();
  const { data: myPerms } = await supabase.rpc("my_permissions", { p_property: propertyId });
  if (!(myPerms ?? []).includes("stock.view_value")) {
    notFound();
  }
  return <>{children}</>;
}
