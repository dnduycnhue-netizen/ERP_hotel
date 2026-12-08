import { notFound } from "next/navigation";
import { ErrorState } from "@/components/common/error-state";
import { formatNumber } from "@/components/common/money-text";
import { IntercoReceiveForm } from "@/components/interco/interco-receive-form";
import { getIntercoDetail } from "@/features/interco/queries";
import { vi } from "@/i18n/vi";
import { resolveUomName } from "@/lib/uom/names";
import { getUomNames } from "@/lib/uom/server";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Chi tiết phiếu đến trên điện thoại (Q363): bên nhận thuần bị mù số gửi và giá; nhập số thực nhận từng dòng. */
export default async function MobileIntercoDetailPage({ params }: { params: Promise<{ p: string; id: string }> }) {
  const { p: propertyId, id } = await params;
  if (!UUID_RE.test(id)) notFound();
  const [res, uomNames] = await Promise.all([getIntercoDetail(id), getUomNames()]);
  if (!res.ok) return <ErrorState description={res.error} />;
  const d = res.data;
  const t = d.transfer;
  if (t.to_property_id !== propertyId) notFound();
  const done = ["received", "short_pending", "closed_short"].includes(t.status);
  const showReceive = d.can_receive && t.status === "in_transit";

  return (
    <div className="space-y-3">
      <h1 className="text-xl font-semibold">{t.doc_no}</h1>
      <p className="text-sm text-muted-foreground">{t.from_property} → {t.to_property} · {t.to_warehouse}</p>
      {d.blind && t.status === "in_transit" ? <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">{vi.interco.blindNote}</p> : null}
      {showReceive ? (
        <IntercoReceiveForm propertyId={propertyId} id={id} lines={d.lines} uomNames={uomNames} />
      ) : (
        <ul className="space-y-2">
          {d.lines.map((l) => (
            <li key={l.id} className="rounded-lg border p-3 text-sm">
              <span className="font-medium">{l.name}</span> <span className="text-xs text-muted-foreground">{l.code}{l.lot_no ? ` · ${l.lot_no}` : ""} · {resolveUomName(uomNames, l.uom)}</span>
              <span className="mt-1 block">{vi.interco.colReceived}: {l.received_qty === null ? vi.common.noData : formatNumber(l.received_qty)}{done && l.sent_qty !== null ? ` · ${vi.interco.colSent}: ${formatNumber(l.sent_qty)}` : ""}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
