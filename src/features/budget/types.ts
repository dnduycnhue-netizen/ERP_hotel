/** Ngân sách chi phí vận hành (Q330): kiểu dùng chung server/client. */

export type BudgetStatus = "ok" | "warn" | "over" | "no_budget" | "none";

export type BudgetRow = {
  expense_category_id: string | null;
  code: string | null;
  name: string | null;
  budget: number | null;
  actual: number;
  variance: number | null;
  used_pct: number | null;
  forecast: number | null;
  status: BudgetStatus;
  forecast_over: boolean;
};

export type BudgetCategory = { id: string; code: string; name: string };

export type BudgetReport = {
  month: string;
  editable: boolean;
  is_current_month: boolean;
  days_in_month: number;
  days_elapsed: number | null;
  rows: BudgetRow[];
  categories: BudgetCategory[];
  totals: { budget: number; actual: number; variance: number | null; used_pct: number | null };
};

export type BudgetResult<T> = { ok: true; data: T } | { ok: false; error: string };
