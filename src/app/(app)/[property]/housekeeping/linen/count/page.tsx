import Link from "next/link";
import { notFound } from "next/navigation";
import { ErrorState } from "@/components/common/error-state";
import { LinenCountFormView } from "@/components/linen/linen-count-form";
import { getUomNames } from "@/lib/uom/server";
import { PageHeader } from "@/components/shell/page-header";
import { getLinenCountForm } from "@/features/linen-stock/queries";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";

/**
 * Đếm tồn đồ vải MÙ (Q331): chỉ hiện tên, đơn vị và ô nhập — không par, không số đếm lần trước.
 * Người không có `linen.count` gặp 404.
 */
export default async function LinenCountPage({
  params,
}: {
  params: Promise<{ property: string }>;
}) {
  const { property: propertyId } = await params;
  const supabase = await createClient();
  const { data: myPerms } = await supabase.rpc("my_permissions", { p_property: propertyId });
  if (!(myPerms ?? []).includes("linen.count")) notFound();
  const res = await getLinenCountForm(propertyId);
  if (!res.ok) return <ErrorState description={res.error} />;

  return (
    <div className="space-y-4">
      <PageHeader title={vi.linenStock.countTitle} description={vi.linenStock.countHint} />
      <Link href={`/${propertyId}/housekeeping/linen`} className="inline-block rounded-lg border px-3 py-2 text-sm hover:bg-muted">
        {vi.linen.title}
      </Link>
      <LinenCountFormView propertyId={propertyId} form={res.data} uomNames={await getUomNames()} />
    </div>
  );
}
