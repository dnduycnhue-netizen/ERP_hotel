import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { formatNumber, formatNumberSigned } from "@/components/common/money-text";
import { LinenCountVoid } from "@/components/linen/linen-count-void";
import { LinenParEditor } from "@/components/linen/linen-par-editor";
import { PageHeader } from "@/components/shell/page-header";
import { getLinenParList, getLinenStockReport } from "@/features/linen-stock/queries";
import type { LinenStockRow } from "@/features/linen-stock/types";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import { resolveUomName } from "@/lib/uom/names";
import { getUomNames } from "@/lib/uom/server";
import { cn } from "@/lib/utils";

const STATUS: Record<LinenStockRow["status"], { label: string; cls: string }> = {
  ok: { label: vi.linenStock.statusOk, cls: "bg-green-100 text-green-800" },
  below_par: { label: vi.linenStock.statusBelow, cls: "bg-red-100 text-red-800" },
  no_par: { label: vi.linenStock.statusNoPar, cls: "bg-muted text-foreground" },
  no_count: { label: vi.linenStock.statusNoCount, cls: "bg-muted text-foreground" },
};

/**
 * Tồn đồ vải và mức par (Q331, M07e): báo cáo thiếu so với par, thay đổi giữa 2 lần đếm,
 * đối chiếu thiếu/hỏng khai báo khi gửi giặt. Người chỉ có quyền đếm (mù) gặp 404.
 */
export default async function LinenStockPage({
  params,
}: {
  params: Promise<{ property: string }>;
}) {
  const { property: propertyId } = await params;
  const supabase = await createClient();
  const { data: myPerms } = await supabase.rpc("my_permissions", { p_property: propertyId });
  const perms = new Set(myPerms ?? []);
  const canSee =
    perms.has("linen.manage") || perms.has("linen.view") || perms.has("linen.send") || perms.has("linen.par.manage");
  if (!canSee) notFound();

  const [reportRes, parRes, uomNames] = await Promise.all([
    getLinenStockReport(propertyId),
    getLinenParList(propertyId),
    getUomNames(),
  ]);
  if (!reportRes.ok) return <ErrorState description={reportRes.error} />;
  if (!parRes.ok) return <ErrorState description={parRes.error} />;
  const report = reportRes.data;
  const base = `/${propertyId}/housekeeping/linen`;
  const th = "px-3 py-2 text-right font-medium";

  return (
    <div className="space-y-6">
      <PageHeader title={vi.linenStock.title} description={vi.linenStock.description} />
      <div className="flex gap-2 text-sm">
        <Link href={base} className="rounded-lg border px-3 py-2 hover:bg-muted">
          {vi.linen.title}
        </Link>
        {perms.has("linen.count") ? (
          <Link href={`${base}/count`} className="rounded-lg border px-3 py-2 hover:bg-muted">
            {vi.linenStock.countTab}
          </Link>
        ) : null}
      </div>

      <p className="text-sm text-muted-foreground">
        {report.last_count_date
          ? vi.linenStock.lastCount
              .replace("{date}", report.last_count_date)
              .replace("{by}", report.last_count_by ? ` — ${report.last_count_by}` : "")
          : vi.linenStock.noCount}
      </p>
      {report.last_count_note ? (
        <p className="whitespace-pre-line text-sm">
          {vi.linenStock.lastCountNote.replace("{note}", report.last_count_note)}
        </p>
      ) : null}

      {report.items.length === 0 ? (
        <EmptyState description={vi.linenStock.empty} />
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50 text-left">
                <th className="px-3 py-2 font-medium">{vi.linenStock.colItem}</th>
                <th className={th}>{vi.linenStock.colPar}</th>
                <th className={th}>{vi.linenStock.colLast}</th>
                <th className={th}>{vi.linenStock.colShortfall}</th>
                <th className={th}>{vi.linenStock.colPrev}</th>
                <th className={th}>{vi.linenStock.colChange}</th>
                <th className={th}>{vi.linenStock.colMissing}</th>
                <th className={th}>{vi.linenStock.colDamaged}</th>
                <th className={th}>{vi.linenStock.colUnexplained}</th>
                <th className="px-3 py-2 font-medium">{vi.linenStock.colStatus}</th>
              </tr>
            </thead>
            <tbody>
              {report.items.map((r) => (
                <tr key={r.item_id} className="border-b last:border-0">
                  <td className="px-3 py-2">
                    {r.name}
                    <span className="ml-1 text-muted-foreground">({resolveUomName(uomNames, r.uom)})</span>
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.par_qty)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.last_qty)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.shortfall)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.prev_qty)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumberSigned(r.change)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.reported_missing)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.reported_damaged)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.unexplained)}</td>
                  <td className="px-3 py-2">
                    <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", STATUS[r.status].cls)}>
                      {STATUS[r.status].label}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-sm text-muted-foreground">{vi.linenStock.unexplainedNote}</p>

      {report.can_void && report.last_count_id ? (
        <LinenCountVoid propertyId={propertyId} countId={report.last_count_id} />
      ) : null}

      {parRes.data.items.length > 0 ? (
        <LinenParEditor
          propertyId={propertyId}
          items={parRes.data.items}
          uomNames={uomNames}
          editable={parRes.data.editable}
        />
      ) : null}
    </div>
  );
}
