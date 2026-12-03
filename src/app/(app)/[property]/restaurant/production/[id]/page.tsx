import Link from "next/link";
import { ErrorState } from "@/components/common/error-state";
import { formatMoney, formatNumber, formatNumberSigned } from "@/components/common/money-text";
import { ProductionDecision } from "@/components/restaurant/production-decision";
import { PageHeader } from "@/components/shell/page-header";
import { getProductionDetail } from "@/features/production/queries";
import { vi } from "@/i18n/vi";
import { resolveUomName } from "@/lib/uom/names";
import { getUomNames } from "@/lib/uom/server";

const STATUS: Record<string, string> = {
  submitted: vi.production.statusSubmitted,
  posted: vi.production.statusPosted,
  rejected: vi.production.statusRejected,
  reversed: vi.production.statusReversed,
};

/** Chi tiết phiếu sản xuất lô: người lập không thấy định mức; người xem/duyệt thấy chênh lệch. */
export default async function ProductionDetailPage({
  params,
}: {
  params: Promise<{ property: string; id: string }>;
}) {
  const { property: propertyId, id } = await params;
  const res = await getProductionDetail(propertyId, id);
  if (!res.ok) return <ErrorState description={res.error} />;
  const { doc, lines, can_approve: canApprove, can_see_std: seeStd } = res.data;
  const uomNames = await getUomNames();
  // Vượt định mức theo GIÁ TRỊ (đã ghi sổ mới có giá trị nguyên liệu/giá vốn thực tế).
  const over =
    seeStd && doc.expected_value !== null && doc.input_value !== null && doc.tolerance_pct !== null &&
    doc.input_value > doc.expected_value * (1 + doc.tolerance_pct / 100);
  // Trước duyệt chưa có giá trị thực tế nên chưa tính được theo giá trị: dùng SỐ LƯỢNG
  // làm dấu báo trước (PRD-05) — dòng nào dùng vượt kỳ vọng quá dung sai thì báo.
  // Đây là chặn trên của quy tắc theo giá trị (tỷ lệ giá trị là trung bình có trọng số
  // của tỷ lệ số lượng nên không có âm tính giả: giá trị vượt thì chắc chắn có dòng
  // vượt số lượng; trường hợp ngược lại có thể dương tính giả khi các dòng lệch trái
  // chiều — quyết định cảnh báo cuối cùng vẫn do RPC lúc duyệt).
  const tol = doc.tolerance_pct;
  const overQty =
    seeStd && doc.status === "submitted" && tol !== null &&
    lines.some(
      (l) =>
        l.expected_qty !== null &&
        l.qty > l.expected_qty * (1 + tol / 100),
    );
  const th = "px-3 py-2 text-right font-medium";

  return (
    <div className="space-y-4">
      <PageHeader title={`${vi.production.detail} ${doc.doc_no}`} description={`${doc.business_date} · ${doc.warehouse_name} · ${STATUS[doc.status] ?? doc.status}`} />
      <Link href={`/${propertyId}/restaurant/production`} className="text-sm underline">{vi.production.back}</Link>

      <dl className="grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
        <div className="rounded-lg border p-3"><dt className="text-muted-foreground">{doc.output_name}</dt><dd className="text-lg font-semibold tabular-nums">{formatNumber(doc.output_qty)} {resolveUomName(uomNames, doc.uom)}</dd></div>
        {seeStd ? <div className="rounded-lg border p-3"><dt className="text-muted-foreground">{vi.production.colInputValue}</dt><dd className="text-lg font-semibold tabular-nums">{doc.input_value === null ? vi.common.noData : formatMoney(doc.input_value)}</dd></div> : null}
        {seeStd ? <div className="rounded-lg border p-3"><dt className="text-muted-foreground">{vi.production.colUnitCost}</dt><dd className="text-lg font-semibold tabular-nums">{doc.output_unit_cost === null ? vi.common.noData : formatMoney(doc.output_unit_cost)}</dd></div> : null}
        {seeStd ? (
          <div className="rounded-lg border p-3">
            <dt className="text-muted-foreground">{vi.production.expectedValue}</dt>
            <dd className="text-lg font-semibold tabular-nums">
              {doc.expected_value === null ? vi.production.noStd : formatMoney(doc.expected_value)}
              {doc.tolerance_pct !== null ? (
                <span className="block text-sm font-normal text-muted-foreground">
                  {vi.production.tolerance}: {formatNumber(doc.tolerance_pct)}%
                </span>
              ) : null}
            </dd>
          </div>
        ) : null}
      </dl>
      {over || overQty ? <p className="text-sm text-destructive">{vi.production.overStd} ({vi.production.tolerance}: {formatNumber(doc.tolerance_pct)}%)</p> : null}
      {doc.note ? <p className="text-sm">{vi.production.note}: {doc.note}</p> : null}
      {doc.decision_note ? <p className="text-sm">{vi.production.decisionNote}: {doc.decision_note}</p> : null}
      <p className="text-sm text-muted-foreground">{vi.production.colBy}: {doc.created_by_name ?? vi.common.noData}</p>

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-3 py-2 text-left font-medium">{vi.production.colItem}</th>
              <th className={th}>{vi.production.colQty}</th>
              {seeStd ? <th className={th}>{vi.production.colStdPerUnit}</th> : null}
              {seeStd ? <th className={th}>{vi.production.colExpected}</th> : null}
              {seeStd ? <th className={th}>{vi.production.colVariance}</th> : null}
              {seeStd ? <th className={th}>{vi.production.colUnitCost}</th> : null}
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.item_id} className="border-t">
                <td className="px-3 py-2">{l.name} ({resolveUomName(uomNames, l.uom)})</td>
                <td className="px-3 py-2 text-right tabular-nums">{formatNumber(l.qty)}</td>
                {seeStd ? <td className="px-3 py-2 text-right tabular-nums">{l.std_qty_per_unit === null ? vi.common.noData : formatNumber(l.std_qty_per_unit)}</td> : null}
                {seeStd ? <td className="px-3 py-2 text-right tabular-nums">{l.expected_qty === null ? vi.common.noData : formatNumber(l.expected_qty)}</td> : null}
                {seeStd ? <td className="px-3 py-2 text-right tabular-nums">{l.variance_qty === null ? vi.common.noData : formatNumberSigned(l.variance_qty)}</td> : null}
                {seeStd ? <td className="px-3 py-2 text-right tabular-nums">{l.unit_cost === null ? vi.common.noData : formatMoney(l.unit_cost)}</td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {canApprove ? <ProductionDecision propertyId={propertyId} id={doc.id} status={doc.status} /> : null}
    </div>
  );
}
