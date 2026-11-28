import { getSupplierScoreDetail } from "@/features/supplier-score/queries";
import {
  SUPPLIER_SCORE_DEFAULT_PERIOD,
  SUPPLIER_SCORE_PERIODS,
  type SupplierScorePeriod,
} from "@/features/supplier-score/types";
import { SupplierScoreDetail } from "@/components/procurement/supplier-score-detail";

/** Kỳ hợp lệ trên giao diện; giá trị khác về mặc định 90 ngày. */
function parsePeriod(value: string | undefined): SupplierScorePeriod {
  const n = parseInt(value ?? "", 10);
  return (SUPPLIER_SCORE_PERIODS as readonly number[]).includes(n)
    ? (n as SupplierScorePeriod)
    : SUPPLIER_SCORE_DEFAULT_PERIOD;
}

/** Chi tiết NCC (Q290, S2): tóm tắt + tối đa 50 PO gần nhất. */
export default async function SupplierScoreDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ property: string; supplierId: string }>;
  searchParams: Promise<{ days?: string }>;
}) {
  const { property: propertyId, supplierId } = await params;
  const sp = await searchParams;
  const days = parsePeriod(sp.days);

  const res = await getSupplierScoreDetail(propertyId, supplierId, days);

  if (!res.ok) {
    // error.tsx của route bắt lỗi này: hiện câu lỗi tiếng Việt + nút thử lại.
    // NCC không tồn tại (ERR_SUPPLIER_NOT_FOUND) cũng đi qua đây với câu
    // "Không tìm thấy nhà cung cấp.".
    throw new Error(res.error);
  }

  return <SupplierScoreDetail propertyId={propertyId} detail={res.data} />;
}
