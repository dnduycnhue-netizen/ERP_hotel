import Link from "next/link";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { formatMoney, formatNumber, formatNumberSigned } from "@/components/common/money-text";
import { PageHeader } from "@/components/shell/page-header";
import { getChainCompare } from "@/features/chain-compare/queries";
import type { ChainCompareRow } from "@/features/chain-compare/types";
import { vi } from "@/i18n/vi";

function vnDate(offsetDays: number): string {
  return new Date(Date.now() + offsetDays * 86400000).toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
}
function validDate(v: string | undefined): v is string {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}
function pct(v: number | null | undefined): string {
  return v === null || v === undefined ? vi.common.noData : `${formatNumber(v)}%`;
}

/** Chỉ số cần chú ý nhất của cột: giá trị lớn nhất (xấu nhất) hoặc nhỏ nhất, chỉ khi có từ 2 khách sạn trở lên. */
function worst(rows: ChainCompareRow[], pick: (r: ChainCompareRow) => number | null, high: boolean): string | null {
  const vals = rows.map((r) => ({ id: r.property_id, v: pick(r) })).filter((x): x is { id: string; v: number } => x.v !== null);
  if (vals.length < 2) return null;
  const target = high ? Math.max(...vals.map((x) => x.v)) : Math.min(...vals.map((x) => x.v));
  const hits = vals.filter((x) => x.v === target);
  return hits.length === 1 ? hits[0].id : null;
}

/** So sánh chéo các khách sạn (Q342): chỉ đọc qua RPC; chỉ hiện khách sạn người dùng có quyền. */
export default async function ChainComparePage({
  params,
  searchParams,
}: {
  params: Promise<{ property: string }>;
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const { property: propertyId } = await params;
  const sp = await searchParams;
  const from = validDate(sp.from) ? sp.from : `${vnDate(0).slice(0, 7)}-01`;
  const to = validDate(sp.to) ? sp.to : vnDate(-1);

  const res = await getChainCompare(from, to);
  if (!res.ok) return <ErrorState description={res.error} />;
  const { rows, totals } = res.data;

  const th = "px-3 py-2 text-left font-medium";
  const thr = "px-3 py-2 text-right font-medium";
  const flag = "bg-red-50 font-semibold text-red-700 dark:bg-red-950/40 dark:text-red-300";
  const wCost = worst(rows, (r) => r.fnb_est_actual_pct, true);
  const wOcc = worst(rows, (r) => r.occupancy_pct, false);
  const wWaste = worst(rows, (r) => r.waste_pct_of_fnb, true);
  const wPpr = worst(rows, (r) => r.purchase_per_room_sold, true);
  const wRed = worst(rows, (r) => r.red_alerts_unacked, true);

  return (
    <div className="space-y-6">
      <PageHeader title={vi.chainCompare.title} description={vi.chainCompare.description} />

      <form method="get" className="flex flex-wrap items-end gap-2">
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.chainCompare.from}</span>
          <input type="date" name="from" defaultValue={from} className="h-9 rounded-lg border border-border bg-background px-2.5" />
        </label>
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.chainCompare.to}</span>
          <input type="date" name="to" defaultValue={to} className="h-9 rounded-lg border border-border bg-background px-2.5" />
        </label>
        <button type="submit" className="h-9 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted">
          {vi.chainCompare.view}
        </button>
        <a className="inline-flex h-9 items-center rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted" href={`/api/export/mgmt/chain?from=${res.data.from}&to=${res.data.to}`}>
          {vi.mgmtExport.button}
        </a>
      </form>

      <Link className="inline-block text-sm underline" href={`/${propertyId}/chain-compare/prices?from=${from}&to=${to}`}>{vi.priceCompare.link}</Link>

      {rows.length === 0 ? (
        <EmptyState description={vi.chainCompare.empty} />
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className={th}>{vi.chainCompare.colProperty}</th>
                  <th className={thr}>{vi.chainCompare.colOccupancy}</th>
                  <th className={thr}>{vi.chainCompare.colRoomsSold}</th>
                  <th className={thr}>{vi.chainCompare.colFnbRevenue}</th>
                  <th className={thr}>{vi.chainCompare.colCostPct}</th>
                  <th className={thr}>{vi.chainCompare.colActualPct}</th>
                  <th className={thr}>{vi.chainCompare.colAvt}</th>
                  <th className={thr}>{vi.chainCompare.colPurchase}</th>
                  <th className={thr}>{vi.chainCompare.colPurchasePerRoom}</th>
                  <th className={thr}>{vi.chainCompare.colWaste}</th>
                  <th className={thr}>{vi.chainCompare.colWastePct}</th>
                  <th className={thr}>{vi.chainCompare.colRedAlerts}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.property_id} className="border-t">
                    <td className="px-3 py-2">
                      <span className="font-medium">{r.name}</span>
                      <span className="ml-1 text-xs text-muted-foreground">{r.code}</span>
                    </td>
                    <td className={`px-3 py-2 text-right tabular-nums ${wOcc === r.property_id ? flag : ""}`}>{pct(r.occupancy_pct)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.rooms_sold)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatMoney(r.fnb_revenue)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{pct(r.fnb_cost_pct)}</td>
                    <td className={`px-3 py-2 text-right tabular-nums ${wCost === r.property_id ? flag : ""}`}>{pct(r.fnb_est_actual_pct)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNumberSigned(r.avt_net)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatMoney(r.purchase)}</td>
                    <td className={`px-3 py-2 text-right tabular-nums ${wPpr === r.property_id ? flag : ""}`}>{formatMoney(r.purchase_per_room_sold)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatMoney(r.waste)}</td>
                    <td className={`px-3 py-2 text-right tabular-nums ${wWaste === r.property_id ? flag : ""}`}>{pct(r.waste_pct_of_fnb)}</td>
                    <td className={`px-3 py-2 text-right tabular-nums ${wRed === r.property_id && r.red_alerts_unacked > 0 ? flag : ""}`}>{formatNumber(r.red_alerts_unacked)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t bg-muted/30 font-medium">
                <tr>
                  <td className="px-3 py-2">{vi.chainCompare.totalRow(totals.properties)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{pct(totals.occupancy_pct)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(totals.rooms_sold)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatMoney(totals.fnb_revenue)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{pct(totals.fnb_cost_pct)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{pct(totals.fnb_est_actual_pct)}</td>
                  <td className="px-3 py-2" />
                  <td className="px-3 py-2 text-right tabular-nums">{formatMoney(totals.purchase)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatMoney(totals.purchase_per_room_sold)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatMoney(totals.waste)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{pct(totals.waste_pct_of_fnb)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(totals.red_alerts_unacked)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
            <li>{vi.chainCompare.noteRange(res.data.from, res.data.to)}</li>
            <li>{vi.chainCompare.noteHighlight}</li>
            <li>{vi.chainCompare.noteCost}</li>
            <li>{vi.chainCompare.noteKnown}</li>
            {rows.some((r) => r.fnb_unknown_lines > 0) ? <li>{vi.chainCompare.noteUnknown}</li> : null}
          </ul>
        </>
      )}
    </div>
  );
}
