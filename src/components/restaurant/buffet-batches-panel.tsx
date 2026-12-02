"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { formatMoney, formatNumber } from "@/components/common/money-text";
import { Button } from "@/components/ui/button";
import {
  recordBuffetBatchAction,
  saveBuffetLeftoverAction,
  voidBuffetBatchAction,
} from "@/features/buffet-batches/actions";
import type { BuffetBatchesSummary } from "@/features/buffet-batches/types";
import { vi } from "@/i18n/vi";

const inputClass =
  "min-h-11 w-full rounded-lg border border-border bg-background px-2.5 text-base";

/**
 * Mẻ nấu + số phần thừa + giá vốn thật của một phiên buffet (Q325).
 * Dùng chung desktop và mobile; quyền ghi do RPC kiểm (`restaurant.buffet.manage`),
 * UI chỉ ẩn nút khi `canManage` = false. Mọi con số tiền do Postgres tính.
 */
export function BuffetBatchesPanel({
  propertyId,
  summary,
  canManage,
}: {
  propertyId: string;
  summary: BuffetBatchesSummary;
  canManage: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const sessionId = summary.session_id;
  const live = summary.status === "planned" || summary.status === "open";
  const canRecord = canManage && live;
  const canLeftover = canManage && summary.status !== "cancelled";

  const [recipeId, setRecipeId] = useState(summary.lines[0]?.recipe_id ?? "");
  const [portions, setPortions] = useState("");
  const [note, setNote] = useState("");
  const [voidingId, setVoidingId] = useState<string | null>(null);
  const [voidReason, setVoidReason] = useState("");
  const [leftover, setLeftover] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      summary.lines.map((l) => [
        l.recipe_id,
        l.leftover_portions === null ? "" : String(l.leftover_portions),
      ]),
    ),
  );

  function run(task: () => Promise<{ ok: boolean; error?: string; message?: string }>) {
    setError(null);
    setInfo(null);
    startTransition(async () => {
      const res = await task();
      if (!res.ok) {
        setError(res.error ?? vi.buffetBatches.error);
        return;
      }
      setInfo(res.message ?? null);
      router.refresh();
    });
  }

  function addBatch() {
    run(async () => {
      const res = await recordBuffetBatchAction({
        propertyId,
        sessionId,
        recipeId,
        portions: portions.trim() === "" ? null : portions,
        note: note.trim() === "" ? null : note,
      });
      if (res.ok) {
        setPortions("");
        setNote("");
        return { ok: true, message: res.data.message };
      }
      return res;
    });
  }

  function voidBatch(batchId: string) {
    run(async () => {
      const res = await voidBuffetBatchAction({
        propertyId,
        sessionId,
        batchId,
        reason: voidReason,
      });
      if (res.ok) {
        setVoidingId(null);
        setVoidReason("");
        return { ok: true, message: res.data.message };
      }
      return res;
    });
  }

  function saveLeftover() {
    const lines = summary.lines
      .filter((l) => l.cooked_portions > 0 && (leftover[l.recipe_id] ?? "").trim() !== "")
      .map((l) => ({ recipeId: l.recipe_id, portions: leftover[l.recipe_id] ?? "" }));
    if (lines.length === 0) {
      setError(vi.buffetBatches.leftoverEmpty);
      setInfo(null);
      return;
    }
    run(async () => {
      const res = await saveBuffetLeftoverAction({ propertyId, sessionId, lines });
      return res.ok ? { ok: true, message: res.data.message } : res;
    });
  }

  const cookedLines = summary.lines.filter((l) => l.cooked_portions > 0);

  return (
    <section className="space-y-4 rounded-lg border bg-card p-4">
      <div>
        <h2 className="text-base font-semibold">{vi.buffetBatches.title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{vi.buffetBatches.hint}</p>
      </div>

      {summary.lines.length > 0 ? (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50 text-left">
                <th className="px-3 py-2 font-medium">{vi.buffetBatches.colDish}</th>
                <th className="px-3 py-2 text-right font-medium">{vi.buffetBatches.colPlanned}</th>
                <th className="px-3 py-2 text-right font-medium">{vi.buffetBatches.colBatches}</th>
                <th className="px-3 py-2 text-right font-medium">{vi.buffetBatches.colCooked}</th>
                <th className="px-3 py-2 text-right font-medium">{vi.buffetBatches.colLeftover}</th>
                <th className="px-3 py-2 text-right font-medium">{vi.buffetBatches.colEaten}</th>
                <th className="px-3 py-2 text-right font-medium">{vi.buffetBatches.colUnitCost}</th>
                <th className="px-3 py-2 text-right font-medium">{vi.buffetBatches.colCostCooked}</th>
                <th className="px-3 py-2 text-right font-medium">{vi.buffetBatches.colCostWaste}</th>
              </tr>
            </thead>
            <tbody>
              {summary.lines.map((l) => (
                <tr key={l.recipe_id} className="border-b last:border-0">
                  <td className="px-3 py-2">{l.recipe_name}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(l.planned_qty)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(l.batch_count)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(l.cooked_portions)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(l.leftover_portions)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatNumber(l.eaten_portions)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatMoney(l.unit_cost)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatMoney(l.cost_cooked)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatMoney(l.cost_waste)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <dl className="grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
        <div>
          <dt className="text-muted-foreground">{vi.buffetBatches.totalCooked}</dt>
          <dd className="font-medium tabular-nums">{formatNumber(summary.total_cooked_portions)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{vi.buffetBatches.totalLeftover}</dt>
          <dd className="font-medium tabular-nums">{formatNumber(summary.total_leftover_portions)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{vi.buffetBatches.costCooked}</dt>
          <dd className="font-medium tabular-nums">{formatMoney(summary.cost_cooked)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{vi.buffetBatches.costWaste}</dt>
          <dd className="font-medium tabular-nums">{formatMoney(summary.cost_waste)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{vi.buffetBatches.wastePct}</dt>
          <dd className="font-medium tabular-nums">
            {summary.waste_pct === null ? vi.common.noData : `${formatNumber(summary.waste_pct)}%`}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{vi.buffetBatches.costPerGuest}</dt>
          <dd className="font-medium tabular-nums">{formatMoney(summary.cost_per_guest)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{vi.buffetBatches.revenue}</dt>
          <dd className="font-medium tabular-nums">{formatMoney(summary.revenue)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{vi.buffetBatches.foodcostPct}</dt>
          <dd className="font-medium tabular-nums">
            {summary.foodcost_pct === null ? vi.common.noData : `${formatNumber(summary.foodcost_pct)}%`}
          </dd>
        </div>
      </dl>
      {summary.has_unknown_cost ? (
        <p className="text-sm text-muted-foreground">{vi.buffetBatches.unknownCostNote}</p>
      ) : null}
      {!summary.leftover_complete && summary.total_cooked_portions > 0 ? (
        <p className="text-sm text-muted-foreground">{vi.buffetBatches.leftoverMissingNote}</p>
      ) : null}

      {canRecord && summary.lines.length > 0 ? (
        <div className="space-y-2 rounded-lg border p-3">
          <h3 className="text-sm font-semibold">{vi.buffetBatches.addBatch}</h3>
          <div className="grid gap-3 md:grid-cols-3">
            <label className="space-y-1 text-sm">
              <span className="block font-medium">{vi.buffetBatches.colDish}</span>
              <select
                value={recipeId}
                onChange={(e) => setRecipeId(e.target.value)}
                className={inputClass}
              >
                {summary.lines.map((l) => (
                  <option key={l.recipe_id} value={l.recipe_id}>
                    {l.recipe_name}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-sm">
              <span className="block font-medium">{vi.buffetBatches.portionsLabel}</span>
              <input
                type="text"
                inputMode="decimal"
                value={portions}
                onChange={(e) => setPortions(e.target.value)}
                className={inputClass}
              />
            </label>
            <label className="space-y-1 text-sm">
              <span className="block font-medium">{vi.buffetBatches.noteLabel}</span>
              <input
                type="text"
                value={note}
                maxLength={300}
                onChange={(e) => setNote(e.target.value)}
                className={inputClass}
              />
            </label>
          </div>
          <Button type="button" disabled={pending || recipeId === ""} onClick={addBatch}>
            {vi.buffetBatches.addBatch}
          </Button>
        </div>
      ) : null}

      <div className="space-y-2">
        <h3 className="text-sm font-semibold">{vi.buffetBatches.batchListTitle}</h3>
        {summary.batches.length === 0 ? (
          <p className="text-sm text-muted-foreground">{vi.buffetBatches.batchListEmpty}</p>
        ) : (
          <ul className="space-y-2">
            {summary.batches.map((b) => (
              <li key={b.id} className="rounded-lg border p-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={b.status === "voided" ? "text-muted-foreground line-through" : undefined}>
                    {b.recipe_name} — {formatNumber(b.portions)} {vi.restaurant.servings.toLowerCase()}
                    {b.note ? ` · ${b.note}` : ""}
                  </span>
                  <span className="text-muted-foreground">
                    {vi.buffetBatches.madeAt}{" "}
                    {new Date(b.made_at).toLocaleTimeString("vi-VN", {
                      timeZone: "Asia/Ho_Chi_Minh",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                {b.status === "voided" ? (
                  <p className="mt-1 text-muted-foreground">
                    {vi.buffetBatches.batchVoidedTag}: {b.void_reason}
                  </p>
                ) : canRecord ? (
                  voidingId === b.id ? (
                    <div className="mt-2 flex flex-wrap items-end gap-2">
                      <label className="min-w-48 flex-1 space-y-1">
                        <span className="block font-medium">{vi.buffetBatches.voidReasonLabel}</span>
                        <input
                          type="text"
                          value={voidReason}
                          maxLength={300}
                          onChange={(e) => setVoidReason(e.target.value)}
                          className={inputClass}
                        />
                      </label>
                      <Button type="button" variant="destructive" disabled={pending} onClick={() => voidBatch(b.id)}>
                        {vi.buffetBatches.voidBatch}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setVoidingId(null);
                          setVoidReason("");
                        }}
                      >
                        {vi.common.cancel}
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="mt-2"
                      onClick={() => {
                        setVoidingId(b.id);
                        setVoidReason("");
                      }}
                    >
                      {vi.buffetBatches.voidBatch}
                    </Button>
                  )
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>

      {canLeftover && cookedLines.length > 0 ? (
        <div className="space-y-2 rounded-lg border p-3">
          <h3 className="text-sm font-semibold">{vi.buffetBatches.leftoverTitle}</h3>
          <p className="text-sm text-muted-foreground">{vi.buffetBatches.leftoverHint}</p>
          <div className="grid gap-3 md:grid-cols-3">
            {cookedLines.map((l) => (
              <label key={l.recipe_id} className="space-y-1 text-sm">
                <span className="block font-medium">
                  {l.recipe_name} ({formatNumber(l.cooked_portions)})
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={leftover[l.recipe_id] ?? ""}
                  onChange={(e) => setLeftover((prev) => ({ ...prev, [l.recipe_id]: e.target.value }))}
                  className={inputClass}
                />
              </label>
            ))}
          </div>
          <Button type="button" disabled={pending} onClick={saveLeftover}>
            {vi.buffetBatches.leftoverSave}
          </Button>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {info ? <p className="text-sm text-muted-foreground">{info}</p> : null}
    </section>
  );
}
