import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { getIntercoList } from "@/features/interco/queries";
import type { IntercoStatus } from "@/features/interco/types";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";

const STATUS: Record<IntercoStatus, string> = {
  draft: vi.interco.statusDraft,
  pending_approval: vi.interco.statusPending,
  approved: vi.interco.statusApproved,
  in_transit: vi.interco.statusInTransit,
  received: vi.interco.statusReceived,
  short_pending: vi.interco.statusShortPending,
  closed_short: vi.interco.statusClosedShort,
  cancelled: vi.interco.statusCancelled,
};

/** Nhận hàng liên khách sạn trên điện thoại (Q363): danh sách phiếu đến; nhận MÙ ở màn chi tiết. */
export default async function MobileIntercoPage({ params }: { params: Promise<{ p: string }> }) {
  const { p: propertyId } = await params;
  const supabase = await createClient();
  const { data: myPerms } = await supabase.rpc("my_permissions", { p_property: propertyId });
  if (!(myPerms ?? []).includes("interco.receive")) notFound();
  const res = await getIntercoList(propertyId, "in");
  if (!res.ok) return <ErrorState description={res.error} />;
  const rows = [...res.data.rows].sort((a, b) => Number(b.status === "in_transit") - Number(a.status === "in_transit"));

  return (
    <div className="space-y-3">
      <h1 className="text-xl font-semibold">{vi.interco.mobileTitle}</h1>
      <p className="text-sm text-muted-foreground">{vi.interco.mobileHint}</p>
      {rows.length === 0 ? (
        <EmptyState description={vi.interco.emptyIn} />
      ) : (
        <ul className="space-y-2">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={`/m/${propertyId}/interco/${r.id}`} className="block rounded-xl border bg-card p-4 active:bg-muted">
                <span className="flex items-center justify-between gap-2">
                  <span className="text-base font-semibold">{r.doc_no}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs ${r.status === "in_transit" ? "bg-amber-100 text-amber-900" : "bg-muted"}`}>{STATUS[r.status]}</span>
                </span>
                <span className="mt-1 block text-sm text-muted-foreground">{r.from_property} · {r.business_date} · {vi.interco.lineCount.replace("{n}", String(r.lines))}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
