import { formatMoney, formatMoneySigned, formatNumber } from "@/components/common/money-text";
import type { FlashBucket, FlashPeriod } from "@/features/fnb-flash/types";
import { vi } from "@/i18n/vi";

export type FlashSourceKey = "manual" | "buffet" | "banquet";

const SOURCE_ORDER: FlashSourceKey[] = ["manual", "buffet", "banquet"];

export const FLASH_SOURCE_LABEL: Record<FlashSourceKey, string> = {
  manual: vi.fnbFlash.sourceManual,
  buffet: vi.fnbFlash.sourceBuffet,
  banquet: vi.fnbFlash.sourceBanquet,
};

/** Tỷ lệ % (RPC trả dạng phần trăm, VD 35,2) hoặc "—" khi null. */
export function formatPct(value: number | null | undefined): string {
  if (value === null || value === undefined) return vi.common.noData;
  return `${formatNumber(value)}%`;
}

/** Các nguồn có dữ liệu, theo thứ tự cố định Bán theo món → Buffet → Tiệc; bỏ nguồn không có. */
export function flashSourceRows(
  bySource: Partial<Record<FlashSourceKey, FlashBucket>>,
): Array<{ key: FlashSourceKey; bucket: FlashBucket }> {
  const out: Array<{ key: FlashSourceKey; bucket: FlashBucket }> = [];
  for (const key of SOURCE_ORDER) {
    const bucket = bySource[key];
    if (bucket) out.push({ key, bucket });
  }
  return out;
}

/** Tên nhóm món; RPC trả "" cho món chưa phân nhóm. */
export function flashGroupName(name: string): string {
  return name === "" ? vi.fnbFlash.noGroup : name;
}

function PeriodCards({ period }: { period: FlashPeriod }) {
  const cards: Array<{ label: string; value: string }> = [
    { label: vi.fnbFlash.cardRevenue, value: formatMoney(period.revenue) },
    { label: vi.fnbFlash.cardCost, value: formatMoney(period.cost) },
    { label: vi.fnbFlash.cardCostPct, value: formatPct(period.cost_pct) },
    { label: vi.fnbFlash.cardAvt, value: formatMoneySigned(period.avt_net) },
    { label: vi.fnbFlash.cardActualCost, value: formatMoney(period.est_actual_cost) },
    { label: vi.fnbFlash.cardActualPct, value: formatPct(period.est_actual_pct) },
    { label: vi.fnbFlash.cardUnknown, value: formatNumber(period.unknown_lines) },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
      {cards.map((c) => (
        <div key={c.label} className="rounded-lg border p-3">
          <dt className="text-muted-foreground">{c.label}</dt>
          <dd className="text-lg font-semibold tabular-nums">{c.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function BucketTable({
  title,
  rows,
}: {
  title: string;
  rows: Array<{ name: string; bucket: FlashBucket }>;
}) {
  if (rows.length === 0) return null;
  return (
    <section className="space-y-3">
      <h3 className="text-base font-semibold">{title}</h3>
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50 text-left">
              <th className="px-3 py-2 font-medium">{vi.fnbFlash.colName}</th>
              <th className="px-3 py-2 text-right font-medium">{vi.fnbFlash.colRevenue}</th>
              <th className="px-3 py-2 text-right font-medium">{vi.fnbFlash.colCost}</th>
              <th className="px-3 py-2 text-right font-medium">{vi.fnbFlash.colCostPct}</th>
              <th className="px-3 py-2 text-right font-medium">{vi.fnbFlash.colUnknown}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ name, bucket }) => (
              <tr key={name} className="border-b last:border-0">
                <td className="px-3 py-2">{name}</td>
                <td className="px-3 py-2 text-right tabular-nums">{formatMoney(bucket.revenue)}</td>
                <td className="px-3 py-2 text-right tabular-nums">{formatMoney(bucket.cost)}</td>
                <td className="px-3 py-2 text-right tabular-nums">{formatPct(bucket.cost_pct)}</td>
                <td className="px-3 py-2 text-right tabular-nums">{formatNumber(bucket.unknown_lines)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/**
 * Một khối kỳ Flash cost (Trong ngày / Lũy kế tháng): thẻ tóm tắt + bảng
 * theo nguồn + bảng theo nhóm món. Chỉ hiển thị số RPC trả, không tính lại.
 */
export function FlashCostPanel({ title, period }: { title: string; period: FlashPeriod }) {
  const sourceRows = flashSourceRows(period.by_source).map(({ key, bucket }) => ({
    name: FLASH_SOURCE_LABEL[key],
    bucket,
  }));
  const groupRows = period.by_group.map((g) => ({
    name: flashGroupName(g.group_name),
    bucket: g,
  }));
  return (
    <section className="space-y-4">
      <h2 className="text-base font-semibold">{title}</h2>
      <PeriodCards period={period} />
      <BucketTable title={vi.fnbFlash.bySource} rows={sourceRows} />
      <BucketTable title={vi.fnbFlash.byGroup} rows={groupRows} />
    </section>
  );
}
