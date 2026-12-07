"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { loadIntercoStockAction, saveIntercoDraftAction } from "@/features/interco/actions";
import type { IntercoDestination, IntercoStockItem } from "@/features/interco/types";
import { vi } from "@/i18n/vi";
import { resolveUomName, type UomNames } from "@/lib/uom/names";

const inputCls = "h-10 w-full rounded-lg border border-border bg-background px-2.5 text-base";
const QTY_RE = /^\d{1,10}([.,]\d{1,4})?$/;
const isQty = (s: string) => QTY_RE.test(s.trim()) && Number(s.replace(",", ".")) > 0;

type Line = { itemId: string; qty: string; lotId: string };

/** Lập phiếu điều chuyển liên khách sạn (nháp). Chỉ gợi ý tồn; kiểm tra tồn, quyền, pháp nhân do Postgres. */
export function IntercoForm({
  propertyId,
  warehouses,
  destinations,
  uomNames,
}: {
  propertyId: string;
  warehouses: Array<{ id: string; name: string }>;
  destinations: IntercoDestination[];
  uomNames: UomNames;
}) {
  const router = useRouter();
  const [fromWh, setFromWh] = useState("");
  const [toProp, setToProp] = useState("");
  const [toWh, setToWh] = useState("");
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<Line[]>([{ itemId: "", qty: "", lotId: "" }]);
  const [stock, setStock] = useState<IntercoStockItem[]>([]);
  const [stockError, setStockError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    if (!fromWh) return;
    void loadIntercoStockAction(fromWh).then((res) => {
      if (!alive) return;
      if (res.ok) {
        setStock(res.data.items);
        setStockError(null);
      } else {
        setStock([]);
        setStockError(res.error);
      }
    });
    return () => {
      alive = false;
    };
  }, [fromWh]);

  const dest = destinations.find((d) => d.property_id === toProp);
  const itemOf = (id: string) => stock.find((s) => s.item_id === id);
  const lineErrors = lines.map((l, i) => {
    if (l.itemId !== "" && lines.some((m, j) => j !== i && m.itemId === l.itemId)) return vi.interco.duplicateItem;
    if (l.qty !== "" && !isQty(l.qty)) return vi.interco.invalidQty;
    const it = itemOf(l.itemId);
    if (it?.track_lot && l.itemId !== "" && l.lotId === "") return vi.interco.lotRequired;
    return null;
  });
  const canSave =
    !pending && fromWh !== "" && toProp !== "" && toWh !== "" && lineErrors.every((e) => e === null) &&
    lines.every((l) => l.itemId !== "" && isQty(l.qty));

  function setLine(i: number, patch: Partial<Line>) {
    setError(null);
    setLines((cur) => cur.map((l, k) => (k === i ? { ...l, ...patch } : l)));
  }

  async function save() {
    setPending(true);
    setError(null);
    const res = await saveIntercoDraftAction({
      propertyId,
      id: null,
      fromWarehouseId: fromWh,
      toWarehouseId: toWh,
      note,
      lines: lines.map((l) => ({ itemId: l.itemId, qty: l.qty, lotId: l.lotId === "" ? null : l.lotId })),
    });
    setPending(false);
    if (!res.ok) return setError(res.error);
    router.push(`/${propertyId}/interco/${res.data.id}`);
  }

  return (
    <div className="space-y-4 rounded-xl border bg-card p-4">
      <div className="grid gap-3 md:grid-cols-3">
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.interco.fromWarehouse}</span>
          <select className={inputCls} value={fromWh} onChange={(e) => { setFromWh(e.target.value); setLines([{ itemId: "", qty: "", lotId: "" }]); }}>
            <option value="">{vi.interco.choose}</option>
            {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.interco.toProperty}</span>
          <select className={inputCls} value={toProp} onChange={(e) => { setToProp(e.target.value); setToWh(""); }}>
            <option value="">{vi.interco.choose}</option>
            {destinations.map((d) => <option key={d.property_id} value={d.property_id}>{d.name}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.interco.toWarehouse}</span>
          <select className={inputCls} value={toWh} disabled={!dest} onChange={(e) => setToWh(e.target.value)}>
            <option value="">{vi.interco.choose}</option>
            {(dest?.warehouses ?? []).map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </label>
      </div>
      {destinations.length === 0 ? <p className="text-sm text-muted-foreground">{vi.interco.noDestinations}</p> : null}
      {stockError ? <p className="text-sm text-destructive">{stockError}</p> : null}

      <div className="space-y-2">
        <h2 className="text-base font-semibold">{vi.interco.linesTitle}</h2>
        {lines.map((l, i) => {
          const it = itemOf(l.itemId);
          return (
            <div key={i} className="space-y-1">
              <div className="grid gap-2 md:grid-cols-[1fr_12rem_8rem_auto]">
                <select className={inputCls} value={l.itemId} disabled={!fromWh} onChange={(e) => setLine(i, { itemId: e.target.value, lotId: "" })} aria-label={vi.interco.item}>
                  <option value="">{vi.interco.choose}</option>
                  {stock.map((s) => (
                    <option key={s.item_id} value={s.item_id}>{s.name} ({s.code}) — {vi.interco.inStock.replace("{q}", String(s.qty)).replace("{u}", resolveUomName(uomNames, s.uom))}</option>
                  ))}
                </select>
                {it?.track_lot ? (
                  <select className={inputCls} value={l.lotId} onChange={(e) => setLine(i, { lotId: e.target.value })} aria-label={vi.interco.lot}>
                    <option value="">{vi.interco.chooseLot}</option>
                    {it.lots.map((lo) => (
                      <option key={lo.lot_id} value={lo.lot_id}>{lo.lot_no}{lo.expiry_date ? ` · ${lo.expiry_date}` : ""} ({lo.qty})</option>
                    ))}
                  </select>
                ) : <span />}
                <input className={inputCls} inputMode="decimal" placeholder={vi.interco.qty} value={l.qty} onChange={(e) => setLine(i, { qty: e.target.value })} aria-label={vi.interco.qty} />
                {lines.length > 1 ? (
                  <Button type="button" variant="outline" onClick={() => setLines((cur) => cur.filter((_, k) => k !== i))}>{vi.interco.removeLine}</Button>
                ) : <span />}
              </div>
              {lineErrors[i] ? <p className="text-sm text-destructive">{lineErrors[i]}</p> : null}
            </div>
          );
        })}
        <Button type="button" variant="outline" onClick={() => setLines((cur) => [...cur, { itemId: "", qty: "", lotId: "" }])}>{vi.interco.addLine}</Button>
      </div>

      <label className="block space-y-1 text-sm">
        <span className="block font-medium">{vi.interco.note}</span>
        <input className={inputCls} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      <Button type="button" disabled={!canSave} onClick={save}>{vi.interco.saveDraft}</Button>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
