import { redirect } from "next/navigation";
import { procurementLandingPath } from "@/components/shell/nav-items";
import { createClient } from "@/lib/supabase/server";

/** Điểm đáp khu Thu mua theo quyền (cùng hàm với menu); dùng cho URL gõ tay/liên kết cũ. */
export default async function ProcurementPage({
  params,
}: {
  params: Promise<{ property: string }>;
}) {
  const { property: propertyId } = await params;
  const supabase = await createClient();
  const { data } = await supabase.rpc("my_permissions", {
    p_property: propertyId,
  });
  redirect(procurementLandingPath(propertyId, new Set(data ?? [])));
}
