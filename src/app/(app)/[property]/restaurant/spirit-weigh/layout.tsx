import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Xem kết quả cân rượu (Q310): người không có `spirit.weigh.review` (vd người chỉ đếm) gặp 404 như các khu khác, không lộ tên quyền; RPC vẫn kiểm lại. */
export default async function Layout({
  children,
  params,
}: Readonly<{
  children: ReactNode;
  params: Promise<{ property: string }>;
}>) {
  const { property: propertyId } = await params;
  const supabase = await createClient();
  const { data: myPerms } = await supabase.rpc("my_permissions", { p_property: propertyId });
  if (!(myPerms ?? []).includes("spirit.weigh.review")) {
    notFound();
  }
  return <>{children}</>;
}
