import Link from "next/link";
import { notFound } from "next/navigation";
import { ErrorState } from "@/components/common/error-state";
import { LinenReceiveForm } from "@/components/linen/linen-receive-form";
import { PageHeader } from "@/components/shell/page-header";
import { getLinenBatch } from "@/features/linen/queries";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import { resolveUomName } from "@/lib/uom/names";
import { getUomNames } from "@/lib/uom/server";

const when = (iso: string): string =>
  new Date(iso).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
const fmt = (n: number | null): string => (n === null ? vi.linen.hidden : n.toLocaleString("vi-VN"));

/** Chi tiết phiếu giặt (Q322). Phiếu chưa nhận + người chỉ có quyền nhận: chỉ thấy form đếm mù, không thấy số đã gửi. */
export default async function LinenDetailPage({
  params,
}: {
  params: Promise<{ property: string; batchId: string }>;
}) {
  const { property: propertyId, batchId } = await params;
  const uomNames = await getUomNames();
  const res = await getLinenBatch(batchId);
  if (!res.ok) {
    if (res.error === vi.linen.detail.notFound) notFound();
    return <ErrorState description={res.error} />;
  }
  const b = res.data;
  const supabase = await createClient();
  const { data: myPerms } = await supabase.rpc("my_permissions", { p_property: propertyId });
  const canReceive = new Set(myPerms ?? []).has("linen.receive");
  const D = vi.linen.detail;
  const rows: Array<[string, string]> = [
    [D.laundry, b.laundryName],
    [D.sentBy, b.sentByName ?? D.none],
    [D.sentAt, when(b.sentAt)],
    [D.receivedBy, b.receivedByName ?? D.none],
    [D.receivedAt, b.receivedAt ? when(b.receivedAt) : D.none],
  ];
  return (
    <div className="flex flex-col gap-4">
      <Link href={`/${propertyId}/housekeeping/linen`} className="text-sm text-muted-foreground hover:underline">
        ← {D.back}
      </Link>
      <PageHeader title={b.docNo} description={`${vi.linen.status[b.status]}${b.lossPct !== null ? ` · ${D.lossPct}: ${b.lossPct.toLocaleString("vi-VN")}%` : ""}`} />
      {b.note ? <p className="rounded-lg border bg-card p-4 text-sm">{b.note}</p> : null}
      <dl className="grid grid-cols-2 gap-x-6 gap-y-2 rounded-lg border bg-card p-4 text-sm sm:grid-cols-3">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      {b.cancelReason ? (
        <p className="rounded-lg border bg-card p-4 text-sm">
          <span className="font-medium">{D.cancelReason}:</span> {b.cancelReason}
        </p>
      ) : null}
      {b.status === "sent" && canReceive ? <LinenReceiveForm batchId={b.id} lines={b.lines} /> : null}
      {b.status === "sent" && canReceive ? null : (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-left text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              <tr>
                <th className="px-3 py-2.5">{D.item}</th>
                <th className="px-3 py-2.5">{D.sent}</th>
                <th className="px-3 py-2.5">{D.good}</th>
                <th className="px-3 py-2.5">{D.damaged}</th>
                <th className="px-3 py-2.5">{D.missing}</th>
              </tr>
            </thead>
            <tbody>
              {b.lines.map((l) => (
                <tr key={l.itemId} className="border-t">
                  <td className="px-3 py-2.5">{l.name} ({resolveUomName(uomNames, l.uom)})</td>
                  <td className="px-3 py-2.5">{fmt(l.qtySent)}</td>
                  <td className="px-3 py-2.5">{l.qtyGood === null ? "—" : fmt(l.qtyGood)}</td>
                  <td className="px-3 py-2.5">{l.qtyDamaged === null ? "—" : fmt(l.qtyDamaged)}</td>
                  <td className="px-3 py-2.5">{l.qtyMissing === null ? "—" : fmt(l.qtyMissing)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
