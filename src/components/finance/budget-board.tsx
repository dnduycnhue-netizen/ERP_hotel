"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { formatMoney, formatMoneySigned, formatNumber } from "@/components/common/money-text";
import { Button } from "@/components/ui/button";
import { copyBudgetAction, saveBudgetAction } from "@/features/budget/actions";
import type { BudgetReport, BudgetStatus } from "@/features/budget/types";
import { vi } from "@/i18n/vi";
import { cn } from "@/lib/utils";

const STATUS_LABEL: Record<BudgetStatus, string> = {
  ok: vi.budget.statusOk,
  warn: vi.budget.statusWarn,
  over: vi.budget.statusOver,
  no_budget: vi.budget.statusNoBudget,
  none: "",
};

const STATUS_CLASS: Record<BudgetStatus, string> = {
  ok: "bg-green-100 text-green-800",
  warn: "bg-amber-100 text-amber-800",
  over: "bg-red-100 text-red-800",
  no_budget: "bg-muted text-foreground",
  none: "",
};

/**
 * So sánh ngân sách với thực tế + soạn ngân sách (Q330). Mọi số tiền do Postgres tính;
 * quyền, khóa tháng đã qua, khoản mục hợp lệ do RPC kiểm — UI chỉ ẩn nút khi `editable` = false.
 */
