import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { formatNumber } from "@/components/common/money-text";
import { FefoSuggestForm } from "@/components/inventory/fefo-suggest-form";
import { PageHeader } from "@/components/shell/page-header";
import { listInventoryWarehousesAction } from "@/features/inventory/actions";
import { getExpiryReport } from "@/features/expiry/queries";
import { EXPIRY_DAY_OPTIONS, type ExpiryRow } from "@/features/expiry/types";
import { vi } from "@/i18n/vi";
import { cn } from "@/lib/utils";
import { resolveUomName } from "@/lib/uom/names";
import { getUomNames } from "@/lib/uom/server";

function daysLabel(row: ExpiryRow): string {
  if (row.days_left < 0) return vi.expiry.expiredAgo.replace("{n}", String(-row.days_left));
  if (row.days_left === 0) return vi.expiry.today;
  return vi.expiry.daysLeft.replace("{n}", String(row.days_left));
}

/**
 * Hạn dùng (Q326): lô đã/sắp hết hạn theo kho + gợi ý xuất FEFO.
 * Chỉ đọc qua RPC `stock_expiry_report`/`stock_fefo_suggest` (quyền `stock.view_qty`).
 */
export default async function ExpiryPage({
  params,
  searchParams,
}: {
  params: Promise<{ property: string }>;
  searchParams: Promise<{ days?: string; warehouse?: string }>;
}) {
  const { property: propertyId } = await params;
  const uomNames = await getUomNames();
  const sp = await searchParams;
  const requested = Number(sp.days);
  const days = (EXPIRY_DAY_OPTIONS as readonly number[]).includes(requested) ? requested : 30;
  // Mã kho gõ tay sai định dạng thì bỏ qua (xem tất cả kho) thay vì để RPC báo lỗi kiểu dữ liệu.
  const warehouseId =
    sp.warehouse && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sp.warehouse)
      ? sp.warehouse
      : null;

  const [res, warehousesRes] = await Promise.all([
    getExpiryReport(propertyId, days, warehouseId),
    listInventoryWarehousesAction(propertyId),
  ]);
  if (!res.ok) return <ErrorState description={res.error} />;

  const report = res.data;
  const warehouses = warehousesRes.ok ? warehousesRes.data : [];
  const combos = Array.from(
    new Map(
      report.rows.map((r) => [
        `${r.warehouse_id}|${r.item_id}`,
        {
          warehouseId: r.warehouse_id,
          itemId: r.item_id,
          label: `${r.warehouse_name} — ${r.item_code} ${r.item_name} (${resolveUomName(uomNames, r.uom)})`,
        },
      ]),
    ).values(),
  );

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={vi.expiry.title} description={vi.expiry.description} />

      <form method="get" className="flex flex-wrap items-end gap-3">
        <label className="space-y-1 text-sm">
          <span className="block font-medium">
            {vi.expiry.filterDays}
          </span>
          <select name="days" defaultValue={String(days)} className="h-9 rounded-lg border border-border bg-background px-2.5">
            {EXPIRY_DAY_OPTIONS.map((d) => (
              <option key={d} value={d}>
                {d} {vi.expiry.daysUnit}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.expiry.colWarehouse}</span>
          <select name="warehouse" defaultValue={warehouseId ?? ""} className="h-9 rounded-lg border border-border bg-background px-2.5">
            <option value="">{vi.expiry.allWarehouses}</option>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="h-9 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted">
          {vi.expiry.apply}
        </button>
      </form>

      <div className="grid grid-cols-2 gap-3 md:max-w-md">
        <div className="rounded-lg border p-3">
          <p className="text-sm text-muted-foreground">{vi.expiry.cardExpired}</p>
          <p className="text-2xl font-semibold tabular-nums">{report.expired_count}</p>
        </div>
        <div className="rounded-lg border p-3">
          <p className="text-sm text-muted-foreground">{vi.expiry.cardNear}</p>
          <p className="text-2xl font-semibold tabular-nums">{report.near_count}</p>
        </div>
      </div>

      {report.rows.length === 0 ? (
        <EmptyState description={vi.expiry.empty} />
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50 text-left">
                <th className="px-3 py-2 font-medium">{vi.expiry.colWarehouse}</th>
                <th className="px-3 py-2 font-medium">{vi.expiry.colItem}</th>
                <th className="px-3 py-2 font-medium">{vi.expiry.colLot}</th>
                <th className="px-3 py-2 font-medium">{vi.expiry.colExpiry}</th>
                <th className="px-3 py-2 font-medium">{vi.expiry.colDaysLeft}</th>
                <th className="px-3 py-2 text-right font-medium">{vi.expiry.colQty}</th>
                <th className="px-3 py-2 font-medium">{vi.expiry.colStatus}</th>
              </tr>
            </thead>
            <tbody>
              {report.rows.map((r) => (
                <tr key={`${r.warehouse_id}-${r.lot_id}`} className="border-b last:border-0">
                  <td className="px-3 py-2">{r.warehouse_name}</td>
                  <td className="px-3 py-2">
                    {r.item_code} · {r.item_name}
                  </td>
                  <td className="px-3 py-2">{r.lot_no}</td>
                  <td className="px-3 py-2 tabular-nums">{r.expiry_date}</td>
                  <td className="px-3 py-2">{daysLabel(r)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {formatNumber(r.qty)} {resolveUomName(uomNames, r.uom)}
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs font-medium",
                        r.status === "expired" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800",
                      )}
                    >
                      {r.status === "expired" ? vi.expiry.statusExpired : vi.expiry.statusNear}
                    </span>
                    {r.is_next ? (
                      <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-xs font-medium">
                        {vi.expiry.nextTag}
                      </span>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <FefoSuggestForm propertyId={propertyId} combos={combos} />
    </div>
  );
}
