import Link from "next/link";
import { ErrorState } from "@/components/common/error-state";
import { BudgetBoard } from "@/components/finance/budget-board";
import { PageHeader } from "@/components/shell/page-header";
import { getBudget } from "@/features/budget/queries";
import { vi } from "@/i18n/vi";

function vnMonth(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).slice(0, 7);
}

function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

/**
 * Ngân sách chi phí vận hành (Q330, M09c): lập ngân sách theo tháng × khoản mục và so với
 * chi phí thực tế. Chỉ đọc dữ liệu qua RPC `budget_get`; ghi qua `budget_save` / `budget_copy`.
 */
export default async function BudgetPage({
  params,
  searchParams,
}: {
  params: Promise<{ property: string }>;
  searchParams: Promise<{ month?: string }>;
}) {
  const { property: propertyId } = await params;
  const sp = await searchParams;
  const month = sp.month && /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.month) ? sp.month : vnMonth();
  const res = await getBudget(propertyId, month);
  if (!res.ok) return <ErrorState description={res.error} />;
  const base = `/${propertyId}/finance/budget`;

  return (
    <div className="space-y-6">
      <PageHeader title={vi.budget.title} description={vi.budget.description} />
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex gap-2 text-sm">
          <Link href={`${base}?month=${shiftMonth(month, -1)}`} className="rounded-lg border px-3 py-2 hover:bg-muted">
            {vi.budget.prevMonth}
          </Link>
          <Link href={`${base}?month=${shiftMonth(month, 1)}`} className="rounded-lg border px-3 py-2 hover:bg-muted">
            {vi.budget.nextMonth}
          </Link>
        </div>
        <form method="get" className="flex items-end gap-2">
          <label className="space-y-1 text-sm">
            <span className="block font-medium">{vi.budget.monthLabel}</span>
            <input type="month" name="month" defaultValue={month} className="h-9 rounded-lg border border-border bg-background px-2.5" />
          </label>
          <button type="submit" className="h-9 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted">
            {vi.budget.viewMonth}
          </button>
        </form>
      </div>
      <BudgetBoard
        key={`${month}:${res.data.rows.map((r) => `${r.expense_category_id}=${r.budget}`).join(",")}`}
        propertyId={propertyId}
        report={res.data}
        prevMonth={shiftMonth(month, -1)}
      />
    </div>
  );
}
