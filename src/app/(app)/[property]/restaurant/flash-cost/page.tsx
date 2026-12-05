import Link from "next/link";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { FlashCostPanel } from "@/components/restaurant/flash-cost-panel";
import { PageHeader } from "@/components/shell/page-header";
import { getFnbFlash } from "@/features/fnb-flash/queries";
import { vi } from "@/i18n/vi";

function vnDate(offsetDays: number): string {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return d.toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
}

function isValidDate(value: string | undefined): boolean {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** "2026-12-03" → "03/12/2026" (chỉ hiển thị; tham số URL vẫn dùng ISO). */
function formatDateVn(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

/**
 * Flash cost F&B (Q337, M06): doanh thu và giá vốn lý thuyết trong một
 * ngày và lũy kế tháng, kèm ước tính giá vốn thực tế sau AvT. Chỉ đọc qua
 * RPC `fnb_flash` (quyền `report.view.rpt_fnb_revenue`); mặc định hôm qua.
 */
export default async function FlashCostPage({
  params,
  searchParams,
}: {
  params: Promise<{ property: string }>;
  searchParams: Promise<{ date?: string }>;
}) {
  const { property: propertyId } = await params;
  const sp = await searchParams;
  const yesterday = vnDate(-1);
  const date = isValidDate(sp.date) ? (sp.date as string) : null;

  const res = await getFnbFlash(propertyId, date);
  if (!res.ok) return <ErrorState description={res.error} />;
  const report = res.data;
  const noRevenue = report.day.revenue === 0 && report.mtd.revenue === 0;

  return (
    <div className="space-y-6">
      <PageHeader title={vi.fnbFlash.title} description={vi.fnbFlash.description} />

      <div className="flex flex-wrap items-end gap-3">
        <Link
          href={`/${propertyId}/restaurant/flash-cost?date=${yesterday}`}
          className="rounded-lg border px-3 py-2 text-sm hover:bg-muted"
        >
          {vi.fnbFlash.yesterday}
        </Link>
        <form method="get" className="flex items-end gap-2">
          <label className="space-y-1 text-sm">
            <span className="block font-medium">{vi.fnbFlash.dateLabel}</span>
            <input
              type="date"
              name="date"
              defaultValue={report.date}
              className="h-9 rounded-lg border border-border bg-background px-2.5"
            />
          </label>
          <button
            type="submit"
            className="h-9 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted"
          >
            {vi.fnbFlash.view}
          </button>
        </form>
      </div>

      {noRevenue ? (
        <EmptyState description={vi.fnbFlash.empty} />
      ) : (
        <>
          <FlashCostPanel
            title={vi.fnbFlash.dayTitle.replace("{date}", formatDateVn(report.date))}
            period={report.day}
          />
          <FlashCostPanel
            title={vi.fnbFlash.mtdTitle.replace("{from}", formatDateVn(report.month_from))}
            period={report.mtd}
          />
        </>
      )}
      <p className="text-sm text-muted-foreground">{vi.fnbFlash.note}</p>
    </div>
  );
}
