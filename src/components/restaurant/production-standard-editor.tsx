"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { saveProductionStandardAction } from "@/features/production/actions";
import type { ProductionItem, ProductionStandardOutput } from "@/features/production/types";
import { vi } from "@/i18n/vi";
import { resolveUomName, type UomNames } from "@/lib/uom/names";

const inputCls = "h-9 w-full rounded-lg border border-border bg-background px-2.5 text-sm";

type Line = { inputItemId: string; qtyPerUnit: string };

/** Một bán thành phẩm: sửa/xóa định mức hoặc tạo mới (output = null → chọn bán thành phẩm). */
export function ProductionStandardEditor({
  propertyId,
  output,
  items,
  uomNames,
  editable,
}: {
  propertyId: string;
  output: ProductionStandardOutput | null;
  items: ProductionItem[];
  uomNames: UomNames;
  editable: boolean;
}) {
  const router = useRouter();
  const [outputItemId, setOutputItemId] = useState(output?.output_item_id ?? "");
  const [tolerance, setTolerance] = useState(String(output?.tolerance_pct ?? 5));
  const [lines, setLines] = useState<Line[]>(
    output ? output.inputs.map((o) => ({ inputItemId: o.input_item_id, qtyPerUnit: String(o.qty_per_unit) })) : [{ inputItemId: "", qtyPerUnit: "" }],
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const inputs = items.filter((i) => i.item_id !== outputItemId);
  const uomOf = (id: string) => {
    const it = items.find((i) => i.item_id === id);
    return it ? resolveUomName(uomNames, it.uom) : "";
  };

  function setLine(i: number, patch: Partial<Line>) {
    setLines((cur) => cur.map((l, k) => (k === i ? { ...l, ...patch } : l)));
  }

  async function save(remove: boolean) {
    setPending(true);
    setError(null);
    setDone(null);
    const res = await saveProductionStandardAction({ propertyId, outputItemId, tolerance, lines: remove ? [] : lines });
    setPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setDone(res.data.message);
    router.refresh();
  }

  const canSave = editable && !pending && outputItemId !== "" && tolerance !== "" && lines.every((l) => l.inputItemId !== "" && l.qtyPerUnit !== "");

  return (
    <div className="space-y-3 rounded-xl border bg-card p-4">
      <div className="grid gap-3 md:grid-cols-[1fr_8rem]">
        {output ? (
          <p className="text-base font-semibold">
            {output.output_name} <span className="text-sm font-normal text-muted-foreground">({resolveUomName(uomNames, output.uom)})</span>
          </p>
        ) : (
          <select className={inputCls} value={outputItemId} onChange={(e) => setOutputItemId(e.target.value)} aria-label={vi.production.outputItem}>
            <option value="">{vi.production.chooseItem}</option>
            {items.map((i) => (
              <option key={i.item_id} value={i.item_id}>{i.name}</option>
            ))}
          </select>
        )}
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.production.tolerance} (%)</span>
          <input className={inputCls} inputMode="decimal" disabled={!editable} value={tolerance} onChange={(e) => setTolerance(e.target.value)} />
        </label>
      </div>
      {lines.map((l, i) => (
        <div key={i} className="grid gap-2 md:grid-cols-[1fr_10rem_auto]">
          <select className={inputCls} disabled={!editable} value={l.inputItemId} onChange={(e) => setLine(i, { inputItemId: e.target.value })} aria-label={vi.production.inputItem}>
            <option value="">{vi.production.chooseItem}</option>
            {inputs.map((o) => (
              <option key={o.item_id} value={o.item_id}>{o.name}</option>
            ))}
          </select>
          <input className={inputCls} inputMode="decimal" disabled={!editable} placeholder={uomOf(l.inputItemId) || vi.production.standardsPerUnit} value={l.qtyPerUnit} onChange={(e) => setLine(i, { qtyPerUnit: e.target.value })} aria-label={vi.production.standardsPerUnit} />
          {editable ? (
            <Button type="button" variant="outline" disabled={lines.length === 1} onClick={() => setLines((cur) => cur.filter((_, k) => k !== i))}>
              {vi.production.removeInput}
            </Button>
          ) : null}
        </div>
      ))}
      {editable ? (
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => setLines((cur) => [...cur, { inputItemId: "", qtyPerUnit: "" }])}>
            {vi.production.addInput}
          </Button>
          <Button type="button" disabled={!canSave} onClick={() => save(false)}>{vi.production.standardSave}</Button>
          {output ? (
            <Button type="button" variant="outline" disabled={pending} onClick={() => save(true)}>{vi.production.standardRemove}</Button>
          ) : null}
        </div>
      ) : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {done ? <p className="text-sm text-green-700">{done}</p> : null}
    </div>
  );
}
