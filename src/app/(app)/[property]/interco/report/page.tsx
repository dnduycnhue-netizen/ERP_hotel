import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { formatMoney } from "@/components/common/money-text";
import { PageHeader } from "@/components/shell/page-header";
import { IntercoSettlePanel } from "@/components/interco/interco-settle-panel";
import { getIntercoLedger, getIntercoMargin, getIntercoSettleList } from "@/features/interco/queries";
import { vi } from "@/i18n/vi";

function vnDate(offsetDays: number): string {
  return new Date(Date.now() + offsetDays * 86400000).toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
}
function validDate(v: string | undefined): v is string {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

/** Công nợ nội bộ giữa các pháp nhân (Q359): chỉ đọc; quyền interco.view kiểm trong Postgres. */
export default async function IntercoReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ property: string }>;
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const { property: propertyId } = await params;
  const sp = await searchParams;
  const to = validDate(sp.to) ? sp.to : vnDate(0);
  const from = validDate(sp.from) ? sp.from : `${to.slice(0, 7)}-01`;
  if (from > to) return <ErrorState description={vi.interco.rangeInvalid} />;
  const [res, settle, margin] = await Promise.all([getIntercoLedger(propertyId, from, to), getIntercoSettleList(propertyId), getIntercoMargin(propertyId, from, to)]);
  const th = "px-3 py-2 text-left font-medium";
  const thr = "px-3 py-2 text-right font-medium";

  return (
    <div className="space-y-4">
      <PageHeader title={vi.interco.reportTitle} description={vi.interco.reportDescription} />
      <form method="get" className="flex flex-wrap items-end gap-2">
        <label className="space-y-1 text-sm"><span className="block font-medium">{vi.interco.from}</span><input type="date" name="from" defaultValue={from} className="h-9 rounded-lg border border-border bg-background px-2.5" /></label>
        <label className="space-y-1 text-sm"><span className="block font-medium">{vi.interco.to}</span><input type="date" name="to" defaultValue={to} className="h-9 rounded-lg border border-border bg-background px-2.5" /></label>
        <button type="submit" className="h-9 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted">{vi.interco.view}</button>
        <a className="inline-flex h-9 items-center rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted" href={`/api/export/mgmt/interco?property=${propertyId}&from=${from}&to=${to}`}>{vi.interco.exportExcel}</a>
      </form>
      {!res.ok ? (
        <ErrorState description={res.error} />
      ) : res.data.pairs.length === 0 ? (
        <EmptyState description={vi.interco.reportEmpty} />
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50"><tr><th className={th}>{vi.interco.counterparty}</th><th className={thr}>{vi.interco.receivable}</th><th className={thr}>{vi.interco.collected}</th><th className={thr}>{vi.interco.outstandingReceivable}</th><th className={thr}>{vi.interco.payable}</th><th className={thr}>{vi.interco.paid}</th><th className={thr}>{vi.interco.outstandingPayable}</th><th className={thr}>{vi.interco.net}</th></tr></thead>
              <tbody>
                {res.data.pairs.map((p) => (
                  <tr key={p.counterparty_entity_id} className="border-t"><td className="px-3 py-2">{p.counterparty}</td><td className="px-3 py-2 text-right tabular-nums">{formatMoney(p.receivable)}</td><td className="px-3 py-2 text-right tabular-nums">{formatMoney(p.collected)}</td><td className="px-3 py-2 text-right tabular-nums">{formatMoney(p.outstanding_receivable)}</td><td className="px-3 py-2 text-right tabular-nums">{formatMoney(p.payable)}</td><td className="px-3 py-2 text-right tabular-nums">{formatMoney(p.paid)}</td><td className="px-3 py-2 text-right tabular-nums">{formatMoney(p.outstanding_payable)}</td><td className="px-3 py-2 text-right font-medium tabular-nums">{formatMoney(p.net)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50"><tr><th className={th}>{vi.interco.colDoc}</th><th className={th}>{vi.interco.counterparty}</th><th className={th}>{vi.interco.direction}</th><th className={thr}>{vi.interco.amount}</th><th className={th}>{vi.interco.entryDate}</th><th className={th}>{vi.interco.dueDate}</th></tr></thead>
              <tbody>
                {res.data.docs.map((g, i) => (
                  <tr key={`${g.transfer_id}-${i}`} className="border-t"><td className="px-3 py-2">{g.doc_no}</td><td className="px-3 py-2">{g.counterparty}</td><td className="px-3 py-2">{{ receivable: vi.interco.receivable, payable: vi.interco.payable, collected: vi.interco.dirCollected, paid: vi.interco.dirPaid }[g.direction]}</td><td className="px-3 py-2 text-right tabular-nums">{formatMoney(g.amount)}</td><td className="px-3 py-2">{g.entry_date}</td><td className="px-3 py-2">{g.due_date}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground">{vi.interco.reportNote}</p>
        </>
      )}
      <section className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">{vi.interco.marginTitle}</h2>
          <a className="inline-flex h-9 items-center rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted" href={`/api/export/mgmt/interco-margin?property=${propertyId}&from=${from}&to=${to}`}>{vi.interco.exportExcel}</a>
        </div>
        {!margin.ok ? (
          <ErrorState description={margin.error} />
        ) : margin.data.pairs.length === 0 ? (
          <EmptyState description={vi.interco.marginEmpty} />
        ) : (
          <>
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50"><tr><th className={th}>{vi.interco.counterparty}</th><th className={thr}>{vi.interco.marginRevenue}</th><th className={thr}>{vi.interco.marginCost}</th><th className={thr}>{vi.interco.marginProfit}</th><th className={thr}>{vi.interco.marginPct}</th></tr></thead>
                <tbody>
                  {margin.data.pairs.map((p) => (
                    <tr key={p.counterparty_entity_id} className="border-t"><td className="px-3 py-2">{p.counterparty}</td><td className="px-3 py-2 text-right tabular-nums">{formatMoney(p.revenue)}</td><td className="px-3 py-2 text-right tabular-nums">{formatMoney(p.cost)}</td><td className="px-3 py-2 text-right font-medium tabular-nums">{formatMoney(p.margin)}</td><td className="px-3 py-2 text-right tabular-nums">{p.margin_pct === null ? vi.common.noData : `${p.margin_pct}%`}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50"><tr><th className={th}>{vi.interco.colDoc}</th><th className={th}>{vi.interco.counterparty}</th><th className={th}>{vi.interco.marginReceivedDate}</th><th className={thr}>{vi.interco.marginMarkup}</th><th className={thr}>{vi.interco.marginRevenue}</th><th className={thr}>{vi.interco.marginCost}</th><th className={thr}>{vi.interco.marginProfit}</th></tr></thead>
                <tbody>
                  {margin.data.docs.map((d) => (
                    <tr key={d.transfer_id} className="border-t"><td className="px-3 py-2">{d.doc_no}</td><td className="px-3 py-2">{d.counterparty}</td><td className="px-3 py-2">{d.received_date}</td><td className="px-3 py-2 text-right tabular-nums">{d.markup_pct}%</td><td className="px-3 py-2 text-right tabular-nums">{formatMoney(d.revenue)}</td><td className="px-3 py-2 text-right tabular-nums">{formatMoney(d.cost)}</td><td className="px-3 py-2 text-right font-medium tabular-nums">{formatMoney(d.margin)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-muted-foreground">{vi.interco.marginNote}</p>
          </>
        )}
      </section>
      {settle.ok ? <IntercoSettlePanel propertyId={propertyId} data={settle.data} today={vnDate(0)} /> : null}
    </div>
  );
}
