import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Ngân sách (Q330): người không có `budget.*` gặp 404 như các khu khác (không lộ tên quyền); RPC vẫn kiểm lại. */
export default async function BudgetLayout({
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
  if (!(perms.has("budget.manage") || perms.has("budget.view"))) {
    notFound();
  }
  return <>{children}</>;
}
