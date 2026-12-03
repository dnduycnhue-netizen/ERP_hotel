import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Menu Engineering (Q336): người không có `report.view.rpt_fnb_revenue` gặp 404 như các khu khác (không lộ tên quyền); RPC vẫn kiểm lại. */
export default async function MenuEngineeringLayout({
  children,
  params,
}: Readonly<{
  children: ReactNode;
  params: Promise<{ property: string }>;
}>) {
  const { property: propertyId } = await params;
  const supabase = await createClient();
  const { data: myPerms } = await supabase.rpc("my_permissions", { p_property: propertyId });
  if (!(myPerms ?? []).includes("report.view.rpt_fnb_revenue")) {
    notFound();
  }
  return <>{children}</>;
}
