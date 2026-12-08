import Link from "next/link";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { formatMoney, formatNumber, formatNumberSigned } from "@/components/common/money-text";
import { PageHeader } from "@/components/shell/page-header";
import { getUsaliReport } from "@/features/usali/queries";
import { vi } from "@/i18n/vi";

function validMonth(v: string | undefined): v is string {
  return !!v && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
}
function pct(v: number | null | undefined, signed = false): string {
  if (v === null || v === undefined) return vi.common.noData;
  return `${signed ? formatNumberSigned(v) : formatNumber(v)}%`;
}

/** Chi phí vận hành theo bộ phận USALI (Q346): chỉ đọc qua RPC, quyền report.view.rpt_opex kiểm trong Postgres. */
export default async function UsaliPage({
  params,
  searchParams,
}: {
  params: Promise<{ property: string }>;
  searchParams: Promise<{ month?: string }>;
}) {
  const { property: propertyId } = await params;
  const sp = await searchParams;
  const monthAdjusted = Boolean(sp.month) && !validMonth(sp.month);
  const res = await getUsaliReport(propertyId, validMonth(sp.month) ? sp.month : null);
  if (!res.ok) return <ErrorState description={res.error} />;
  const { rows, totals, month, prev_month: prevMonth, rooms_sold: roomsSold, has_allocation: hasAlloc } = res.data;

  const th = "px-3 py-2 text-left font-medium";
  const thr = "px-3 py-2 text-right font-medium";

  return (
    <div className="space-y-6">
      <PageHeader title={vi.usali.title} description={vi.usali.description} />
      {monthAdjusted ? <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">{vi.common.monthAdjusted}</p> : null}

      <form method="get" className="flex flex-wrap items-end gap-2">
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.usali.month}</span>
          <input type="month" name="month" defaultValue={month} className="h-9 rounded-lg border border-border bg-background px-2.5" />
        </label>
        <button type="submit" className="h-9 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted">
          {vi.usali.view}
        </button>
        <a className="inline-flex h-9 items-center rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted" href={`/api/export/mgmt/usali?property=${propertyId}&month=${month}`}>
          {vi.mgmtExport.button}
        </a>
        <Link className="ml-auto text-sm underline" href={`/${propertyId}/reports/usali/allocation`}>
          {vi.usali.allocLink}
        </Link>
      </form>

      {rows.length === 0 ? (
        <EmptyState description={vi.usali.empty} />
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className={th}>{vi.usali.colDepartment}</th>
                  <th className={thr}>{vi.usali.colCost}</th>
                  <th className={thr}>{vi.usali.colShare}</th>
                  <th className={thr}>{vi.usali.colPrev.replace("{month}", prevMonth)}</th>
                  <th className={thr}>{vi.usali.colChange}</th>
                  <th className={thr}>{vi.usali.colCpor}</th>
                  {hasAlloc ? (
                    <>
                      <th className={thr}>{vi.usali.colAllocOut}</th>
                      <th className={thr}>{vi.usali.colAllocIn}</th>
                      <th className={thr}>{vi.usali.colAfter}</th>
                      <th className={thr}>{vi.usali.colAfterCpor}</th>
                    </>
                  ) : null}
                  <th className={th}>{vi.usali.colTopCategories}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.department || "_none"} className="border-t align-top">
                    <td className="px-3 py-2 font-medium">{r.department || vi.usali.noDepartment}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatMoney(r.total_cost)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{pct(r.share_pct)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatMoney(r.prev_cost)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{pct(r.change_pct, true)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatMoney(r.cpor)}</td>
                    {hasAlloc ? (
                      <>
                        <td className="px-3 py-2 text-right tabular-nums">{formatMoney(r.allocated_out)}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatMoney(r.allocated_in)}</td>
                        <td className="px-3 py-2 text-right font-medium tabular-nums">{formatMoney(r.after_cost)}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatMoney(r.after_cpor)}</td>
                      </>
                    ) : null}
                    <td className="px-3 py-2 text-xs">
                      {r.categories.length === 0
                        ? vi.common.noData
                        : r.categories.map((c) => `${c.name || vi.usali.noCategory} (${formatMoney(c.total_cost)})`).join("; ")}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t bg-muted/30 font-medium">
                <tr>
                  <td className="px-3 py-2">{vi.usali.totalRow}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatMoney(totals.total_cost)}</td>
                  <td className="px-3 py-2" />
                  <td className="px-3 py-2 text-right tabular-nums">{formatMoney(totals.prev_cost)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{pct(totals.change_pct, true)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatMoney(totals.cpor)}</td>
                  {hasAlloc ? <td className="px-3 py-2" colSpan={4} /> : null}
                  <td className="px-3 py-2" />
                </tr>
              </tfoot>
            </table>
          </div>
          <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
            <li>{vi.usali.noteSource}</li>
            <li>{vi.usali.noteCpor.replace("{rooms}", formatNumber(roomsSold))}</li>
            {hasAlloc ? <li>{vi.usali.allocNote}</li> : null}
            <li>{vi.usali.noteNoRevenue}</li>
          </ul>
        </>
      )}
    </div>
  );
}
