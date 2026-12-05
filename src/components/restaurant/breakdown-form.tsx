"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatNumber } from "@/components/common/money-text";
import { Button } from "@/components/ui/button";
import { createBreakdownAction } from "@/features/breakdown/actions";
import type { BreakdownItem } from "@/features/breakdown/types";
import { vi } from "@/i18n/vi";
import { resolveUomName, type UomNames } from "@/lib/uom/names";

type Line = { itemId: string; qty: string };

const inputCls = "h-10 w-full rounded-lg border border-border bg-background px-2.5 text-base";

// Khớp regex số lượng ở server action (tối đa 10 số nguyên, 4 số lẻ); 0 và số âm không hợp lệ.
const QTY_RE = /^\d{1,10}([.,]\d{1,4})?$/;
const toNum = (s: string) => Number(s.replace(",", "."));
const isPosQty = (s: string) => QTY_RE.test(s.trim()) && Number.isFinite(toNum(s)) && toNum(s) > 0;

/** Lập biên bản pha lóc: khai thô + thành phẩm; hao hụt = thô − Σ thành phẩm (chỉ hiển thị, Postgres kiểm lại). */
export function BreakdownForm({
  propertyId,
  warehouses,
  items,
  uomNames,
}: {
  propertyId: string;
  warehouses: { id: string; name: string }[];
  items: BreakdownItem[];
  uomNames: UomNames;
}) {
  const router = useRouter();
  const [warehouseId, setWarehouseId] = useState(warehouses[0]?.id ?? "");
  const [rawItemId, setRawItemId] = useState("");
  const [rawQty, setRawQty] = useState("");
  const [lines, setLines] = useState<Line[]>([{ itemId: "", qty: "" }]);
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const raw = items.find((i) => i.item_id === rawItemId);
  const uomLabel = raw ? resolveUomName(uomNames, raw.uom) : "";
  const outputs = items.filter((i) => i.item_id !== rawItemId && (!raw || i.uom === raw.uom));
  const outTotal = lines.reduce((a, l) => a + (Number.isFinite(toNum(l.qty)) ? toNum(l.qty) : 0), 0);
  const rawNum = toNum(rawQty);
  const over = Number.isFinite(rawNum) && rawNum > 0 && outTotal > rawNum;
  const loss = Number.isFinite(rawNum) && rawNum > 0 ? rawNum - outTotal : null;
  // Lỗi theo trường, tính live từ dữ liệu đang nhập: hiện ngay khi nhập sai, chỉ đúng
  // trường, tự biến mất khi sửa đúng (Q339 C3); không phụ thuộc state lỗi của server.
  const rawQtyError = rawQty !== "" && !isPosQty(rawQty) ? vi.breakdown.invalidRawQty : null;
  const lineErrors = lines.map((l, i) => {
    if (l.itemId !== "" && lines.some((m, j) => j !== i && m.itemId === l.itemId)) {
      return vi.breakdown.duplicateOutput;
    }
    if (l.qty !== "" && !isPosQty(l.qty)) return vi.breakdown.invalidOutputQty;
    return null;
  });
  const hasFieldErrors = rawQtyError !== null || lineErrors.some((e) => e !== null);
  const ready =
    !pending && !hasFieldErrors && warehouseId !== "" && rawItemId !== "" && rawQty !== "" && !over &&
    lines.length > 0 && lines.every((l) => l.itemId !== "" && l.qty !== "");

  function setLine(i: number, patch: Partial<Line>) {
    setError(null);
    setLines((cur) => cur.map((l, k) => (k === i ? { ...l, ...patch } : l)));
  }

  async function submit() {
    setPending(true);
    setError(null);
    setDone(null);
    const res = await createBreakdownAction({ propertyId, warehouseId, rawItemId, rawQty, lines, note });
    setPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setDone(vi.breakdown.created);
    setRawQty("");
    setLines([{ itemId: "", qty: "" }]);
    setNote("");
    router.refresh();
  }

  return (
    <section className="space-y-3 rounded-xl border bg-card p-4">
      <h2 className="text-base font-semibold">{vi.breakdown.newTitle}</h2>
      <div className="grid gap-3 md:grid-cols-3">
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.breakdown.warehouse}</span>
          <select className={inputCls} value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>{w.name}</option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.breakdown.rawItem}</span>
          <select
            className={inputCls}
            value={rawItemId}
            onChange={(e) => {
              setError(null);
              setRawItemId(e.target.value);
              setLines([{ itemId: "", qty: "" }]);
            }}
          >
            <option value="">{vi.breakdown.chooseItem}</option>
            {items.map((i) => (
              <option key={i.item_id} value={i.item_id}>{i.name}</option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.breakdown.rawQty}{uomLabel ? ` (${uomLabel})` : ""}</span>
          <input className={inputCls} inputMode="decimal" value={rawQty} onChange={(e) => { setError(null); setRawQty(e.target.value); }} />
          {rawQtyError ? <span className="block text-sm text-destructive">{rawQtyError}</span> : null}
        </label>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">{vi.breakdown.outputs}</p>
        {lines.map((l, i) => (
          <div key={i} className="space-y-1">
            <div className="grid gap-2 md:grid-cols-[1fr_10rem_auto]">
              <select
                aria-label={vi.breakdown.outputItem}
                className={inputCls}
                value={l.itemId}
                onChange={(e) => setLine(i, { itemId: e.target.value })}
              >
                <option value="">{vi.breakdown.chooseItem}</option>
                {outputs.map((o) => (
                  <option key={o.item_id} value={o.item_id}>{o.name}</option>
                ))}
              </select>
              <input
                aria-label={vi.breakdown.outputQty}
                className={inputCls}
                inputMode="decimal"
                placeholder={uomLabel}
                value={l.qty}
                onChange={(e) => setLine(i, { qty: e.target.value })}
              />
              <Button
                type="button"
                variant="outline"
                disabled={lines.length === 1}
                onClick={() => setLines((cur) => cur.filter((_, k) => k !== i))}
              >
                {vi.breakdown.removeOutput}
              </Button>
            </div>
            {lineErrors[i] ? <p className="text-sm text-destructive">{lineErrors[i]}</p> : null}
          </div>
        ))}
        <Button type="button" variant="outline" onClick={() => setLines((cur) => [...cur, { itemId: "", qty: "" }])}>
          {vi.breakdown.addOutput}
        </Button>
      </div>

      <label className="block space-y-1 text-sm">
        <span className="block font-medium">{vi.breakdown.note}</span>
        <input className={inputCls} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>

      {loss !== null ? (
        <p className={over ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
          {over ? vi.breakdown.massExceeded : `${vi.breakdown.lossPreview}: ${formatNumber(loss)} ${uomLabel}`}
        </p>
      ) : null}
      <Button type="button" disabled={!ready} onClick={submit}>{vi.breakdown.submit}</Button>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {done ? <p className="text-sm text-green-700">{done}</p> : null}
    </section>
  );
}
