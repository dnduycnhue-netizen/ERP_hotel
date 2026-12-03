import Link from "next/link";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { formatMoney, formatNumber, formatNumberSigned } from "@/components/common/money-text";
import { BreakdownForm } from "@/components/restaurant/breakdown-form";
import { PageHeader } from "@/components/shell/page-header";
import {
  getBreakdownItems,
  getBreakdownList,
  getBreakdownReport,
  listBreakdownWarehouses,
} from "@/features/breakdown/queries";
import { vi } from "@/i18n/vi";
import { resolveUomName } from "@/lib/uom/names";
import { getUomNames } from "@/lib/uom/server";

function vnDate(offsetDays: number): string {
  return new Date(Date.now() + offsetDays * 86400000).toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
}
function validDate(v: string | undefined): v is string {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

const STATUS: Record<string, string> = {
  submitted: vi.breakdown.statusSubmitted,
  posted: vi.breakdown.statusPosted,
  rejected: vi.breakdown.statusRejected,
  reversed: vi.breakdown.statusReversed,
};

/** Pha lóc / sơ chế (Q339, M06g): lập biên bản, danh sách, báo cáo yield. Chỉ đọc qua RPC. */
export default async function BreakdownPage({
  params,
  searchParams,
}: {
  params: Promise<{ property: string }>;
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const { property: propertyId } = await params;
  const sp = await searchParams;
  const from = validDate(sp.from) ? sp.from : vnDate(-30);
  const to = validDate(sp.to) ? sp.to : vnDate(0);
  // Từ ngày sau Đến ngày: báo lỗi thay vì trả danh sách + báo cáo trống im lặng (PRD-08).
  const rangeInvalid = from > to;

  const listRes = rangeInvalid ? null : await getBreakdownList(propertyId, from, to);
  if (listRes && !listRes.ok) return <ErrorState description={listRes.error} />;
  const list = listRes?.data ?? null;
  const uomNames = await getUomNames();
  const [itemsRes, whRes, reportRes] = await Promise.all([
    list?.can_record ? getBreakdownItems(propertyId) : Promise.resolve(null),
    list?.can_record ? listBreakdownWarehouses(propertyId) : Promise.resolve(null),
    list?.can_see_all ? getBreakdownReport(propertyId, from, to) : Promise.resolve(null),
  ]);
  if (itemsRes && !itemsRes.ok) return <ErrorState description={itemsRes.error} />;
  if (whRes && !whRes.ok) return <ErrorState description={whRes.error} />;
  if (reportRes && !reportRes.ok) return <ErrorState description={reportRes.error} />;
  const th = "px-3 py-2 text-left font-medium";
  const thr = "px-3 py-2 text-right font-medium";

  return (
    <div className="space-y-6">
      <PageHeader title={vi.breakdown.title} description={vi.breakdown.description} />

      {list?.can_record && itemsRes?.ok && whRes?.ok ? (
        <BreakdownForm propertyId={propertyId} warehouses={whRes.data} items={itemsRes.data} uomNames={uomNames} />
      ) : null}

      <form method="get" className="flex flex-wrap items-end gap-2">
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.breakdown.from}</span>
          <input type="date" name="from" defaultValue={from} className="h-9 rounded-lg border border-border bg-background px-2.5" />
        </label>
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.breakdown.to}</span>
          <input type="date" name="to" defaultValue={to} className="h-9 rounded-lg border border-border bg-background px-2.5" />
        </label>
        <button type="submit" className="h-9 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted">
          {vi.breakdown.view}
        </button>
      </form>

      {rangeInvalid ? (
        <p className="text-sm text-destructive">{vi.breakdown.dateRangeInvalid}</p>
      ) : list === null ? null : list.docs.length === 0 ? (
        <EmptyState description={vi.breakdown.empty} />
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className={th}>{vi.breakdown.colDocNo}</th>
                <th className={th}>{vi.breakdown.colDate}</th>
                <th className={th}>{vi.breakdown.colRaw}</th>
                <th className={thr}>{vi.breakdown.colRawQty}</th>
                <th className={thr}>{vi.breakdown.colOutQty}</th>
                <th className={thr}>{vi.breakdown.colLoss}</th>
                <th className={thr}>{vi.breakdown.colLossPct}</th>
                <th className={th}>{vi.breakdown.colStatus}</th>
                <th className={th}>{vi.breakdown.colBy}</th>
              </tr>
            </thead>
            <tbody>
              {list.docs.map((d) => (
                <tr key={d.id} className="border-t">
                  <td className="px-3 py-2">
                    <Link className="font-medium underline" href={`/${propertyId}/restaurant/breakdown/${d.id}`}>{d.doc_no}</Link>
                  </td>
                  <td className="px-3 py-2">{d.business_date}</td>
                  <td className="px-3 py-2">{d.raw_name} ({resolveUomName(uomNames, d.uom)})</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(d.raw_qty)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(d.output_qty)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(d.loss_qty)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(d.loss_pct)}%</td>
                  <td className="px-3 py-2">{STATUS[d.status] ?? d.status}</td>
                  <td className="px-3 py-2">{d.created_by_name ?? vi.common.noData}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {reportRes?.ok ? (
        <section className="space-y-2">
          <h2 className="text-base font-semibold">{vi.breakdown.reportTitle}</h2>
          {reportRes.data.length === 0 ? (
            <EmptyState description={vi.breakdown.reportEmpty} />
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className={th}>{vi.breakdown.colRaw}</th>
                    <th className={thr}>{vi.breakdown.colDocs}</th>
                    <th className={thr}>{vi.breakdown.colRawQty}</th>
                    <th className={thr}>{vi.breakdown.colOutQty}</th>
                    <th className={thr}>{vi.breakdown.colLoss}</th>
                    <th className={thr}>{vi.breakdown.colActualPct}</th>
                    <th className={thr}>{vi.breakdown.colStdPctShort}</th>
                    <th className={thr}>{vi.breakdown.colGap}</th>
                    <th className={thr}>{vi.breakdown.colLossValue}</th>
                  </tr>
                </thead>
                <tbody>
                  {reportRes.data.map((r) => (
                    <tr key={r.raw_item_id} className="border-t">
                      <td className="px-3 py-2">{r.raw_name} ({resolveUomName(uomNames, r.uom)})</td>
                      <td className="px-3 py-2 text-right tabular-nums">{r.docs}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.raw_qty)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.output_qty)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.loss_qty)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.actual_pct)}%</td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {r.std_pct === null ? vi.breakdown.noStd : `${formatNumber(r.std_pct)}%`}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {r.gap_pct === null ? vi.common.noData : formatNumberSigned(r.gap_pct)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatMoney(r.loss_value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
