import { ErrorState } from "@/components/common/error-state";
import { LinenBoard } from "@/components/linen/linen-board";
import { PageHeader } from "@/components/shell/page-header";
import { getLinenSummary, listLinenBatches, listLinenItems } from "@/features/linen/queries";
import { vi } from "@/i18n/vi";

const fmt = (n: number): string => n.toLocaleString("vi-VN");

/** Đồ vải giặt (Q322): gửi giặt, nhận lại đếm mù, hao hụt. Quyền/SoD/che số lượng do RPC; nút bọc `useCan`. */
export default async function LinenPage({
  params,
}: {
  params: Promise<{ property: string }>;
}) {
  const { property: propertyId } = await params;
  const [res, items, summary] = await Promise.all([
    listLinenBatches(propertyId),
    listLinenItems(propertyId),
    getLinenSummary(propertyId),
  ]);
  if (!res.ok) return <ErrorState description={res.error} />;
  const S = vi.linen.summary;
  const th = "px-3 py-2.5 text-[11px] font-semibold tracking-wider whitespace-nowrap text-muted-foreground uppercase";
  return (
    <div className="space-y-4">
      <PageHeader title={vi.linen.title} description={vi.linen.description} />
      <LinenBoard propertyId={propertyId} batches={res.data} items={items} />
      {summary ? (
        <section className="space-y-2">
          <h2 className="text-base font-semibold">{S.title}</h2>
          {summary.length === 0 ? (
            <p className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">{S.empty}</p>
          ) : (
            <div className="overflow-x-auto rounded-lg border bg-card">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left">
                  <tr>
                    <th className={th}>{S.item}</th>
                    <th className={th}>{S.sent}</th>
                    <th className={th}>{S.good}</th>
                    <th className={th}>{S.damaged}</th>
                    <th className={th}>{S.missing}</th>
                    <th className={th}>{S.lossPct}</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.map((r) => (
                    <tr key={r.itemId} className="border-t">
                      <td className="px-3 py-2.5">{r.name}</td>
                      <td className="px-3 py-2.5">{fmt(r.sent)}</td>
                      <td className="px-3 py-2.5">{fmt(r.good)}</td>
                      <td className="px-3 py-2.5">{fmt(r.damaged)}</td>
                      <td className="px-3 py-2.5">{fmt(r.missing)}</td>
                      <td className="px-3 py-2.5">{r.lossPct === null ? "—" : `${fmt(r.lossPct)}%`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
