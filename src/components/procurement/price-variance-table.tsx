import { formatMoney, formatNumber, formatNumberSigned } from "@/components/common/money-text";
import type { PriceVarianceRow } from "@/features/price-variance/types";
import { vi } from "@/i18n/vi";
import { resolveUomName, type UomNames } from "@/lib/uom/names";
import { cn } from "@/lib/utils";

/**
 * Bảng biến động giá nhập (Q335/W2-A): chỉ hiển thị giá trị RPC trả,
 * không cộng/trừ tiền ở JS. Server Component — không có tương tác.
 */
export function PriceVarianceTable({
  rows,
  uomNames,
}: {
  rows: PriceVarianceRow[];
  uomNames: UomNames;
}) {
  const th = "px-3 py-2 text-right font-medium";
  const tdNum = "px-3 py-2 text-right tabular-nums whitespace-nowrap";

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-muted/50 text-left">
            <th className="px-3 py-2 font-medium">{vi.priceVariance.colItem}</th>
            <th className={th}>{vi.priceVariance.colReceipts}</th>
            <th className={th}>{vi.priceVariance.colFirst}</th>
            <th className={th}>{vi.priceVariance.colLast}</th>
            <th className={th}>{vi.priceVariance.colAvg}</th>
            <th className={th}>{vi.priceVariance.colMin}</th>
            <th className={th}>{vi.priceVariance.colMax}</th>
            <th className={th}>{vi.priceVariance.colChange}</th>
            <th className={th}>{vi.priceVariance.colPrevAvg}</th>
            <th className={th}>{vi.priceVariance.colVsPrev}</th>
            <th className={th}>{vi.priceVariance.colCeiling}</th>
            <th className="px-3 py-2 font-medium">{vi.priceVariance.colStatus}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.item_id} className="border-b last:border-0">
              <td className="px-3 py-2">
                <span className="font-medium">{r.name}</span>
                <span className="block text-xs text-muted-foreground">
                  {r.code} · {resolveUomName(uomNames, r.uom)}
                </span>
              </td>
              <td className={tdNum}>{formatNumber(r.receipts)}</td>
              <td className={tdNum}>{formatMoney(r.first_price)}</td>
              <td className={tdNum}>{formatMoney(r.last_price)}</td>
              <td className={tdNum}>{formatMoney(r.avg_price)}</td>
              <td className={tdNum}>{formatMoney(r.min_price)}</td>
              <td className={tdNum}>{formatMoney(r.max_price)}</td>
              <td className={tdNum}>
                <Pct value={r.change_pct} />
              </td>
              <td className={tdNum}>{formatMoney(r.prev_avg_price)}</td>
              <td className={tdNum}>
                <Pct value={r.vs_prev_pct} />
              </td>
              <td className={tdNum}>{formatMoney(r.ceiling_price)}</td>
              <td className="px-3 py-2 whitespace-nowrap">
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs font-medium",
                    r.over_ceiling
                      ? "bg-red-100 text-red-800"
                      : r.ceiling_price !== null
                        ? "bg-green-100 text-green-800"
                        : "bg-muted text-muted-foreground",
                  )}
                >
                  {r.over_ceiling
                    ? vi.priceVariance.overCeiling
                    : r.ceiling_price !== null
                      ? vi.priceVariance.withinCeiling
                      : vi.priceVariance.noCeiling}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** % tăng/giảm có dấu (+12,5 %); null → "—". Tăng tô đỏ, giảm tô xanh, 0/null trung tính. */
function Pct({ value }: { value: number | null }) {
  if (value === null) {
    return <span className="text-muted-foreground">{vi.common.noData}</span>;
  }
  return (
    <span
      className={cn(
        value > 0 ? "text-red-600" : value < 0 ? "text-green-700" : "text-muted-foreground",
      )}
    >
      {formatNumberSigned(value)} %
    </span>
  );
}
