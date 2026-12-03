"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { submitLinenCountAction } from "@/features/linen-stock/actions";
import type { LinenCountForm } from "@/features/linen-stock/types";
import { vi } from "@/i18n/vi";
import { resolveUomName, type UomNames } from "@/lib/uom/names";

/**
 * Form đếm tồn đồ vải MÙ: chỉ tên, đơn vị, ô nhập (để trống, không điền sẵn 0).
 * Không par, không số đếm lần trước. Luật (một lần mỗi ngày, mặt hàng hợp lệ) do RPC kiểm.
 */
export function LinenCountFormView({
  propertyId,
  form,
  uomNames,
}: {
  propertyId: string;
  form: LinenCountForm;
  uomNames: UomNames;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [qty, setQty] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  if (form.done_today) {
    return (
      <div className="space-y-2">
        {info ? <p role="status" className="rounded-lg border bg-card p-3 text-base">{info}</p> : null}
        <p className="rounded-lg border bg-card p-4 text-base">{vi.linenStock.doneToday}</p>
      </div>
    );
  }

  function submit() {
    setError(null);
    setInfo(null);
    for (const i of form.items) {
      if ((qty[i.item_id] ?? "").trim() === "") {
        setError(vi.linenStock.countMissing.replace("{name}", i.name));
        return;
      }
    }
    startTransition(async () => {
      const res = await submitLinenCountAction({
        propertyId,
        note: note.trim() === "" ? null : note,
        lines: form.items.map((i) => ({ itemId: i.item_id, qty: (qty[i.item_id] ?? "").trim() })),
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setInfo(res.data.message);
      router.refresh();
    });
  }

  return (
    <section className="space-y-4 rounded-lg border bg-card p-4">
      <div className="grid gap-3 md:grid-cols-3">
        {form.items.map((i) => (
          <label key={i.item_id} className="space-y-1 text-base">
            <span className="block font-medium">
              {i.name} ({resolveUomName(uomNames, i.uom)})
            </span>
            <input
              type="text"
              inputMode="decimal"
              value={qty[i.item_id] ?? ""}
              disabled={pending}
              onChange={(e) => setQty((prev) => ({ ...prev, [i.item_id]: e.target.value }))}
              className="min-h-11 w-full rounded-lg border border-border bg-background px-2.5 text-base tabular-nums"
            />
          </label>
        ))}
      </div>
      <label className="block space-y-1 text-base">
        <span className="block font-medium">{vi.linenStock.countNote}</span>
        <input
          type="text"
          value={note}
          maxLength={300}
          disabled={pending}
          onChange={(e) => setNote(e.target.value)}
          className="min-h-11 w-full rounded-lg border border-border bg-background px-2.5 text-base"
        />
      </label>
      <Button type="button" className="min-h-11 text-base" disabled={pending} onClick={submit}>
        {vi.linenStock.countSubmit}
      </Button>
      {error ? (
        <p role="alert" className="text-base text-destructive">
          {error}
        </p>
      ) : null}
      {info ? <p className="text-base text-muted-foreground">{info}</p> : null}
    </section>
  );
}
