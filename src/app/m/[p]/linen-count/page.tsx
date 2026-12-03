import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ErrorState } from "@/components/common/error-state";
import { LinenCountFormView } from "@/components/linen/linen-count-form";
import { getUomNames } from "@/lib/uom/server";
import { getLinenCountForm } from "@/features/linen-stock/queries";
import { vi } from "@/i18n/vi";

/**
 * Đếm tồn đồ vải MÙ trên điện thoại (W1-B): dùng lại form đếm mù của
 * trang văn phòng — chỉ tên, đơn vị, ô nhập trống, ghi chú; không par,
 * không số đếm lần trước. Quyền `linen.count` kiểm ở layout.
 */
export default async function MobileLinenCountPage({
  params,
}: {
  params: Promise<{ p: string }>;
}) {
  const { p: propertyId } = await params;
  const res = await getLinenCountForm(propertyId);
  if (!res.ok) {
    return <ErrorState description={res.error} />;
  }

  return (
    <div className="space-y-3">
      <h1 className="text-xl font-semibold">{vi.linenStock.countTitle}</h1>
      <p className="text-base text-muted-foreground">{vi.linenStock.countHint}</p>
      <Link
        href={`/m/${propertyId}/rooms`}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 py-2 text-base hover:bg-muted"
      >
        <ArrowLeft className="size-5" aria-hidden />
        {vi.common.back}
      </Link>
      <LinenCountFormView propertyId={propertyId} form={res.data} uomNames={await getUomNames()} />
    </div>
  );
}
