import Link from "next/link";
import { notFound } from "next/navigation";
import { ErrorState } from "@/components/common/error-state";
import { SpiritVoidForm } from "@/components/restaurant/spirit-void-form";
import { PageHeader } from "@/components/shell/page-header";
import { getSpiritReview } from "@/features/spirit-weigh/queries";
import { vi } from "@/i18n/vi";

function fmt(value: number | null): string {
  return value === null ? "—" : value.toLocaleString("vi-VN", { maximumFractionDigits: 1 });
}

/** Chi tiết một phiên cân rượu: ml đầu kỳ, nhập, còn, thực dùng, lý thuyết, lệch (Q310). */
export default async function SpiritWeighDetailPage({
  params,
}: {
  params: Promise<{ property: string; sessionId: string }>;
}) {
  const { property: propertyId, sessionId } = await params;
  const res = await getSpiritReview(sessionId);
  if (!res.ok) {
    if (res.error === vi.spiritWeigh.review.notFound) notFound();
    return <ErrorState description={res.error} />;
  }
  const { session, lines } = res.data;
  const R = vi.spiritWeigh.review;
  const th = "px-3 py-2.5 text-[11px] font-semibold tracking-wider whitespace-nowrap text-muted-foreground uppercase text-right";

  return (
    <div className="flex flex-col gap-4">
      <Link
        href={`/${propertyId}/restaurant/spirit-weigh`}
        className="text-sm text-muted-foreground hover:underline"
      >
        ← {R.back}
      </Link>
      <PageHeader
        title={`${session.warehouseName} · ${session.businessDate.split("-").reverse().join("/")}`}
        description={`${vi.spiritWeigh.status[session.status]}${session.isBaseline ? ` · ${R.baseline}` : ""}`}
      />
      {session.isBaseline ? (
        <p className="rounded-lg border bg-card p-3 text-sm">{R.baselineNote}</p>
      ) : null}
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
              <th className={th}>{R.inMl}</th>
              <th className={th}>{R.counted}</th>
              <th className={th}>{R.actual}</th>
              <th className={th}>{R.theoretical}</th>
              <th className={th}>{R.varianceMl}</th>
              <th className={th}>{R.variancePct}</th>
              <th className={th}>{R.firstCounted}</th>
              <th className={`${th} text-left`}>{R.status}</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.itemId} className="border-t">
                <td className="px-3 py-3">
                  {l.itemName}
                  <span className="block text-xs text-muted-foreground">{l.itemCode}</span>
                </td>
                <td className="px-3 py-3 text-right">{fmt(l.openingMl)}</td>
                <td className="px-3 py-3 text-right">{fmt(l.inMl)}</td>
                <td className="px-3 py-3 text-right">{fmt(l.countedMl)}</td>
                <td className="px-3 py-3 text-right">{fmt(l.actualMl)}</td>
                <td className="px-3 py-3 text-right">
                  {fmt(l.theoreticalMl)}
                  {l.unconvertedLines > 0 ? (
                    <span className="block text-xs text-amber-700">{R.unconverted}</span>
                  ) : null}
                </td>
                <td className="px-3 py-3 text-right">{fmt(l.varianceMl)}</td>
                <td className="px-3 py-3 text-right">
                  {l.variancePct === null ? "—" : `${l.variancePct.toLocaleString("vi-VN")}%`}
                </td>
                <td className="px-3 py-3 text-right">{fmt(l.firstCountedMl)}</td>
                <td className="px-3 py-3">
                  {session.isBaseline ? "—" : l.overThreshold ? R.over : R.ok}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {session.status !== "voided" ? <SpiritVoidForm sessionId={session.id} /> : null}
    </div>
  );
}
