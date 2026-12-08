import Link from "next/link";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { PriceVarianceTable } from "@/components/procurement/price-variance-table";
import { PageHeader } from "@/components/shell/page-header";
import { getPriceVariance } from "@/features/price-variance/queries";
import { vi } from "@/i18n/vi";
import { resolvePriceVarianceRange } from "@/lib/price-variance/range";
import { getUomNames } from "@/lib/uom/server";

function vnDate(offsetDays: number): string {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return d.toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
}

/**
 * Biến động giá nhập (Q335/W2-A): giá nhập thực tế từng mặt hàng trong kỳ
 * qua RPC `price_variance` (quyền `stock.view_value`); mặc định 30 ngày
 * gần nhất. Ngày sai/quá 365 ngày → về mặc định (không trang lỗi).
 */
export default async function PriceVariancePage({
  params,
  searchParams,
}: {
  params: Promise<{ property: string }>;
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const { property: propertyId } = await params;
  const sp = await searchParams;
  const today = vnDate(0);
  const { from, to } = resolvePriceVarianceRange(sp.from, sp.to, today);
  const rangeAdjusted = Boolean((sp.from && sp.from !== from) || (sp.to && sp.to !== to));
  const [res, uomNames] = await Promise.all([
    getPriceVariance(propertyId, from, to),
    getUomNames(),
  ]);
  if (!res.ok) return <ErrorState description={res.error} />;
  const report = res.data;
  const base = `/${propertyId}/procurement/price-variance`;

  return (
    <div className="space-y-6">
      {rangeAdjusted ? <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">{vi.common.rangeAdjusted}</p> : null}
      <PageHeader title={vi.priceVariance.title} description={vi.priceVariance.description} />

      <div className="flex flex-wrap items-end gap-3">
        <Link
          href={`${base}?from=${vnDate(-29)}&to=${today}`}
          className="rounded-lg border px-3 py-2 text-sm hover:bg-muted"
        >
          {vi.priceVariance.last30}
        </Link>
        <Link
          href={`${base}?from=${vnDate(-89)}&to=${today}`}
          className="rounded-lg border px-3 py-2 text-sm hover:bg-muted"
        >
          {vi.priceVariance.last90}
        </Link>
        <form method="get" className="flex flex-wrap items-end gap-2">
          <label className="space-y-1 text-sm">
            <span className="block font-medium">{vi.priceVariance.from}</span>
            <input
              type="date"
              name="from"
              defaultValue={from}
              className="h-9 rounded-lg border border-border bg-background px-2.5"
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="block font-medium">{vi.priceVariance.to}</span>
            <input
              type="date"
              name="to"
              defaultValue={to}
              className="h-9 rounded-lg border border-border bg-background px-2.5"
            />
          </label>
          <button
            type="submit"
            className="h-9 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted"
          >
            {vi.priceVariance.view}
          </button>
        </form>
      </div>

      <p className="text-sm text-muted-foreground">
        {vi.priceVariance.prevPeriod
          .replace("{from}", report.prev_from)
          .replace("{to}", report.prev_to)}
      </p>

      {report.rows.length === 0 ? (
        <EmptyState description={vi.priceVariance.empty} />
      ) : (
        <PriceVarianceTable rows={report.rows} uomNames={uomNames} />
      )}
      <p className="text-sm text-muted-foreground">{vi.priceVariance.note}</p>
    </div>
  );
}
