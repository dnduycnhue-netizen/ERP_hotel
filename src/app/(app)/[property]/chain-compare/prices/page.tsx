import Link from "next/link";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { formatMoney, formatNumber } from "@/components/common/money-text";
import { PageHeader } from "@/components/shell/page-header";
import { getPriceCompare } from "@/features/chain-compare/queries";
import { vi } from "@/i18n/vi";

function vnDate(offsetDays: number): string {
  return new Date(Date.now() + offsetDays * 86400000).toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
}
function validDate(v: string | undefined): v is string {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

/** Đối chiếu giá nhập giữa các khách sạn (Q375): chỉ đọc qua RPC `price_compare`; quyền kiểm từng khách sạn trong Postgres. */
export default async function PriceComparePage({
  params,
  searchParams,
}: {
  params: Promise<{ property: string }>;
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const { property: propertyId } = await params;
  const sp = await searchParams;
  const from = validDate(sp.from) ? sp.from : `${vnDate(0).slice(0, 7)}-01`;
  const to = validDate(sp.to) ? sp.to : vnDate(0);
  const res = from > to ? null : await getPriceCompare(from, to);
  const th = "px-3 py-2 text-left font-medium";
  const thr = "px-3 py-2 text-right font-medium";

  return (
    <div className="space-y-4">
      <PageHeader title={vi.priceCompare.title} description={vi.priceCompare.description} />
      <form method="get" className="flex flex-wrap items-end gap-2">
        <label className="space-y-1 text-sm"><span className="block font-medium">{vi.chainCompare.from}</span><input type="date" name="from" defaultValue={from} className="h-9 rounded-lg border border-border bg-background px-2.5" /></label>
        <label className="space-y-1 text-sm"><span className="block font-medium">{vi.chainCompare.to}</span><input type="date" name="to" defaultValue={to} className="h-9 rounded-lg border border-border bg-background px-2.5" /></label>
        <button type="submit" className="h-9 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted">{vi.chainCompare.view}</button>
      </form>
      <Link className="inline-block text-sm underline" href={`/${propertyId}/chain-compare`}>{vi.priceCompare.back}</Link>
      {res === null ? (
        <ErrorState description={vi.interco.rangeInvalid} />
      ) : !res.ok ? (
        <ErrorState description={res.error} />
      ) : res.data.rows.length === 0 ? (
        <EmptyState description={vi.priceCompare.empty} />
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className={th}>{vi.priceCompare.colItem}</th>
                  {res.data.properties.map((p) => (<th key={p.id} className={thr}>{p.name}</th>))}
                  <th className={thr}>{vi.priceCompare.colMin}</th>
                  <th className={thr}>{vi.priceCompare.colMax}</th>
                  <th className={thr}>{vi.priceCompare.colSpread}</th>
                </tr>
              </thead>
              <tbody>
                {res.data.rows.map((r) => (
                  <tr key={r.item_id} className="border-t">
                    <td className="px-3 py-2"><span className="font-medium">{r.name}</span> <span className="text-xs text-muted-foreground">{r.code} · {r.uom}</span></td>
                    {res.data.properties.map((p) => {
                      const c = r.cells.find((x) => x.property_id === p.id);
                      const best = r.n_properties >= 2 && r.cheapest_property_id === p.id;
                      return (
                        <td key={p.id} className={`px-3 py-2 text-right tabular-nums ${best ? "bg-green-50 font-semibold text-green-700 dark:bg-green-950/40 dark:text-green-300" : ""}`}>
                          {c ? formatMoney(c.avg_price) : ""}
                        </td>
                      );
                    })}
                    <td className="px-3 py-2 text-right tabular-nums">{formatMoney(r.min_price)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatMoney(r.max_price)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{r.spread_pct === null ? vi.common.noData : `${formatNumber(r.spread_pct)}%`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
            <li>{vi.priceCompare.noteRange(res.data.from, res.data.to)}</li>
            <li>{vi.priceCompare.noteCheapest}</li>
          </ul>
        </>
      )}
    </div>
  );
}
