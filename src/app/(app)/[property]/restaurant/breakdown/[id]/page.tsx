import Link from "next/link";
import { ErrorState } from "@/components/common/error-state";
import { formatMoney, formatNumber, formatNumberSigned } from "@/components/common/money-text";
import { BreakdownDecision } from "@/components/restaurant/breakdown-decision";
import { PageHeader } from "@/components/shell/page-header";
import { getBreakdownDetail } from "@/features/breakdown/queries";
import { vi } from "@/i18n/vi";
import { resolveUomName } from "@/lib/uom/names";
import { getUomNames } from "@/lib/uom/server";

const STATUS: Record<string, string> = {
  submitted: vi.breakdown.statusSubmitted,
  posted: vi.breakdown.statusPosted,
  rejected: vi.breakdown.statusRejected,
  reversed: vi.breakdown.statusReversed,
};

/** Chi tiết biên bản pha lóc: người lập không thấy chuẩn; người xem/duyệt thấy chênh lệch so với chuẩn. */
export default async function BreakdownDetailPage({
  params,
}: {
  params: Promise<{ property: string; id: string }>;
}) {
  const { property: propertyId, id } = await params;
  const res = await getBreakdownDetail(propertyId, id);
  if (!res.ok) return <ErrorState description={res.error} />;
  const { doc, lines, can_approve: canApprove, can_see_std: seeStd } = res.data;
  const uomNames = await getUomNames();
  const uom = resolveUomName(uomNames, doc.uom);
  const below = seeStd && doc.std_pct !== null && doc.tolerance_pct !== null && doc.actual_pct < doc.std_pct - doc.tolerance_pct;
  const th = "px-3 py-2 text-right font-medium";

  return (
    <div className="space-y-4">
      <PageHeader title={`${vi.breakdown.detail} ${doc.doc_no}`} description={`${doc.business_date} · ${doc.warehouse_name} · ${STATUS[doc.status] ?? doc.status}`} />
      <Link href={`/${propertyId}/restaurant/breakdown`} className="text-sm underline">{vi.breakdown.back}</Link>

      <dl className="grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
        <div className="rounded-lg border p-3"><dt className="text-muted-foreground">{doc.raw_name}</dt><dd className="text-lg font-semibold tabular-nums">{formatNumber(doc.raw_qty)} {uom}</dd></div>
        <div className="rounded-lg border p-3"><dt className="text-muted-foreground">{vi.breakdown.colOutQty}</dt><dd className="text-lg font-semibold tabular-nums">{formatNumber(doc.output_qty)} {uom}</dd></div>
        <div className="rounded-lg border p-3"><dt className="text-muted-foreground">{vi.breakdown.colLoss}</dt><dd className="text-lg font-semibold tabular-nums">{formatNumber(doc.loss_qty)} {uom}</dd></div>
        <div className="rounded-lg border p-3"><dt className="text-muted-foreground">{vi.breakdown.yieldActual}</dt><dd className="text-lg font-semibold tabular-nums">{formatNumber(doc.actual_pct)}%</dd></div>
      </dl>

      {seeStd ? (
        <p className={below ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
          {doc.std_pct === null
            ? vi.breakdown.noStd
            : `${vi.breakdown.yieldStd}: ${formatNumber(doc.std_pct)}% · ${vi.breakdown.tolerance}: ${formatNumber(doc.tolerance_pct)}%${below ? ` — ${vi.breakdown.belowStd}` : ""}`}
        </p>
      ) : null}
      {doc.note ? <p className="text-sm">{vi.breakdown.note}: {doc.note}</p> : null}
      {doc.decision_note ? <p className="text-sm">{vi.breakdown.decisionNote}: {doc.decision_note}</p> : null}
      <p className="text-sm text-muted-foreground">{vi.breakdown.colBy}: {doc.created_by_name ?? vi.common.noData}</p>

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-3 py-2 text-left font-medium">{vi.breakdown.colItem}</th>
              <th className={th}>{vi.breakdown.colQty}</th>
              <th className={th}>{vi.breakdown.colPct}</th>
              {seeStd ? <th className={th}>{vi.breakdown.colStdPct}</th> : null}
              {seeStd ? <th className={th}>{vi.breakdown.colExpected}</th> : null}
              {seeStd ? <th className={th}>{vi.breakdown.colVariance}</th> : null}
              {seeStd ? <th className={th}>{vi.breakdown.colUnitCost}</th> : null}
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.item_id} className="border-t">
                <td className="px-3 py-2">{l.name}</td>
                <td className="px-3 py-2 text-right tabular-nums">{formatNumber(l.qty)}</td>
                <td className="px-3 py-2 text-right tabular-nums">{formatNumber(l.pct)}%</td>
                {seeStd ? <td className="px-3 py-2 text-right tabular-nums">{l.std_pct === null ? vi.common.noData : `${formatNumber(l.std_pct)}%`}</td> : null}
                {seeStd ? <td className="px-3 py-2 text-right tabular-nums">{l.expected_qty === null ? vi.common.noData : formatNumber(l.expected_qty)}</td> : null}
                {seeStd ? <td className="px-3 py-2 text-right tabular-nums">{l.variance_qty === null ? vi.common.noData : formatNumberSigned(l.variance_qty)}</td> : null}
                {seeStd ? <td className="px-3 py-2 text-right tabular-nums">{l.unit_cost === null ? vi.common.noData : formatMoney(l.unit_cost)}</td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {canApprove ? <BreakdownDecision propertyId={propertyId} id={doc.id} status={doc.status} /> : null}
    </div>
  );
}
