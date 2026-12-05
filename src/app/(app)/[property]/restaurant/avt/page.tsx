import Link from "next/link";
import { redirect } from "next/navigation";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { formatMoney, formatMoneySigned, formatNumber, formatNumberSigned } from "@/components/common/money-text";
import { PageHeader } from "@/components/shell/page-header";
import { getAvtDaily, getAvtTrend } from "@/features/avt/queries";
import { vi } from "@/i18n/vi";
import { resolveUomName } from "@/lib/uom/names";
import { getUomNames } from "@/lib/uom/server";
import { cn } from "@/lib/utils";

function vnDate(offsetDays: number): string {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return d.toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
}

function isValidDate(value: string | undefined): boolean {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

const REASONS: Record<string, string> = {
  forgot_waste: vi.avt.reasonForgotWaste,
  pos_wrong_item: vi.avt.reasonPosWrongItem,
  guest_return: vi.avt.reasonGuestReturn,
  tasting: vi.avt.reasonTasting,
  unknown: vi.avt.reasonUnknown,
};

/**
 * AvT hằng ngày (Q334, M06f): chênh lệch Thực tế − Lý thuyết của Key Items và cân rượu, quy ra tiền.
 * Chỉ đọc qua RPC `avt_daily` / `avt_trend` (quyền `avt.view`); mặc định xem hôm qua.
 */
export default async function AvtPage({
  params,
  searchParams,
}: {
  params: Promise<{ property: string }>;
  searchParams: Promise<{ date?: string }>;
}) {
  const { property: propertyId } = await params;
  const sp = await searchParams;
  const yesterday = vnDate(-1);
  // Tham số date sai (vd ?date=2026-13-45) thì rewrite URL về ngày mặc
  // định (hôm qua) thay vì giữ tham số sai trên URL; không có tham số
  // thì cứ mặc định hôm qua, không redirect.
  if (sp.date !== undefined && !isValidDate(sp.date)) {
    redirect(`/${propertyId}/restaurant/avt?date=${yesterday}`);
  }
  const date = isValidDate(sp.date) ? sp.date! : yesterday;
  const [dayRes, trendRes, uomNames] = await Promise.all([
    getAvtDaily(propertyId, date),
    getAvtTrend(propertyId, 14),
    getUomNames(),
  ]);
  if (!dayRes.ok) return <ErrorState description={dayRes.error} />;
  if (!trendRes.ok) return <ErrorState description={trendRes.error} />;
  const day = dayRes.data;
  const t = day.totals;
  const th = "px-3 py-2 text-right font-medium";

  return (
    <div className="space-y-6">
      <PageHeader title={vi.avt.title} description={vi.avt.description} />

      <div className="flex flex-wrap items-end gap-3">
        <Link
          href={`/${propertyId}/restaurant/avt?date=${yesterday}`}
          className="rounded-lg border px-3 py-2 text-sm hover:bg-muted"
        >
          {vi.avt.yesterday}
        </Link>
        <form method="get" className="flex items-end gap-2">
          <label className="space-y-1 text-sm">
            <span className="block font-medium">{vi.avt.dateLabel}</span>
            <input type="date" name="date" defaultValue={date} className="h-9 rounded-lg border border-border bg-background px-2.5" />
          </label>
          <button type="submit" className="h-9 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted">
            {vi.avt.viewDate}
          </button>
        </form>
      </div>

      <dl className="grid grid-cols-2 gap-3 text-sm md:grid-cols-5">
        <div className="rounded-lg border p-3">
          <dt className="text-muted-foreground">{vi.avt.cardLoss}</dt>
          <dd className="text-lg font-semibold tabular-nums">{formatMoney(t.loss_value)}</dd>
        </div>
        <div className="rounded-lg border p-3">
          <dt className="text-muted-foreground">{vi.avt.cardGain}</dt>
          <dd className="text-lg font-semibold tabular-nums">{formatMoney(t.gain_value)}</dd>
        </div>
        <div className="rounded-lg border p-3">
          <dt className="text-muted-foreground">{vi.avt.cardNet}</dt>
          <dd className="text-lg font-semibold tabular-nums">{formatMoneySigned(t.net_value)}</dd>
        </div>
        <div className="rounded-lg border p-3">
          <dt className="text-muted-foreground">{vi.avt.cardOver}</dt>
          <dd className="text-lg font-semibold tabular-nums">{formatNumber(t.over_count)}</dd>
        </div>
        <div className="rounded-lg border p-3">
          <dt className="text-muted-foreground">{vi.avt.cardUnknown}</dt>
          <dd className="text-lg font-semibold tabular-nums">{formatNumber(t.unknown_cost_count)}</dd>
        </div>
      </dl>

      {day.rows.length === 0 ? (
        <EmptyState description={vi.avt.empty} />
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50 text-left">
                <th className="px-3 py-2 font-medium">{vi.avt.colSource}</th>
                <th className="px-3 py-2 font-medium">{vi.avt.colWarehouse}</th>
                <th className="px-3 py-2 font-medium">{vi.avt.colItem}</th>
                <th className={th}>{vi.avt.colTheory}</th>
                <th className={th}>{vi.avt.colActual}</th>
                <th className={th}>{vi.avt.colVariance}</th>
                <th className={th}>{vi.avt.colUnitCost}</th>
                <th className={th}>{vi.avt.colValue}</th>
                <th className="px-3 py-2 font-medium">{vi.avt.colStatus}</th>
                <th className="px-3 py-2 font-medium">{vi.avt.colReason}</th>
              </tr>
            </thead>
            <tbody>
              {day.rows.map((r) => (
                <tr key={`${r.session_id}-${r.item_id}`} className="border-b last:border-0">
                  <td className="px-3 py-2">{r.source === "spirit" ? vi.avt.sourceSpirit : vi.avt.sourceKeyitem}</td>
                  <td className="px-3 py-2">{r.warehouse_name}</td>
                  <td className="px-3 py-2">
                    {r.item_name}
                    <span className="ml-1 text-muted-foreground">({resolveUomName(uomNames, r.uom)})</span>
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.theoretical)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.actual)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumberSigned(r.variance)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatMoney(r.unit_cost)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatMoneySigned(r.value)}</td>
                  <td className="px-3 py-2">
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs font-medium",
                        r.over_threshold ? "bg-red-100 text-red-800" : "bg-green-100 text-green-800",
                      )}
                    >
                      {r.over_threshold ? vi.avt.overTag : vi.avt.okTag}
                    </span>
                  </td>
                  <td className="px-3 py-2">{r.reason_code ? (REASONS[r.reason_code] ?? r.reason_code) : vi.common.noData}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-sm text-muted-foreground">{vi.avt.note}</p>

      <section className="space-y-3">
        <h2 className="text-base font-semibold">{vi.avt.trendTitle}</h2>
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50 text-left">
                <th className="px-3 py-2 font-medium">{vi.avt.trendDate}</th>
                <th className={th}>{vi.avt.trendLoss}</th>
                <th className={th}>{vi.avt.trendGain}</th>
                <th className={th}>{vi.avt.trendNet}</th>
                <th className={th}>{vi.avt.trendOver}</th>
                <th className={th}>{vi.avt.trendLines}</th>
              </tr>
            </thead>
            <tbody>
              {trendRes.data.map((d) => (
                <tr key={d.date} className="border-b last:border-0">
                  <td className="px-3 py-2">
                    <Link href={`/${propertyId}/restaurant/avt?date=${d.date}`} className="underline-offset-2 hover:underline">
                      {d.date}
                    </Link>
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatMoney(d.loss_value)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatMoney(d.gain_value)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatMoneySigned(d.net_value)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(d.over_count)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(d.lines)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
