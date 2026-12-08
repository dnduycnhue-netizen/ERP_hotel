import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { formatMoney, formatNumber } from "@/components/common/money-text";
import { LaundryForm } from "@/components/laundry/laundry-form";
import { LaundryVoidButton } from "@/components/laundry/laundry-void-button";
import { PageHeader } from "@/components/shell/page-header";
import { getLaundryList, getLaundryReport } from "@/features/laundry-runs/queries";
import { vi } from "@/i18n/vi";

function vnDate(offsetDays: number): string {
  return new Date(Date.now() + offsetDays * 86400000).toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
}
function validDate(v: string | undefined): v is string {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}
function validPrice(v: string | undefined): v is string {
  return !!v && /^\d{1,10}([.,]\d{1,2})?$/.test(v.trim());
}

/** Giặt nội bộ (Q349): ghi mẻ giặt, danh sách, báo cáo giá giặt trên kg. Chỉ ghi qua RPC; quyền kiểm trong Postgres. */
export default async function LaundryPage({
  params,
  searchParams,
}: {
  params: Promise<{ property: string }>;
  searchParams: Promise<{ from?: string; to?: string; ext?: string }>;
}) {
  const { property: propertyId } = await params;
  const sp = await searchParams;
  const today = vnDate(0);
  const from = validDate(sp.from) ? sp.from : vnDate(-29);
  const to = validDate(sp.to) ? sp.to : today;
  if (from > to) return <ErrorState description={vi.laundry.rangeInvalid} />;
  const ext = validPrice(sp.ext) ? sp.ext.trim().replace(",", ".") : null;

  const listRes = await getLaundryList(propertyId, from, to);
  if (!listRes.ok) return <ErrorState description={listRes.error} />;
  const list = listRes.data;
  const reportRes = list.can_see_all ? await getLaundryReport(propertyId, from, to, ext) : null;
  if (reportRes && !reportRes.ok) return <ErrorState description={reportRes.error} />;
  const report = reportRes?.ok ? reportRes.data : null;

  const th = "px-3 py-2 text-left font-medium";
  const thr = "px-3 py-2 text-right font-medium";
  const saving = report?.totals.saving_vs_external ?? null;

  return (
    <div className="space-y-6">
      <PageHeader title={vi.laundry.title} description={vi.laundry.description} />

      {list.can_record ? <LaundryForm propertyId={propertyId} today={today} /> : null}

      <form method="get" className="flex flex-wrap items-end gap-2">
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.laundry.from}</span>
          <input type="date" name="from" defaultValue={from} className="h-9 rounded-lg border border-border bg-background px-2.5" />
        </label>
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.laundry.to}</span>
          <input type="date" name="to" defaultValue={to} className="h-9 rounded-lg border border-border bg-background px-2.5" />
        </label>
        {list.can_see_all ? (
          <label className="space-y-1 text-sm">
            <span className="block font-medium">{vi.laundry.externalPrice}</span>
            <input name="ext" inputMode="decimal" defaultValue={ext ?? ""} className="h-9 w-40 rounded-lg border border-border bg-background px-2.5" />
          </label>
        ) : null}
        <button type="submit" className="h-9 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted">
          {vi.laundry.view}
        </button>
        <a className="inline-flex h-9 items-center rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted" href={`/api/export/mgmt/laundry?property=${propertyId}&from=${from}&to=${to}`}>
          {vi.mgmtExport.button}
        </a>
      </form>

      {report ? (
        <section className="space-y-3">
          <h2 className="text-base font-semibold">{vi.laundry.reportTitle}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">{vi.laundry.totalWeight}</p>
              <p className="text-lg font-semibold tabular-nums">{formatNumber(report.totals.weight_kg)} kg</p>
              <p className="text-xs text-muted-foreground">{vi.laundry.cyclesTotal.replace("{n}", formatNumber(report.totals.cycles))}</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">{vi.laundry.totalCost}</p>
              <p className="text-lg font-semibold tabular-nums">{formatMoney(report.totals.cost)}</p>
              <p className="text-xs text-muted-foreground">
                {vi.laundry.costSplit
                  .replace("{chem}", formatMoney(report.totals.chemical_cost))
                  .replace("{energy}", formatMoney(report.totals.energy_cost))}
              </p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">{vi.laundry.costPerKg}</p>
              <p className="text-lg font-semibold tabular-nums">{formatMoney(report.totals.cost_per_kg)}</p>
              <p className="text-xs text-muted-foreground">
                {vi.laundry.prevCostPerKg.replace("{prev}", formatMoney(report.totals.prev_cost_per_kg))}
              </p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">{vi.laundry.kgPerRoom}</p>
              <p className="text-lg font-semibold tabular-nums">{formatNumber(report.totals.kg_per_room_sold)}</p>
              <p className="text-xs text-muted-foreground">
                {vi.laundry.costPerRoom.replace("{cost}", formatMoney(report.totals.cost_per_room_sold))} · {vi.laundry.roomsSold.replace("{n}", formatNumber(report.totals.rooms_sold))}
              </p>
            </div>
          </div>
          {saving !== null ? (
            <p className={`rounded-lg border p-3 text-sm ${saving >= 0 ? "border-green-300 bg-green-50 text-green-800" : "border-red-300 bg-red-50 text-red-800"}`}>
              {(saving >= 0 ? vi.laundry.savingPositive : vi.laundry.savingNegative)
                .replace("{ext}", formatMoney(report.totals.external_cost))
                .replace("{amount}", formatMoney(Math.abs(saving)))}
            </p>
          ) : null}
          {report.by_type.length === 0 ? (
            <EmptyState description={vi.laundry.reportEmpty} />
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className={th}>{vi.laundry.loadType}</th>
                    <th className={thr}>{vi.laundry.colRuns}</th>
                    <th className={thr}>{vi.laundry.colWeight}</th>
                    <th className={thr}>{vi.laundry.colShare}</th>
                    <th className={thr}>{vi.laundry.colCost}</th>
                    <th className={thr}>{vi.laundry.colCostPerKg}</th>
                  </tr>
                </thead>
                <tbody>
                  {report.by_type.map((c) => (
                    <tr key={c.load_type} className="border-t">
                      <td className="px-3 py-2">{vi.laundry.types[c.load_type]}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatNumber(c.runs)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatNumber(c.weight_kg)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{c.share_pct === null ? vi.common.noData : `${formatNumber(c.share_pct)}%`}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatMoney(c.cost)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatMoney(c.cost_per_kg)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="text-xs text-muted-foreground">{vi.laundry.noteCost}</p>
        </section>
      ) : null}

      <section className="space-y-2">
        <h2 className="text-base font-semibold">{list.can_see_all ? vi.laundry.listAll : vi.laundry.listMine}</h2>
        {list.rows.length === 0 ? (
          <EmptyState description={vi.laundry.empty} />
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className={th}>{vi.laundry.colDate}</th>
                  <th className={th}>{vi.laundry.loadType}</th>
                  <th className={thr}>{vi.laundry.colWeight}</th>
                  <th className={thr}>{vi.laundry.cycles}</th>
                  <th className={thr}>{vi.laundry.chemical}</th>
                  <th className={thr}>{vi.laundry.energy}</th>
                  <th className={th}>{vi.laundry.colBy}</th>
                  <th className={th}>{vi.laundry.colStatus}</th>
                  <th className={th} />
                </tr>
              </thead>
              <tbody>
                {list.rows.map((r) => {
                  const canVoid = r.status === "active" && (list.can_void_any || (list.can_record && r.created_by === list.me));
                  return (
                    <tr key={r.id} className={`border-t align-top ${r.status === "voided" ? "text-muted-foreground line-through" : ""}`}>
                      <td className="px-3 py-2">{r.business_date}</td>
                      <td className="px-3 py-2">{vi.laundry.types[r.load_type]}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.weight_kg)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.cycles)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatMoney(r.chemical_cost)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatMoney(r.energy_cost)}</td>
                      <td className="px-3 py-2">{r.created_by_name ?? vi.common.noData}</td>
                      <td className="px-3 py-2 no-underline">
                        {r.status === "voided" ? `${vi.laundry.statusVoided}: ${r.void_reason ?? ""}` : vi.laundry.statusActive}
                      </td>
                      <td className="px-3 py-2">{canVoid ? <LaundryVoidButton propertyId={propertyId} id={r.id} /> : null}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
