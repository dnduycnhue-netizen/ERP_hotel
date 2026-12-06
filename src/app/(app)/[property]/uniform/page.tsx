import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { formatMoney, formatNumber } from "@/components/common/money-text";
import { PageHeader } from "@/components/shell/page-header";
import { UniformForm } from "@/components/uniform/uniform-form";
import { UniformRowActions } from "@/components/uniform/uniform-row-actions";
import { getUniformList, getUniformReport } from "@/features/uniform/queries";
import type { UniformStatus } from "@/features/uniform/types";
import { vi } from "@/i18n/vi";

function vnDate(offsetDays: number): string {
  return new Date(Date.now() + offsetDays * 86400000).toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
}

const STATUSES: UniformStatus[] = ["issued", "returned", "lost", "voided"];
const STATUS_LABEL: Record<UniformStatus, string> = {
  issued: vi.uniform.statusIssued,
  returned: vi.uniform.statusReturned,
  lost: vi.uniform.statusLost,
  voided: vi.uniform.statusVoided,
};

/** Sổ cấp phát đồng phục (Q350): cấp, trả, mất, hủy, báo cáo đang giữ. Chỉ ghi qua RPC; quyền kiểm trong Postgres. */
export default async function UniformPage({
  params,
  searchParams,
}: {
  params: Promise<{ property: string }>;
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const { property: propertyId } = await params;
  const sp = await searchParams;
  const status = STATUSES.includes(sp.status as UniformStatus) ? (sp.status as UniformStatus) : null;
  const q = sp.q?.trim().slice(0, 60) || null;
  const today = vnDate(0);

  const listRes = await getUniformList(propertyId, status, q);
  if (!listRes.ok) return <ErrorState description={listRes.error} />;
  const list = listRes.data;
  const reportRes = list.can_see_all ? await getUniformReport(propertyId, vnDate(-89), today) : null;
  if (reportRes && !reportRes.ok) return <ErrorState description={reportRes.error} />;
  const report = reportRes?.ok ? reportRes.data : null;

  const th = "px-3 py-2 text-left font-medium";
  const thr = "px-3 py-2 text-right font-medium";

  return (
    <div className="space-y-6">
      <PageHeader title={vi.uniform.title} description={vi.uniform.description} />

      {list.can_issue ? <UniformForm propertyId={propertyId} today={today} /> : null}

      {report ? (
        <section className="space-y-3">
          <h2 className="text-base font-semibold">{vi.uniform.reportTitle}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">{vi.uniform.holdingQty}</p>
              <p className="text-lg font-semibold tabular-nums">{formatNumber(report.totals.holding_qty)}</p>
              <p className="text-xs text-muted-foreground">{vi.uniform.holdingEmployees.replace("{n}", formatNumber(report.totals.holding_employees))}</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">{vi.uniform.holdingValue}</p>
              <p className="text-lg font-semibold tabular-nums">{formatMoney(report.totals.holding_value)}</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">{vi.uniform.lostQty}</p>
              <p className="text-lg font-semibold tabular-nums">{formatNumber(report.totals.lost_qty)}</p>
              <p className="text-xs text-muted-foreground">{vi.uniform.lostValue.replace("{v}", formatMoney(report.totals.lost_value))}</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">{vi.uniform.lostDeduction}</p>
              <p className="text-lg font-semibold tabular-nums">{formatMoney(report.totals.lost_deduction)}</p>
            </div>
          </div>
          {report.holding.length === 0 ? (
            <EmptyState description={vi.uniform.holdingEmpty} />
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className={th}>{vi.uniform.employee}</th>
                    <th className={th}>{vi.uniform.department}</th>
                    <th className={thr}>{vi.uniform.qty}</th>
                    <th className={thr}>{vi.uniform.colValue}</th>
                    <th className={th}>{vi.uniform.colOldest}</th>
                    <th className={thr}>{vi.uniform.colDaysHeld}</th>
                  </tr>
                </thead>
                <tbody>
                  {report.holding.map((h) => (
                    <tr key={h.employee_code} className="border-t">
                      <td className="px-3 py-2">{h.employee_name} <span className="text-xs text-muted-foreground">{h.employee_code}</span></td>
                      <td className="px-3 py-2">{h.department ?? vi.common.noData}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatNumber(h.qty)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatMoney(h.value)}</td>
                      <td className="px-3 py-2">{h.oldest_issued}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatNumber(h.days_held)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="text-xs text-muted-foreground">{vi.uniform.noteReport}</p>
        </section>
      ) : null}

      <form method="get" className="flex flex-wrap items-end gap-2">
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.uniform.colStatus}</span>
          <select name="status" defaultValue={status ?? ""} className="h-9 rounded-lg border border-border bg-background px-2.5">
            <option value="">{vi.uniform.allStatuses}</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{STATUS_LABEL[s]}</option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.uniform.search}</span>
          <input name="q" defaultValue={q ?? ""} maxLength={60} className="h-9 rounded-lg border border-border bg-background px-2.5" />
        </label>
        <button type="submit" className="h-9 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted">
          {vi.uniform.view}
        </button>
        <a className="inline-flex h-9 items-center rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted" href={`/api/export/mgmt/uniform?property=${propertyId}${status ? `&status=${status}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}`}>
          {vi.mgmtExport.button}
        </a>
      </form>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">{list.can_see_all ? vi.uniform.listAll : vi.uniform.listMine}</h2>
        {list.rows.length === 0 ? (
          <EmptyState description={vi.uniform.empty} />
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className={th}>{vi.uniform.colIssued}</th>
                  <th className={th}>{vi.uniform.employee}</th>
                  <th className={th}>{vi.uniform.itemName}</th>
                  <th className={thr}>{vi.uniform.qty}</th>
                  <th className={thr}>{vi.uniform.unitValue}</th>
                  <th className={th}>{vi.uniform.colStatus}</th>
                  <th className={th}>{vi.uniform.colBy}</th>
                  <th className={th} />
                </tr>
              </thead>
              <tbody>
                {list.rows.map((r) => {
                  const mine = r.created_by === list.me;
                  return (
                    <tr key={r.id} className="border-t align-top">
                      <td className="px-3 py-2">{r.issued_date}</td>
                      <td className="px-3 py-2">{r.employee_name} <span className="text-xs text-muted-foreground">{r.employee_code}</span></td>
                      <td className="px-3 py-2">{r.item_name}{r.size ? ` (${r.size})` : ""}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.qty)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatMoney(r.unit_value)}</td>
                      <td className="px-3 py-2">
                        {STATUS_LABEL[r.status]}
                        {r.status === "lost" ? ` — ${vi.uniform.deductionShort} ${formatMoney(r.deduction_amount)}` : ""}
                        {r.resolve_note && r.status !== "returned" ? <span className="block text-xs text-muted-foreground">{r.resolve_note}</span> : null}
                      </td>
                      <td className="px-3 py-2">{r.created_by_name ?? vi.common.noData}</td>
                      <td className="px-3 py-2">
                        {r.status === "issued" ? (
                          <UniformRowActions
                            propertyId={propertyId}
                            id={r.id}
                            canIssue={list.can_issue}
                            canVoid={list.can_manage || (list.can_issue && mine)}
                            canManage={list.can_manage}
                          />
                        ) : null}
                      </td>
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
