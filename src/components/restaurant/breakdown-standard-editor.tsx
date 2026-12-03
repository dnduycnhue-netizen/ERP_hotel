"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { saveBreakdownStandardAction } from "@/features/breakdown/actions";
import type { BreakdownItem, BreakdownStandardRaw } from "@/features/breakdown/types";
import { vi } from "@/i18n/vi";
import { resolveUomName, type UomNames } from "@/lib/uom/names";

const inputCls = "h-9 w-full rounded-lg border border-border bg-background px-2.5 text-sm";

type Line = { outputItemId: string; yieldPct: string };

/** Một nguyên liệu thô: sửa/xóa chuẩn hoặc tạo mới (raw = null → chọn nguyên liệu). */
export function BreakdownStandardEditor({
  propertyId,
  raw,
  items,
  uomNames,
  editable,
}: {
  propertyId: string;
  raw: BreakdownStandardRaw | null;
  items: BreakdownItem[];
  uomNames: UomNames;
  editable: boolean;
}) {
  const router = useRouter();
  const [rawItemId, setRawItemId] = useState(raw?.raw_item_id ?? "");
  const [tolerance, setTolerance] = useState(String(raw?.tolerance_pct ?? 3));
  const [lines, setLines] = useState<Line[]>(
    raw ? raw.outputs.map((o) => ({ outputItemId: o.output_item_id, yieldPct: String(o.yield_pct) })) : [{ outputItemId: "", yieldPct: "" }],
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const rawItem = items.find((i) => i.item_id === rawItemId);
  const total = lines.reduce((a, l) => a + (Number.isFinite(Number(l.yieldPct.replace(",", "."))) ? Number(l.yieldPct.replace(",", ".")) : 0), 0);
  const outputs = items.filter((i) => i.item_id !== rawItemId && (!rawItem || i.uom === rawItem.uom));

  function setLine(i: number, patch: Partial<Line>) {
    setLines((cur) => cur.map((l, k) => (k === i ? { ...l, ...patch } : l)));
  }

  async function save(remove: boolean) {
    setPending(true);
    setError(null);
    setDone(null);
    const res = await saveBreakdownStandardAction({
      propertyId,
      rawItemId,
      tolerance,
      lines: remove ? [] : lines,
    });
    setPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setDone(res.data.message);
    router.refresh();
  }

  const canSave = editable && !pending && rawItemId !== "" && tolerance !== "" && lines.every((l) => l.outputItemId !== "" && l.yieldPct !== "");

  return (
    <div className="space-y-3 rounded-xl border bg-card p-4">
      <div className="grid gap-3 md:grid-cols-[1fr_8rem]">
        {raw ? (
          <p className="text-base font-semibold">
            {raw.raw_name} <span className="text-sm font-normal text-muted-foreground">({resolveUomName(uomNames, raw.uom)})</span>
          </p>
        ) : (
          <select className={inputCls} value={rawItemId} onChange={(e) => setRawItemId(e.target.value)} aria-label={vi.breakdown.rawItem}>
            <option value="">{vi.breakdown.chooseItem}</option>
            {items.map((i) => (
              <option key={i.item_id} value={i.item_id}>{i.name}</option>
            ))}
          </select>
        )}
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.breakdown.tolerance} (%)</span>
          <input className={inputCls} inputMode="decimal" disabled={!editable} value={tolerance} onChange={(e) => setTolerance(e.target.value)} />
        </label>
      </div>
      {lines.map((l, i) => (
        <div key={i} className="grid gap-2 md:grid-cols-[1fr_8rem_auto]">
          <select className={inputCls} disabled={!editable} value={l.outputItemId} onChange={(e) => setLine(i, { outputItemId: e.target.value })} aria-label={vi.breakdown.outputItem}>
            <option value="">{vi.breakdown.chooseItem}</option>
            {outputs.map((o) => (
              <option key={o.item_id} value={o.item_id}>{o.name}</option>
            ))}
          </select>
          <input className={inputCls} inputMode="decimal" disabled={!editable} placeholder={vi.breakdown.standardsPercent} value={l.yieldPct} onChange={(e) => setLine(i, { yieldPct: e.target.value })} aria-label={vi.breakdown.standardsPercent} />
          {editable ? (
            <Button type="button" variant="outline" disabled={lines.length === 1} onClick={() => setLines((cur) => cur.filter((_, k) => k !== i))}>
              {vi.breakdown.removeOutput}
            </Button>
          ) : null}
        </div>
      ))}
      <p className="text-sm text-muted-foreground">{vi.breakdown.standardsTotal}: {total}%</p>
      {editable ? (
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => setLines((cur) => [...cur, { outputItemId: "", yieldPct: "" }])}>
            {vi.breakdown.addOutput}
          </Button>
          <Button type="button" disabled={!canSave} onClick={() => save(false)}>{vi.breakdown.standardSave}</Button>
          {raw ? (
            <Button type="button" variant="outline" disabled={pending} onClick={() => save(true)}>{vi.breakdown.standardRemove}</Button>
          ) : null}
        </div>
      ) : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {done ? <p className="text-sm text-green-700">{done}</p> : null}
    </div>
  );
}
