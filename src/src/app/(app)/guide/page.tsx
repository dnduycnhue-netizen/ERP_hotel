import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  listAccessibleProperties,
  selectedPropertyCookie,
} from "@/lib/supabase/access";
import { createClient, getAuthenticatedUserId } from "@/lib/supabase/server";

/** `/guide`: chuyển tới Trung tâm hướng dẫn của khách sạn đang chọn. */
export default async function GuideRedirectPage() {
  const supabase = await createClient();
  const userId = await getAuthenticatedUserId(supabase);
  if (!userId) redirect("/login");
  const properties = await listAccessibleProperties(supabase);
  const cookieStore = await cookies();
  const preferred = cookieStore.get(selectedPropertyCookie)?.value;
  const property = properties.find(({ id }) => id === preferred) ?? properties[0];
  redirect(property ? `/${property.id}/guide` : "/");
}
