import { listSupplierScores } from "@/features/supplier-score/queries";
import {
  SUPPLIER_SCORE_DEFAULT_PERIOD,
  SUPPLIER_SCORE_PERIODS,
  type SupplierScorePeriod,
} from "@/features/supplier-score/types";
import { SupplierScoreList } from "@/components/procurement/supplier-score-list";

/** Kỳ hợp lệ trên giao diện; giá trị khác về mặc định 90 ngày. */
function parsePeriod(value: string | undefined): SupplierScorePeriod {
  const n = parseInt(value ?? "", 10);
  return (SUPPLIER_SCORE_PERIODS as readonly number[]).includes(n)
    ? (n as SupplierScorePeriod)
    : SUPPLIER_SCORE_DEFAULT_PERIOD;
}

/** Bảng điểm NCC (Q290, S1): Server Component gọi RPC `supplier_scorecard_list` qua `listSupplierScores` (RPC tự kiểm `supplier.score.view`). */
export default async function SupplierScoresPage({
  params,
  searchParams,
}: {
  params: Promise<{ property: string }>;
  searchParams: Promise<{ days?: string }>;
}) {
  const { property: propertyId } = await params;
  const sp = await searchParams;
  const days = parsePeriod(sp.days);

  const res = await listSupplierScores(propertyId, days);

  if (!res.ok) {
    // error.tsx của route bắt lỗi này: hiện câu lỗi tiếng Việt + nút thử lại.
    throw new Error(res.error);
  }

  return (
    <SupplierScoreList
      propertyId={propertyId}
      days={res.data.days}
      rows={res.data.rows}
    />
  );
}