export function BudgetBoard({
  propertyId,
  report: reportIn,
  prevMonth,
  tooFar = false,
}: {
  propertyId: string;
  report: BudgetReport;
  prevMonth: string;
  /** Tháng xa quá 12 tháng tới: chỉ xem (RPC chặn lưu; báo trước thay vì lỗi chung). */
  tooFar?: boolean;
}) {
  const report = tooFar ? { ...reportIn, editable: false } : reportIn;
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const initial: Record<string, string> = Object.fromEntries(
    report.rows
      .filter((r) => r.expense_category_id !== null && r.budget !== null)
      .map((r) => [r.expense_category_id as string, String(r.budget)]),
  );
  const [edit, setEdit] = useState<Record<string, string>>(initial);
  const [pick, setPick] = useState("");

  const categoryName = new Map(report.categories.map((c) => [c.id, `${c.code} — ${c.name}`]));
  const available = report.categories.filter((c) => !(c.id in edit));

  function save() {
    const ids = new Set([...Object.keys(initial), ...Object.keys(edit)]);
    const lines = [...ids]
      .filter((id) => (edit[id] ?? "") !== (initial[id] ?? ""))
      .map((id) => ({
        categoryId: id,
        amount: (edit[id] ?? "").trim() === "" ? null : (edit[id] ?? "").trim(),
      }));
    setError(null);
    setInfo(null);
    if (lines.length === 0) {
      setInfo(vi.budget.noChanges);
      return;
    }
    startTransition(async () => {
      const res = await saveBudgetAction({ propertyId, month: report.month, lines });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setInfo(res.data.message);
      router.refresh();
    });
  }

  function copyPrev() {
    setError(null);
    setInfo(null);
    startTransition(async () => {
      const res = await copyBudgetAction({ propertyId, from: prevMonth, to: report.month });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setInfo(res.data.message);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
        <div className="rounded-lg border p-3">
          <dt className="text-muted-foreground">{vi.budget.totalBudget}</dt>
          <dd className="text-lg font-semibold tabular-nums">{formatMoney(report.totals.budget)}</dd>
        </div>
        <div className="rounded-lg border p-3">
          <dt className="text-muted-foreground">{vi.budget.totalActual}</dt>
          <dd className="text-lg font-semibold tabular-nums">{formatMoney(report.totals.actual)}</dd>
        </div>
        <div className="rounded-lg border p-3">
          <dt className="text-muted-foreground">{vi.budget.totalVariance}</dt>
          <dd className="text-lg font-semibold tabular-nums">{formatMoneySigned(report.totals.variance)}</dd>
        </div>
        <div className="rounded-lg border p-3">
          <dt className="text-muted-foreground">{vi.budget.totalUsed}</dt>
          <dd className="text-lg font-semibold tabular-nums">
            {report.totals.used_pct === null ? vi.common.noData : `${formatNumber(report.totals.used_pct)}%`}
          </dd>
        </div>
      </dl>

      {report.rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{vi.budget.empty}</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50 text-left">
                <th className="px-3 py-2 font-medium">{vi.budget.colCategory}</th>
                <th className="px-3 py-2 text-right font-medium">{vi.budget.colBudget}</th>
                <th className="px-3 py-2 text-right font-medium">{vi.budget.colActual}</th>
                <th className="px-3 py-2 text-right font-medium">{vi.budget.colVariance}</th>
                <th className="px-3 py-2 text-right font-medium">{vi.budget.colUsed}</th>
                {report.is_current_month ? (
                  <th className="px-3 py-2 text-right font-medium">{vi.budget.colForecast}</th>
                ) : null}
                <th className="px-3 py-2 font-medium">{vi.budget.colStatus}</th>
              </tr>
            </thead>
            <tbody>
              {report.rows.map((r) => (
                <tr key={r.expense_category_id ?? "none"} className="border-b last:border-0">
                  <td className="px-3 py-2">
                    {r.expense_category_id === null ? vi.budget.uncategorized : `${r.code} — ${r.name}`}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatMoney(r.budget)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatMoney(r.actual)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatMoneySigned(r.variance)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {r.used_pct === null ? vi.common.noData : `${formatNumber(r.used_pct)}%`}
                  </td>
                  {report.is_current_month ? (
                    <td className="px-3 py-2 text-right tabular-nums">{formatMoney(r.forecast)}</td>
                  ) : null}
                  <td className="px-3 py-2">
                    {r.status !== "none" ? (
                      <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", STATUS_CLASS[r.status])}>
                        {STATUS_LABEL[r.status]}
                      </span>
                    ) : null}
                    {r.forecast_over ? (
                      <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                        {vi.budget.forecastOver}
                      </span>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ul className="space-y-1 text-sm text-muted-foreground">
        <li>{vi.budget.actualNote}</li>
        {report.is_current_month ? <li>{vi.budget.forecastNote}</li> : null}
      </ul>

      {report.categories.length > 0 ? (
        <section className="space-y-3 rounded-lg border bg-card p-4">
          <div>
            <h2 className="text-base font-semibold">
              {vi.budget.editorTitle} — {report.month}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {report.editable ? vi.budget.editorHint : tooFar ? vi.budget.tooFarNote : vi.budget.readOnlyNote}
            </p>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {Object.keys(edit).map((id) => (
              <label key={id} className="space-y-1 text-sm">
                <span className="block font-medium">{categoryName.get(id) ?? id}</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={edit[id]}
                  disabled={!report.editable || pending}
                  onChange={(e) => setEdit((prev) => ({ ...prev, [id]: e.target.value }))}
                  className="h-9 w-full rounded-lg border border-border bg-background px-2.5 tabular-nums"
                />
              </label>
            ))}
          </div>
          {report.editable ? (
            <>
              <div className="flex flex-wrap items-end gap-2">
                <label className="min-w-64 space-y-1 text-sm">
                  <span className="block font-medium">{vi.budget.addCategory}</span>
                  <select
                    value={pick}
                    onChange={(e) => setPick(e.target.value)}
                    className="h-9 w-full rounded-lg border border-border bg-background px-2"
                  >
                    <option value="">{vi.budget.pickCategory}</option>
                    {available.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} — {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <Button
                  type="button"
                  variant="outline"
                  disabled={pick === "" || pending}
                  onClick={() => {
                    setEdit((prev) => ({ ...prev, [pick]: "" }));
                    setPick("");
                  }}
                >
                  {vi.budget.add}
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button type="button" disabled={pending} onClick={save}>
                  {vi.budget.save}
                </Button>
                <Button type="button" variant="outline" disabled={pending} onClick={copyPrev}>
                  {vi.budget.copyFrom}
                </Button>
                <span className="text-sm text-muted-foreground">{vi.budget.copyHint}</span>
              </div>
            </>
          ) : null}
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          {info ? <p className="text-sm text-muted-foreground">{info}</p> : null}
        </section>
      ) : null}
    </div>
  );
}
