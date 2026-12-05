"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { InlineConfirmButton } from "@/components/common/inline-confirm-button";
import { saveProductionStandardAction } from "@/features/production/actions";
import type { ProductionItem, ProductionStandardOutput } from "@/features/production/types";
import { vi } from "@/i18n/vi";
import { resolveUomName, type UomNames } from "@/lib/uom/names";

const inputCls = "h-9 w-full rounded-lg border border-border bg-background px-2.5 text-sm";

// Khớp regex ở server action; dung sai 0–100, số lượng phải dương (Postgres kiểm lại).
const PCT_RE = /^\d{1,3}([.,]\d{1,4})?$/;
const QTY_RE = /^\d{1,10}([.,]\d{1,4})?$/;
const toNum = (s: string) => Number(s.replace(",", "."));
const isPct = (s: string) =>
  PCT_RE.test(s.trim()) && Number.isFinite(toNum(s)) && toNum(s) >= 0 && toNum(s) <= 100;
const isPosQty = (s: string) => QTY_RE.test(s.trim()) && Number.isFinite(toNum(s)) && toNum(s) > 0;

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

  // Thẻ dùng key ổn định theo thành phẩm (xem standards/page) nên state form không tự
  // đồng bộ khi dữ liệu đã lưu đổi sau router.refresh(): đồng bộ lại khi dữ liệu thật
  // đổi (PRD-06) — chỉ khi dataSig đổi thì mới reset, sửa tay chưa lưu không bị mất.
  // (Điều chỉnh state trong lúc render khi prop đổi — pattern React khuyến nghị thay
  // cho setState trong effect.)
  const dataSig = output
    ? `${output.tolerance_pct}|${output.inputs.map((o) => `${o.input_item_id}:${o.qty_per_unit}`).join(",")}`
    : "";
  const [prevSig, setPrevSig] = useState(dataSig);
  if (prevSig !== dataSig && output) {
    setPrevSig(dataSig);
    setTolerance(String(output.tolerance_pct));
    setLines(output.inputs.map((o) => ({ inputItemId: o.input_item_id, qtyPerUnit: String(o.qty_per_unit) })));
  }

  // Lỗi theo trường, tính live (PRD-02): chỉ đúng trường (dung sai nhắc dung sai, không
  // nhắc số lượng), hiện ngay khi nhập sai và giữ nguyên sau khi bấm Lưu.
  const toleranceError =
    tolerance !== "" && !isPct(tolerance) ? vi.production.invalidTolerance : null;
  const lineErrors = lines.map((l, i) => {
    if (l.inputItemId !== "" && lines.some((m, j) => j !== i && m.inputItemId === l.inputItemId)) {
      return vi.production.duplicateInput;
    }
    if (l.qtyPerUnit !== "" && !isPosQty(l.qtyPerUnit)) return vi.production.invalidInputQty;
    return null;
  });
  const hasFieldErrors = toleranceError !== null || lineErrors.some((e) => e !== null);

  function setLine(i: number, patch: Partial<Line>) {
    setError(null);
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
    // Xóa: thẻ biến mất sau refresh là xác nhận; không cần dòng "đã lưu" (thẻ sẽ unmount).
    if (!remove) setDone(res.data.message);
    router.refresh();
  }

  const canSave =
    editable && !pending && !hasFieldErrors && outputItemId !== "" && tolerance !== "" &&
    lines.every((l) => l.inputItemId !== "" && l.qtyPerUnit !== "");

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
          <input className={inputCls} inputMode="decimal" disabled={!editable} value={tolerance} onChange={(e) => { setError(null); setTolerance(e.target.value); }} />
          {toleranceError ? <span className="block text-sm text-destructive">{toleranceError}</span> : null}
        </label>
      </div>
      {lines.map((l, i) => (
        <div key={i} className="space-y-1">
          <div className="grid gap-2 md:grid-cols-[1fr_10rem_auto]">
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
          {lineErrors[i] ? <p className="text-sm text-destructive">{lineErrors[i]}</p> : null}
        </div>
      ))}
      {editable ? (
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => setLines((cur) => [...cur, { inputItemId: "", qtyPerUnit: "" }])}>
            {vi.production.addInput}
          </Button>
          <Button type="button" disabled={!canSave} onClick={() => save(false)}>{vi.production.standardSave}</Button>
          {output ? (
            <InlineConfirmButton
              label={vi.production.standardRemove}
              confirmText={vi.production.standardRemoveConfirm}
              variant="outline"
              disabled={pending}
              onConfirm={() => void save(true)}
            />
          ) : null}
        </div>
      ) : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {done ? <p className="text-sm text-green-700">{done}</p> : null}
    </div>
  );
}
