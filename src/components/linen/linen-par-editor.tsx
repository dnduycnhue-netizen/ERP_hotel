"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { saveLinenParAction } from "@/features/linen-stock/actions";
import type { LinenParItem } from "@/features/linen-stock/types";
import { vi } from "@/i18n/vi";
import { resolveUomName, type UomNames } from "@/lib/uom/names";

/** Đặt mức par đồ vải; chỉ gửi dòng đổi. Quyền do RPC kiểm; người chỉ xem không thấy nút. */
export function LinenParEditor({
  propertyId,
  items,
  uomNames,
  editable,
}: {
  propertyId: string;
  items: LinenParItem[];
  /** Bản đồ mã đơn vị → tên tiếng Việt (server đọc một lần, truyền xuống). */
  uomNames: UomNames;
  editable: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const initial = Object.fromEntries(items.map((i) => [i.item_id, i.par_qty === null ? "" : String(i.par_qty)]));
  const [edit, setEdit] = useState<Record<string, string>>(initial);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  if (!editable) return null;

  function save() {
    const lines = items
      .filter((i) => (edit[i.item_id] ?? "") !== initial[i.item_id])
      .map((i) => ({ itemId: i.item_id, par: (edit[i.item_id] ?? "").trim() === "" ? null : (edit[i.item_id] ?? "").trim() }));
    setError(null);
    setInfo(null);
    if (lines.length === 0) {
      setInfo(vi.linenStock.noChanges);
      return;
    }
    startTransition(async () => {
      const res = await saveLinenParAction({ propertyId, lines });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setInfo(res.data.message);
      router.refresh();
    });
  }

  return (
    <section className="space-y-3 rounded-lg border bg-card p-4">
      <div>
        <h2 className="text-base font-semibold">{vi.linenStock.parTitle}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{vi.linenStock.parHint}</p>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {items.map((i) => (
          <label key={i.item_id} className="space-y-1 text-sm">
            <span className="block font-medium">
              {i.name} ({resolveUomName(uomNames, i.uom)})
            </span>
            <input
              type="text"
              inputMode="decimal"
              value={edit[i.item_id] ?? ""}
              disabled={pending}
              onChange={(e) => setEdit((prev) => ({ ...prev, [i.item_id]: e.target.value }))}
              className="h-9 w-full rounded-lg border border-border bg-background px-2.5 tabular-nums"
            />
          </label>
        ))}
      </div>
      <Button type="button" disabled={pending} onClick={save}>
        {vi.linenStock.parSave}
      </Button>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {info ? <p className="text-sm text-muted-foreground">{info}</p> : null}
    </section>
  );
}
