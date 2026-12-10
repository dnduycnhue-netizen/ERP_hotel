import { GuideHub } from "@/features/guide";
import { getModuleAwarePermissions } from "@/lib/modules/server";
import { createClient } from "@/lib/supabase/server";

/** Trung tâm Hướng dẫn & SOP (Q364): nội dung tĩnh; quyền chỉ dùng để đánh dấu "Dành cho bạn". */
export default async function GuidePage({
  params,
}: {
  params: Promise<{ property: string }>;
}) {
  const { property } = await params;
  const supabase = await createClient();
  const permissions = await getModuleAwarePermissions(supabase, property);
  return <GuideHub propertyId={property} permissions={permissions} />;
}
