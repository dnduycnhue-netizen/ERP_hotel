"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { createProductionAction } from "@/features/production/actions";
import type { ProductionItem } from "@/features/production/types";
import { vi } from "@/i18n/vi";
import { resolveUomName, type UomNames } from "@/lib/uom/names";

type Line = { itemId: string; qty: string };

const inputCls = "h-10 w-full rounded-lg border border-border bg-background px-2.5 text-base";

// Khớp regex số lượng ở server action (tối đa 10 số nguyên, 4 số lẻ); 0 và số âm không hợp lệ.
const QTY_RE = /^\d{1,10}([.,]\d{1,4})?$/;
const toNum = (s: string) => Number(s.replace(",", "."));
const isPosQty = (s: string) => QTY_RE.test(s.trim()) && Number.isFinite(toNum(s)) && toNum(s) > 0;

/** Lập phiếu sản xuất lô: nguyên liệu đã dùng + số lượng bán thành phẩm thu được. */
export function ProductionForm({
  propertyId,
  warehouses,
  items,
  uomNames,
}: {
  propertyId: string;
  warehouses: { id: string; name: string }[];
  items: ProductionItem[];
  uomNames: UomNames;
}) {
  const router = useRouter();
  const [warehouseId, setWarehouseId] = useState(warehouses[0]?.id ?? "");
  const [outputItemId, setOutputItemId] = useState("");
  const [outputQty, setOutputQty] = useState("");
  const [lines, setLines] = useState<Line[]>([{ itemId: "", qty: "" }]);
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const out = items.find((i) => i.item_id === outputItemId);
  const inputs = items.filter((i) => i.item_id !== outputItemId);
  const uomOf = (id: string) => {
    const it = items.find((i) => i.item_id === id);
    return it ? resolveUomName(uomNames, it.uom) : "";
  };
  // Lỗi theo trường, tính live từ dữ liệu đang nhập (PRD-02): hiện ngay khi nhập sai,
  // chỉ đúng trường, không biến mất khi bấm gửi (không phụ thuộc state lỗi của server).
  const outputQtyError =
    outputQty !== "" && !isPosQty(outputQty) ? vi.production.invalidOutputQty : null;
  const lineErrors = lines.map((l, i) => {
    if (l.itemId !== "" && lines.some((m, j) => j !== i && m.itemId === l.itemId)) {
      return vi.production.duplicateInput;
    }
    if (l.qty !== "" && !isPosQty(l.qty)) return vi.production.invalidInputQty;
    return null;
  });
  const hasFieldErrors = outputQtyError !== null || lineErrors.some((e) => e !== null);
  const ready =
    !pending && !hasFieldErrors && warehouseId !== "" && outputItemId !== "" && outputQty !== "" &&
    lines.every((l) => l.itemId !== "" && l.qty !== "");

  function setLine(i: number, patch: Partial<Line>) {
    setError(null);
    setLines((cur) => cur.map((l, k) => (k === i ? { ...l, ...patch } : l)));
  }

  async function submit() {
    setPending(true);
    setError(null);
    setDone(null);
    const res = await createProductionAction({ propertyId, warehouseId, outputItemId, outputQty, lines, note });
    setPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setDone(vi.production.created);
    setOutputQty("");
    setLines([{ itemId: "", qty: "" }]);
    setNote("");
    router.refresh();
  }

  return (
    <section className="space-y-3 rounded-xl border bg-card p-4">
      <h2 className="text-base font-semibold">{vi.production.newTitle}</h2>
      <div className="grid gap-3 md:grid-cols-3">
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.production.warehouse}</span>
          <select className={inputCls} value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>{w.name}</option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.production.outputItem}</span>
          <select className={inputCls} value={outputItemId} onChange={(e) => setOutputItemId(e.target.value)}>
            <option value="">{vi.production.chooseItem}</option>
            {items.map((i) => (
              <option key={i.item_id} value={i.item_id}>{i.name}</option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.production.outputQty}{out ? ` (${resolveUomName(uomNames, out.uom)})` : ""}</span>
          <input className={inputCls} inputMode="decimal" value={outputQty} onChange={(e) => { setError(null); setOutputQty(e.target.value); }} />
          {outputQtyError ? <span className="block text-sm text-destructive">{outputQtyError}</span> : null}
        </label>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">{vi.production.inputs}</p>
        {lines.map((l, i) => (
          <div key={i} className="space-y-1">
            <div className="grid gap-2 md:grid-cols-[1fr_10rem_auto]">
              <select aria-label={vi.production.inputItem} className={inputCls} value={l.itemId} onChange={(e) => setLine(i, { itemId: e.target.value })}>
                <option value="">{vi.production.chooseItem}</option>
                {inputs.map((o) => (
                  <option key={o.item_id} value={o.item_id}>{o.name}</option>
                ))}
              </select>
              <input aria-label={vi.production.inputQty} className={inputCls} inputMode="decimal" placeholder={uomOf(l.itemId)} value={l.qty} onChange={(e) => setLine(i, { qty: e.target.value })} />
              <Button type="button" variant="outline" disabled={lines.length === 1} onClick={() => setLines((cur) => cur.filter((_, k) => k !== i))}>
                {vi.production.removeInput}
              </Button>
            </div>
            {lineErrors[i] ? <p className="text-sm text-destructive">{lineErrors[i]}</p> : null}
          </div>
        ))}
        <Button type="button" variant="outline" onClick={() => setLines((cur) => [...cur, { itemId: "", qty: "" }])}>
          {vi.production.addInput}
        </Button>
      </div>

      <label className="block space-y-1 text-sm">
        <span className="block font-medium">{vi.production.note}</span>
        <input className={inputCls} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      <Button type="button" disabled={!ready} onClick={submit}>{vi.production.submit}</Button>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {done ? <p className="text-sm text-green-700">{done}</p> : null}
    </section>
  );
}
