import Link from "next/link";
import { ErrorState } from "@/components/common/error-state";
import { PageHeader } from "@/components/shell/page-header";
import { listSpiritReview } from "@/features/spirit-weigh/queries";
import { vi } from "@/i18n/vi";

/** Danh sách phiên cân rượu quầy bar cho quản lý (Q310, M-08). RPC tự kiểm `spirit.weigh.review`. */
export default async function SpiritWeighListPage({
  params,
  searchParams,
}: {
  params: Promise<{ property: string }>;
  searchParams: Promise<{ only?: string }>;
}) {
  const { property: propertyId } = await params;
  const { only } = await searchParams;
  const onlyOver = only === "over";

  const res = await listSpiritReview(propertyId, null, null);
  if (!res.ok) return <ErrorState description={res.error} />;
  const sessions = onlyOver ? res.data.filter((s) => s.overCount > 0) : res.data;
  const R = vi.spiritWeigh.review;
  const th = "px-3 py-2.5 text-[11px] font-semibold tracking-wider whitespace-nowrap text-muted-foreground uppercase";

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={vi.spiritWeigh.reviewTitle} description={vi.spiritWeigh.reviewDescription} />
      <div className="flex gap-2 text-sm">
        <Link
          href={`/${propertyId}/restaurant/spirit-weigh`}
          aria-current={onlyOver ? undefined : "page"}
          className="rounded-full border px-3 py-1.5 font-medium"
        >
          {R.all}
        </Link>
        <Link
          href={`/${propertyId}/restaurant/spirit-weigh?only=over`}
          aria-current={onlyOver ? "page" : undefined}
          className="rounded-full border px-3 py-1.5 font-medium"
        >
          {R.onlyOver}
        </Link>
      </div>
      {sessions.length === 0 ? (
        <p className="rounded-lg border bg-card p-6 text-sm text-muted-foreground">{R.empty}</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-left">
              <tr>
                <th className={th}>{R.date}</th>
                <th className={th}>{R.warehouse}</th>
                <th className={th}>{R.status}</th>
                <th className={`${th} text-right`}>{R.lines}</th>
                <th className={`${th} text-right`}>{R.overCount}</th>
                <th className={th}>{R.submittedBy}</th>
                <th className={th} />
              </tr>
            </thead>
            <tbody>
              {sessions.map((s) => (
                <tr key={s.id} className="border-t hover:bg-muted/40">
                  <td className="px-3 py-3">{s.businessDate.split("-").reverse().join("/")}</td>
                  <td className="px-3 py-3">{s.warehouseName}</td>
                  <td className="px-3 py-3">
                    {vi.spiritWeigh.status[s.status]}
                    {s.isBaseline ? ` · ${R.baseline}` : ""}
                  </td>
                  <td className="px-3 py-3 text-right">{s.lines}</td>
                  <td className="px-3 py-3 text-right">{s.overCount}</td>
                  <td className="px-3 py-3">{s.submittedByName ?? "—"}</td>
                  <td className="px-3 py-3">
                    <Link
                      href={`/${propertyId}/restaurant/spirit-weigh/${s.id}`}
                      className="font-medium text-primary hover:underline"
                    >
                      {R.open}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
