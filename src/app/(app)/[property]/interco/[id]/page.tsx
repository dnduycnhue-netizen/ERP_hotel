import { notFound } from "next/navigation";
import Link from "next/link";
import { ErrorState } from "@/components/common/error-state";
import { formatMoney, formatNumber } from "@/components/common/money-text";
import { IntercoActions } from "@/components/interco/interco-actions";
import { IntercoReceiveForm } from "@/components/interco/interco-receive-form";
import { PageHeader } from "@/components/shell/page-header";
import { getIntercoDetail } from "@/features/interco/queries";
import { vi } from "@/i18n/vi";
import { resolveUomName } from "@/lib/uom/names";
import { getUomNames } from "@/lib/uom/server";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Chi tiết điều chuyển liên khách sạn (Q359). Phía nhận thuần bị mù số lượng gửi và giá cho đến khi nhận xong. */
export default async function IntercoDetailPage({ params }: { params: Promise<{ property: string; id: string }> }) {
  const { property: propertyId, id } = await params;
  if (!UUID_RE.test(id)) notFound();
  const [res, uomNames] = await Promise.all([getIntercoDetail(id), getUomNames()]);
  if (!res.ok) return <ErrorState description={res.error} />;
  const d = res.data;
  const t = d.transfer;
  const th = "px-3 py-2 text-left font-medium";
  const thr = "px-3 py-2 text-right font-medium";
  const statusLabel: Record<string, string> = {
    draft: vi.interco.statusDraft, pending_approval: vi.interco.statusPending, approved: vi.interco.statusApproved,
    in_transit: vi.interco.statusInTransit, received: vi.interco.statusReceived, short_pending: vi.interco.statusShortPending,
    closed_short: vi.interco.statusClosedShort, cancelled: vi.interco.statusCancelled,
  };
  const showReceive = d.can_receive && t.status === "in_transit";

  return (
    <div className="space-y-4">
      <PageHeader title={`${vi.interco.detailTitle} ${t.doc_no}`} description={`${t.from_property} → ${t.to_property} · ${statusLabel[t.status]}`} />
      <Link className="text-sm underline" href={`/${propertyId}/interco`}>{vi.interco.back}</Link>
      <dl className="grid gap-2 text-sm sm:grid-cols-2">
        <div><dt className="text-muted-foreground">{vi.interco.fromWarehouse}</dt><dd>{t.from_property} — {t.from_warehouse}</dd></div>
        <div><dt className="text-muted-foreground">{vi.interco.toWarehouse}</dt><dd>{t.to_property} — {t.to_warehouse}</dd></div>
        <div><dt className="text-muted-foreground">{vi.interco.colDate}</dt><dd>{t.business_date}</dd></div>
        <div><dt className="text-muted-foreground">{vi.interco.colBy}</dt><dd>{t.created_by_name ?? vi.common.noData}</dd></div>
        {t.markup_pct != null ? <div><dt className="text-muted-foreground">{vi.interco.markup}</dt><dd>{formatNumber(t.markup_pct)}%</dd></div> : null}
        {t.note ? <div className="sm:col-span-2"><dt className="text-muted-foreground">{vi.interco.note}</dt><dd>{t.note}</dd></div> : null}
        {t.reject_reason ? <div className="sm:col-span-2 text-destructive"><dt>{vi.interco.rejectReason}</dt><dd>{t.reject_reason}</dd></div> : null}
        {t.cancel_reason ? <div className="sm:col-span-2"><dt className="text-muted-foreground">{vi.interco.cancelReason}</dt><dd>{t.cancel_reason}</dd></div> : null}
        {t.close_reason ? <div className="sm:col-span-2"><dt className="text-muted-foreground">{vi.interco.closeReason}</dt><dd>{t.close_reason}</dd></div> : null}
      </dl>
      {d.blind && t.status === "in_transit" ? <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">{vi.interco.blindNote}</p> : null}

      {showReceive ? <Link className="text-sm underline" href={`/m/${propertyId}/interco/${id}`}>{vi.interco.openMobile}</Link> : null}
      <IntercoActions propertyId={propertyId} detail={d} />
      {showReceive ? <IntercoReceiveForm propertyId={propertyId} id={id} lines={d.lines} uomNames={uomNames} /> : null}

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className={th}>{vi.interco.item}</th>
              <th className={th}>{vi.interco.lot}</th>
              {!d.blind || t.status !== "in_transit" ? <th className={thr}>{vi.interco.colSent}</th> : null}
              <th className={thr}>{vi.interco.colReceived}</th>
              {!d.blind || ["received", "short_pending", "closed_short"].includes(t.status) ? <th className={thr}>{vi.interco.colPrice}</th> : null}
            </tr>
          </thead>
          <tbody>
            {d.lines.map((l) => (
              <tr key={l.id} className="border-t">
                <td className="px-3 py-2"><span className="font-medium">{l.name}</span> <span className="text-xs text-muted-foreground">{l.code} · {resolveUomName(uomNames, l.uom)}</span></td>
                <td className="px-3 py-2">{l.lot_no ? `${l.lot_no}${l.expiry_date ? ` · ${l.expiry_date}` : ""}` : vi.common.noData}</td>
                {!d.blind || t.status !== "in_transit" ? <td className="px-3 py-2 text-right tabular-nums">{l.sent_qty === null && l.qty_stock === null ? vi.common.noData : formatNumber(l.sent_qty ? l.sent_qty : l.qty_stock)}</td> : null}
                <td className="px-3 py-2 text-right tabular-nums">{l.received_qty === null ? vi.common.noData : formatNumber(l.received_qty)}</td>
                {!d.blind || ["received", "short_pending", "closed_short"].includes(t.status) ? <td className="px-3 py-2 text-right tabular-nums">{l.unit_price === null ? vi.common.noData : formatMoney(l.unit_price)}</td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
