import Link from "next/link";
import { notFound } from "next/navigation";
import { ErrorState } from "@/components/common/error-state";
import { KeyItemVoidForm } from "@/components/restaurant/keyitem-void-form";
import { PageHeader } from "@/components/shell/page-header";
import { getKeyCountReview } from "@/features/keyitem-count/queries";
import { vi } from "@/i18n/vi";
import { resolveUomName } from "@/lib/uom/names";
import { getUomNames } from "@/lib/uom/server";

function fmt(value: number | null): string {
  return value === null ? "—" : value.toLocaleString("vi-VN", { maximumFractionDigits: 2 });
}

/** Chi tiết một phiếu kiểm kê Key Items: đầu kỳ, nhập, đếm, thực dùng, lý thuyết, lệch, lý do (Q324). */
export default async function KeyCountDetailPage({
  params,
}: {
  params: Promise<{ property: string; sessionId: string }>;
}) {
  const { property: propertyId, sessionId } = await params;
  const [res, uomNames] = await Promise.all([getKeyCountReview(sessionId), getUomNames()]);
  if (!res.ok) {
    if (res.error === vi.keyCount.review.notFound) notFound();
    return <ErrorState description={res.error} />;
  }
  const { session, lines } = res.data;
  const R = vi.keyCount.review;
  const th = "px-3 py-2.5 text-[11px] font-semibold tracking-wider whitespace-nowrap text-muted-foreground uppercase text-right";

  return (
    <div className="flex flex-col gap-4">
      <Link href={`/${propertyId}/restaurant/key-count`} className="text-sm text-muted-foreground hover:underline">
        ← {R.back}
      </Link>
      <PageHeader
        title={`${session.warehouseName} · ${session.businessDate.split("-").reverse().join("/")}`}
        description={`${vi.keyCount.status[session.status]}${session.isBaseline ? ` · ${R.baseline}` : ""}`}
      />
      {session.isBaseline ? <p className="rounded-lg border bg-card p-3 text-sm">{R.baselineNote}</p> : null}
      {session.voidReason ? (
        <p className="rounded-lg border bg-card p-3 text-sm">
          {R.voidedReason}: {session.voidReason}
        </p>
      ) : null}
      <div className="overflow-x-auto rounded-lg border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-muted/40">
            <tr>
              <th className={`${th} text-left`}>{R.item}</th>
              <th className={th}>{R.opening}</th>
              <th className={th}>{R.inQty}</th>
              <th className={th}>{R.counted}</th>
              <th className={th}>{R.actual}</th>
              <th className={th}>{R.theoretical}</th>
              <th className={th}>{R.varianceQty}</th>
              <th className={th}>{R.variancePct}</th>
              <th className={th}>{R.firstCounted}</th>
              <th className={`${th} text-left`}>{R.status}</th>
              <th className={`${th} text-left`}>{R.reasonCol}</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.itemId} className="border-t">
                <td className="px-3 py-3">
                  {l.itemName} <span className="text-xs text-muted-foreground">({resolveUomName(uomNames, l.uom)})</span>
                  <span className="block text-xs text-muted-foreground">
                    {l.itemCode}
                    {l.isExtra ? ` · ${R.extra}` : ""}
                  </span>
                </td>
                <td className="px-3 py-3 text-right">{fmt(l.openingQty)}</td>
                <td className="px-3 py-3 text-right">{fmt(l.inQty)}</td>
                <td className="px-3 py-3 text-right">{fmt(l.countedQty)}</td>
                <td className="px-3 py-3 text-right">{fmt(l.actualQty)}</td>
                <td className="px-3 py-3 text-right">
                  {fmt(l.theoreticalQty)}
                  {l.unconvertedLines > 0 ? <span className="block text-xs text-amber-700">{R.unconverted}</span> : null}
                </td>
                <td className="px-3 py-3 text-right">{fmt(l.varianceQty)}</td>
                <td className="px-3 py-3 text-right">{l.variancePct === null ? "—" : `${l.variancePct.toLocaleString("vi-VN")}%`}</td>
                <td className="px-3 py-3 text-right">{fmt(l.firstCountedQty)}</td>
                <td className="px-3 py-3">{session.isBaseline ? "—" : l.overThreshold ? R.over : R.ok}</td>
                <td className="px-3 py-3">
                  {l.reasonCode ? vi.keyCount.reason[l.reasonCode] : "—"}
                  {l.reasonNote ? <span className="block text-xs text-muted-foreground">{l.reasonNote}</span> : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {session.status !== "voided" ? <KeyItemVoidForm sessionId={session.id} /> : null}
    </div>
  );
}
