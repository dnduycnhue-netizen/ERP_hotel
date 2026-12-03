"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { InlineConfirmButton } from "@/components/common/inline-confirm-button";
import { saveBreakdownStandardAction } from "@/features/breakdown/actions";
import type { BreakdownItem, BreakdownStandardRaw } from "@/features/breakdown/types";
import { vi } from "@/i18n/vi";
import { resolveUomName, type UomNames } from "@/lib/uom/names";

const inputCls = "h-9 w-full rounded-lg border border-border bg-background px-2.5 text-sm";

// Khớp regex ở server action; dung sai 0–100, tỷ lệ thu được > 0 và ≤ 100 (Postgres kiểm lại).
const PCT_RE = /^\d{1,3}([.,]\d{1,4})?$/;
const toNum = (s: string) => Number(s.replace(",", "."));
const isPct = (s: string) =>
  PCT_RE.test(s.trim()) && Number.isFinite(toNum(s)) && toNum(s) >= 0 && toNum(s) <= 100;
const isYieldPct = (s: string) =>
  PCT_RE.test(s.trim()) && Number.isFinite(toNum(s)) && toNum(s) > 0 && toNum(s) <= 100;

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

  // Thẻ dùng key ổn định theo nguyên liệu (xem standards/page) nên state form không tự
  // đồng bộ khi dữ liệu đã lưu đổi sau router.refresh(): đồng bộ lại khi dữ liệu thật
  // đổi — chỉ khi dataSig đổi thì mới reset, sửa tay chưa lưu không bị mất.
  // (Điều chỉnh state trong lúc render khi prop đổi — pattern React khuyến nghị thay
  // cho setState trong effect.)
  const dataSig = raw
    ? `${raw.tolerance_pct}|${raw.total_yield_pct}|${raw.outputs.map((o) => `${o.output_item_id}:${o.yield_pct}`).join(",")}`
    : "";
  const [prevSig, setPrevSig] = useState(dataSig);
  if (prevSig !== dataSig && raw) {
    setPrevSig(dataSig);
    setTolerance(String(raw.tolerance_pct));
    setLines(raw.outputs.map((o) => ({ outputItemId: o.output_item_id, yieldPct: String(o.yield_pct) })));
  }

  // Lỗi theo trường, tính live: chỉ đúng trường, hiện ngay khi nhập sai và giữ nguyên
  // sau khi bấm Lưu; tổng > 100% báo ngay trước khi gửi (Q339 B3/BKD-01).
  const toleranceError = tolerance !== "" && !isPct(tolerance) ? vi.breakdown.invalidTolerance : null;
  const lineErrors = lines.map((l, i) => {
    if (l.outputItemId !== "" && lines.some((m, j) => j !== i && m.outputItemId === l.outputItemId)) {
      return vi.breakdown.duplicateOutput;
    }
    if (l.yieldPct !== "" && !isYieldPct(l.yieldPct)) return vi.breakdown.invalidYieldPct;
    return null;
  });
  const totalError = total > 100 ? vi.breakdown.totalOver100 : null;
  const hasFieldErrors =
    toleranceError !== null || totalError !== null || lineErrors.some((e) => e !== null);

  function setLine(i: number, patch: Partial<Line>) {
    setError(null);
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
    // Xóa: thẻ biến mất sau refresh là xác nhận; không cần dòng "đã lưu" (thẻ sẽ unmount).
    if (!remove) setDone(res.data.message);
    router.refresh();
  }

  const canSave =
    editable && !pending && !hasFieldErrors && rawItemId !== "" && tolerance !== "" &&
    lines.every((l) => l.outputItemId !== "" && l.yieldPct !== "");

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
          <input className={inputCls} inputMode="decimal" disabled={!editable} value={tolerance} onChange={(e) => { setError(null); setTolerance(e.target.value); }} />
          {toleranceError ? <span className="block text-sm text-destructive">{toleranceError}</span> : null}
        </label>
      </div>
      {lines.map((l, i) => (
        <div key={i} className="space-y-1">
          <div className="grid gap-2 md:grid-cols-[1fr_8rem_auto]">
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
          {lineErrors[i] ? <p className="text-sm text-destructive">{lineErrors[i]}</p> : null}
        </div>
      ))}
      <p className={totalError ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
        {vi.breakdown.standardsTotal}: {total}%
        {totalError ? ` — ${totalError}` : ""}
      </p>
      {editable ? (
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => setLines((cur) => [...cur, { outputItemId: "", yieldPct: "" }])}>
            {vi.breakdown.addOutput}
          </Button>
          <Button type="button" disabled={!canSave} onClick={() => save(false)}>{vi.breakdown.standardSave}</Button>
          {raw ? (
            <InlineConfirmButton
              label={vi.breakdown.standardRemove}
              confirmText={vi.breakdown.standardRemoveConfirm}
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
