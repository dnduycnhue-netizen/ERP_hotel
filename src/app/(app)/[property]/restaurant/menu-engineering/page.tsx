import Link from "next/link";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { formatMoney, formatNumber } from "@/components/common/money-text";
import { MenuEngineeringTable, filterMenuRows, menuClassLabel } from "@/components/restaurant/menu-engineering-table";
import { PageHeader } from "@/components/shell/page-header";
import { getMenuEngineering } from "@/features/menu-engineering/queries";
import type { MenuClass } from "@/features/menu-engineering/types";
import { vi } from "@/i18n/vi";
import { cn } from "@/lib/utils";

function vnDate(offsetDays: number): string {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return d.toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
}

function isValidDate(value: string | undefined): boolean {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

const CLASSES: MenuClass[] = ["star", "plowhorse", "puzzle", "dog", "unknown"];

/**
 * Menu Engineering (Q336, M06): phân loại món theo độ phổ biến và lãi gộp
 * trên phần. Chỉ đọc qua RPC `menu_engineering` (quyền
 * `report.view.rpt_fnb_revenue`); mặc định 30 ngày gần nhất.
 */
export default async function MenuEngineeringPage({
  params,
  searchParams,
}: {
  params: Promise<{ property: string }>;
  searchParams: Promise<{ from?: string; to?: string; class?: string }>;
}) {
  const { property: propertyId } = await params;
  const sp = await searchParams;
  const today = vnDate(0);
  const defaultFrom = vnDate(-29);
  const rangeValid =
    isValidDate(sp.from) && isValidDate(sp.to) && (sp.from as string) <= (sp.to as string);
  const from = rangeValid ? (sp.from as string) : defaultFrom;
  const to = rangeValid ? (sp.to as string) : today;
  const cls = sp.class ?? "all";

  const res = await getMenuEngineering(propertyId, from, to);
  if (!res.ok) return <ErrorState description={res.error} />;
  const report = res.data;
  const rows = filterMenuRows(report.rows, cls);
  const baseHref = `/${propertyId}/restaurant/menu-engineering?from=${report.from}&to=${report.to}`;
  const classHref = (c: string) =>
    c === "all" ? baseHref : `${baseHref}&class=${c}`;

  const hints: Array<{ label: string; text: string }> = [
    { label: menuClassLabel("star"), text: vi.menuEng.hintStar },
    { label: menuClassLabel("plowhorse"), text: vi.menuEng.hintPlowhorse },
    { label: menuClassLabel("puzzle"), text: vi.menuEng.hintPuzzle },
    { label: menuClassLabel("dog"), text: vi.menuEng.hintDog },
    { label: menuClassLabel("unknown"), text: vi.menuEng.hintUnknown },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={vi.menuEng.title} description={vi.menuEng.description} />

      <div className="flex flex-wrap items-end gap-3">
        <Link
          href={`/${propertyId}/restaurant/menu-engineering?from=${defaultFrom}&to=${today}`}
          className="rounded-lg border px-3 py-2 text-sm hover:bg-muted"
        >
          {vi.menuEng.last30}
        </Link>
        <form method="get" className="flex flex-wrap items-end gap-2">
          <label className="space-y-1 text-sm">
            <span className="block font-medium">{vi.menuEng.from}</span>
            <input
              type="date"
              name="from"
              defaultValue={report.from}
              className="h-9 rounded-lg border border-border bg-background px-2.5"
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="block font-medium">{vi.menuEng.to}</span>
            <input
              type="date"
              name="to"
              defaultValue={report.to}
              className="h-9 rounded-lg border border-border bg-background px-2.5"
            />
          </label>
          <button
            type="submit"
            className="h-9 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted"
          >
            {vi.menuEng.view}
          </button>
        </form>
      </div>

      <dl className="grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
        <div className="rounded-lg border p-3">
          <dt className="text-muted-foreground">{vi.menuEng.summaryDishes}</dt>
          <dd className="text-lg font-semibold tabular-nums">{formatNumber(report.dishes)}</dd>
        </div>
        <div className="rounded-lg border p-3">
          <dt className="text-muted-foreground">{vi.menuEng.summaryQty}</dt>
          <dd className="text-lg font-semibold tabular-nums">{formatNumber(report.qty_total)}</dd>
        </div>
        <div className="rounded-lg border p-3">
          <dt className="text-muted-foreground">{vi.menuEng.popThreshold.split(":")[0]}</dt>
          <dd className="text-lg font-semibold tabular-nums">
            {report.pop_threshold_pct === null
              ? vi.common.noData
              : vi.menuEng.popThreshold.replace("{n}", formatNumber(report.pop_threshold_pct))}
          </dd>
        </div>
        <div className="rounded-lg border p-3">
          <dt className="text-muted-foreground">{vi.menuEng.cmThreshold.split(":")[0]}</dt>
          <dd className="text-lg font-semibold tabular-nums">
            {report.cm_threshold === null
              ? vi.common.noData
              : vi.menuEng.cmThreshold.replace("{n}", formatMoney(report.cm_threshold))}
          </dd>
        </div>
      </dl>

      <div className="flex flex-wrap gap-1 print:hidden">
        {["all", ...CLASSES].map((c) => {
          const active = cls === c;
          return (
            <Link
              key={c}
              href={classHref(c)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "rounded-lg px-3 py-1.5 text-sm font-medium",
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {c === "all" ? vi.common.all : menuClassLabel(c as MenuClass)}
            </Link>
          );
        })}
      </div>

      {rows.length === 0 ? (
        <EmptyState description={vi.menuEng.empty} />
      ) : (
        <MenuEngineeringTable rows={rows} />
      )}

      <section className="space-y-2 rounded-lg border p-4 text-sm">
        {hints.map((h) => (
          <p key={h.label}>
            <span className="font-medium">{h.label}: </span>
            {h.text}
          </p>
        ))}
      </section>
      <p className="text-sm text-muted-foreground">{vi.menuEng.note}</p>
    </div>
  );
}
