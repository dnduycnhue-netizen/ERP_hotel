import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { formatMoney, formatNumber, formatNumberSigned } from "@/components/common/money-text";
import { GarbageForm } from "@/components/garbage/garbage-form";
import { GarbageVoidButton } from "@/components/garbage/garbage-void-button";
import { PageHeader } from "@/components/shell/page-header";
import { getGarbageList, getGarbageReport } from "@/features/garbage/queries";
import { vi } from "@/i18n/vi";

function vnDate(offsetDays: number): string {
  return new Date(Date.now() + offsetDays * 86400000).toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
}
function validDate(v: string | undefined): v is string {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

/** Nhật ký rác thải (Q348): ghi cân rác, danh sách, báo cáo. Chỉ ghi qua RPC; quyền kiểm trong Postgres. */
export default async function GarbagePage({
  params,
  searchParams,
}: {
  params: Promise<{ property: string }>;
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const { property: propertyId } = await params;
  const sp = await searchParams;
  const today = vnDate(0);
  const from = validDate(sp.from) ? sp.from : vnDate(-29);
  const to = validDate(sp.to) ? sp.to : today;
  if (from > to) return <ErrorState description={vi.garbage.rangeInvalid} />;

  const listRes = await getGarbageList(propertyId, from, to);
  if (!listRes.ok) return <ErrorState description={listRes.error} />;
  const list = listRes.data;
  const reportRes = list.can_see_all ? await getGarbageReport(propertyId, from, to) : null;
  if (reportRes && !reportRes.ok) return <ErrorState description={reportRes.error} />;
  const report = reportRes?.ok ? reportRes.data : null;

  const th = "px-3 py-2 text-left font-medium";
  const thr = "px-3 py-2 text-right font-medium";

  return (
    <div className="space-y-6">
      <PageHeader title={vi.garbage.title} description={vi.garbage.description} />

      {list.can_record ? <GarbageForm propertyId={propertyId} today={today} /> : null}

      <form method="get" className="flex flex-wrap items-end gap-2">
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.garbage.from}</span>
          <input type="date" name="from" defaultValue={from} className="h-9 rounded-lg border border-border bg-background px-2.5" />
        </label>
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.garbage.to}</span>
          <input type="date" name="to" defaultValue={to} className="h-9 rounded-lg border border-border bg-background px-2.5" />
        </label>
        <button type="submit" className="h-9 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted">
          {vi.garbage.view}
        </button>
        <a className="inline-flex h-9 items-center rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted" href={`/api/export/mgmt/garbage?property=${propertyId}&from=${from}&to=${to}`}>
          {vi.mgmtExport.button}
        </a>
      </form>

      {report ? (
        <section className="space-y-3">
          <h2 className="text-base font-semibold">{vi.garbage.reportTitle}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">{vi.garbage.totalWeight}</p>
              <p className="text-lg font-semibold tabular-nums">{formatNumber(report.totals.weight_kg)} kg</p>
              <p className="text-xs text-muted-foreground">
                {vi.garbage.vsPrev.replace("{prev}", formatNumber(report.totals.prev_weight_kg)).replace(
                  "{pct}",
                  report.totals.weight_change_pct === null ? vi.common.noData : `${formatNumberSigned(report.totals.weight_change_pct)}%`,
                )}
              </p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">{vi.garbage.totalFee}</p>
              <p className="text-lg font-semibold tabular-nums">{formatMoney(report.totals.fee_amount)}</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">{vi.garbage.kgPerRoom}</p>
              <p className="text-lg font-semibold tabular-nums">{formatNumber(report.totals.kg_per_room_sold)}</p>
              <p className="text-xs text-muted-foreground">{vi.garbage.roomsSold.replace("{n}", formatNumber(report.totals.rooms_sold))}</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">{vi.garbage.feePerRoom}</p>
              <p className="text-lg font-semibold tabular-nums">{formatMoney(report.totals.fee_per_room_sold)}</p>
            </div>
          </div>
          {report.by_category.length === 0 ? (
            <EmptyState description={vi.garbage.reportEmpty} />
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className={th}>{vi.garbage.category}</th>
                    <th className={thr}>{vi.garbage.colEntries}</th>
                    <th className={thr}>{vi.garbage.colWeight}</th>
                    <th className={thr}>{vi.garbage.colShare}</th>
                    <th className={thr}>{vi.garbage.colFee}</th>
                  </tr>
                </thead>
                <tbody>
                  {report.by_category.map((c) => (
                    <tr key={c.category} className="border-t">
                      <td className="px-3 py-2">{vi.garbage.categories[c.category]}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatNumber(c.entries)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatNumber(c.weight_kg)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{c.share_pct === null ? vi.common.noData : `${formatNumber(c.share_pct)}%`}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatMoney(c.fee_amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}

      <section className="space-y-2">
        <h2 className="text-base font-semibold">{list.can_see_all ? vi.garbage.listAll : vi.garbage.listMine}</h2>
        {list.rows.length === 0 ? (
          <EmptyState description={vi.garbage.empty} />
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className={th}>{vi.garbage.colDate}</th>
                  <th className={th}>{vi.garbage.category}</th>
                  <th className={thr}>{vi.garbage.colWeight}</th>
                  <th className={thr}>{vi.garbage.colFee}</th>
                  <th className={th}>{vi.garbage.collector}</th>
                  <th className={th}>{vi.garbage.colBy}</th>
                  <th className={th}>{vi.garbage.colStatus}</th>
                  <th className={th} />
                </tr>
              </thead>
              <tbody>
                {list.rows.map((r) => {
                  const canVoid = r.status === "active" && (list.can_void_any || (list.can_record && r.created_by === list.me));
                  return (
                    <tr key={r.id} className={`border-t align-top ${r.status === "voided" ? "text-muted-foreground line-through" : ""}`}>
                      <td className="px-3 py-2">{r.business_date}</td>
                      <td className="px-3 py-2">{vi.garbage.categories[r.category]}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.weight_kg)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatMoney(r.fee_amount)}</td>
                      <td className="px-3 py-2">{r.collector ?? vi.common.noData}</td>
                      <td className="px-3 py-2">{r.created_by_name ?? vi.common.noData}</td>
                      <td className="px-3 py-2 no-underline">
                        {r.status === "voided" ? `${vi.garbage.statusVoided}: ${r.void_reason ?? ""}` : vi.garbage.statusActive}
                      </td>
                      <td className="px-3 py-2">{canVoid ? <GarbageVoidButton propertyId={propertyId} id={r.id} /> : null}</td>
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
