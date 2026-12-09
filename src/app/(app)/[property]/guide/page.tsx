import { GuideHub } from "@/features/guide";

/** Trung tâm Hướng dẫn & SOP (Q364): dữ liệu tĩnh, mọi vai trò đã đăng nhập đều xem được. */
export default async function GuidePage({
  params,
}: {
  params: Promise<{ property: string }>;
}) {
  const { property } = await params;
  return <GuideHub propertyId={property} />;
}
