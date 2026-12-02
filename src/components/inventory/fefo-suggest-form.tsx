"use client";

import { useState, useTransition } from "react";
import { formatNumber } from "@/components/common/money-text";
import { Button } from "@/components/ui/button";
import { suggestFefoAction } from "@/features/expiry/actions";
import type { FefoSuggestion } from "@/features/expiry/types";
import { vi } from "@/i18n/vi";

type Combo = { warehouseId: string; itemId: string; label: string };

/** Gợi ý xuất FEFO: chỉ đọc (RPC `stock_fefo_suggest`), không đổi tồn kho. */
export function FefoSuggestForm({ propertyId, combos }: { propertyId: string; combos: Combo[] }) {
  const [pending, startTransition] = useTransition();
  const [pick, setPick] = useState(combos[0] ? `${combos[0].warehouseId}|${combos[0].itemId}` : "");
  const [qty, setQty] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<FefoSuggestion | null>(null);

  if (combos.length === 0) return null;

  function submit() {
    const [warehouseId, itemId] = pick.split("|");
    setError(null);
    setResult(null);
    startTransition(async () => {
      const res = await suggestFefoAction({ propertyId, warehouseId, itemId, qty });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setResult(res.data);
    });
  }

  return (
    <section className="space-y-3 rounded-lg border bg-card p-4">
      <div>
        <h2 className="text-base font-semibold">{vi.expiry.suggestTitle}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{vi.expiry.suggestHint}</p>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-64 flex-1 space-y-1 text-sm">
          <span className="block font-medium">{vi.expiry.suggestPick}</span>
          <select
            value={pick}
            onChange={(e) => setPick(e.target.value)}
            className="min-h-9 w-full rounded-lg border border-border bg-background px-2.5"
          >
            {combos.map((c) => (
              <option key={`${c.warehouseId}|${c.itemId}`} value={`${c.warehouseId}|${c.itemId}`}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.expiry.suggestQty}</span>
          <input
            type="text"
            inputMode="decimal"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            className="min-h-9 w-40 rounded-lg border border-border bg-background px-2.5"
          />
        </label>
        <Button type="button" disabled={pending || qty.trim() === ""} onClick={submit}>
          {vi.expiry.suggestButton}
        </Button>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {result ? (
        <div className="space-y-1 text-sm">
          <p className="font-medium">{vi.expiry.suggestResult}</p>
          <ol className="list-decimal space-y-1 pl-5">
            {result.lines.map((l) => (
              <li key={l.lot_id}>
                {vi.expiry.takeFromLot
                  .replace("{lot}", l.lot_no)
                  .replace("{take}", formatNumber(l.qty_take))
                  .replace("{avail}", formatNumber(l.qty_available))
                  .replace("{when}", l.expiry_date ?? vi.expiry.noExpiryDate)}
              </li>
            ))}
          </ol>
          {result.shortage > 0 ? (
            <p className="text-muted-foreground">{vi.expiry.shortage.replace("{n}", formatNumber(result.shortage))}</p>
          ) : null}
          {result.expired_qty > 0 ? (
            <p className="text-muted-foreground">{vi.expiry.expiredQtyNote.replace("{n}", formatNumber(result.expired_qty))}</p>
          ) : null}
          {result.unlotted_qty > 0 ? (
            <p className="text-muted-foreground">{vi.expiry.unlottedNote.replace("{n}", formatNumber(result.unlotted_qty))}</p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
