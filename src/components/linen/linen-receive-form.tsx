"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { receiveLinenAction } from "@/features/linen/actions";
import type { LinenLine } from "@/features/linen/types";
import { vi } from "@/i18n/vi";

const normQty = (s: string): string => s.trim().replace(",", ".");
const QTY_RE = /^\d{1,9}([.,]\d{1,4})?$/;

/** Đếm mù: chỉ hiện tên và đơn vị, KHÔNG hiện số đã gửi; thiếu/hỏng do Postgres tính. */
export function LinenReceiveForm({ batchId, lines }: { batchId: string; lines: LinenLine[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [vals, setVals] = useState<Record<string, { good: string; damaged: string }>>(
    () => Object.fromEntries(lines.map((l) => [l.itemId, { good: "", damaged: "0" }])),
  );
  const T = vi.linen.receive;
  const valid = lines.every((l) => QTY_RE.test(vals[l.itemId]?.good ?? "") && QTY_RE.test(vals[l.itemId]?.damaged ?? ""));

  function set(itemId: string, key: "good" | "damaged", v: string) {
    setVals({ ...vals, [itemId]: { ...vals[itemId], [key]: v } });
  }

  function submit() {
    setError(null);
    startTransition(async () => {
      const res = await receiveLinenAction({
        batchId,
        lines: lines.map((l) => ({ itemId: l.itemId, good: normQty(vals[l.itemId].good), damaged: normQty(vals[l.itemId].damaged) })),
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <section className="space-y-3 rounded-lg border bg-card p-4">
      <h2 className="text-base font-semibold">{T.title}</h2>
      <p className="text-sm text-muted-foreground">{T.hint}</p>
      {error ? (
        <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">
          {error}
        </p>
      ) : null}
      <div className="space-y-2">
        {lines.map((l) => (
          <div key={l.itemId} className="grid grid-cols-[1fr_6rem_6rem] items-end gap-2">
            <div className="text-sm">
              <div className="font-medium">{l.name}</div>
              <div className="text-xs text-muted-foreground">{l.uom}</div>
            </div>
            <label className="block text-sm">
              <span className="text-muted-foreground">{T.good}</span>
              <input
                inputMode="decimal"
                value={vals[l.itemId]?.good ?? ""}
                onChange={(e) => set(l.itemId, "good", e.target.value)}
                className="mt-1 h-10 w-full rounded-md border bg-background px-3"
              />
            </label>
            <label className="block text-sm">
              <span className="text-muted-foreground">{T.damaged}</span>
              <input
                inputMode="decimal"
                value={vals[l.itemId]?.damaged ?? ""}
                onChange={(e) => set(l.itemId, "damaged", e.target.value)}
                className="mt-1 h-10 w-full rounded-md border bg-background px-3"
              />
            </label>
          </div>
        ))}
      </div>
      <Button type="button" disabled={pending || !valid} onClick={submit}>
        {pending ? vi.linen.working : T.submit}
      </Button>
    </section>
  );
}
