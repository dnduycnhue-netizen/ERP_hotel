"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { InlineConfirmButton } from "@/components/common/inline-confirm-button";
import { saveUsaliAllocationAction } from "@/features/usali/actions";
import type { UsaliAllocationSource } from "@/features/usali/types";
import { vi } from "@/i18n/vi";

const inputCls = "h-9 w-full rounded-lg border border-border bg-background px-2.5 text-sm";
const PCT_RE = /^\d{1,3}([.,]\d{1,4})?$/;
const toNum = (s: string) => Number(s.replace(",", "."));
const isPct = (s: string) => PCT_RE.test(s.trim()) && toNum(s) > 0 && toNum(s) <= 100;

type Line = { target: string; pct: string };

/** Một bộ phận nguồn: sửa/xóa tỷ lệ phân bổ hoặc tạo mới (source = null → chọn bộ phận nguồn). */
export function UsaliAllocationEditor({
  propertyId,
  source,
  departments,
  editable,
  usedSources = [],
}: {
  propertyId: string;
  source: UsaliAllocationSource | null;
  departments: string[];
  editable: boolean;
  /** Bộ phận đã có quy tắc: không chọn lại ở form thêm mới (tránh ghi đè âm thầm). */
  usedSources?: string[];
}) {
  const router = useRouter();
  const [src, setSrc] = useState(source?.source_department ?? "");
  const [lines, setLines] = useState<Line[]>(
    source ? source.targets.map((t) => ({ target: t.target_department, pct: String(t.pct) })) : [{ target: "", pct: "" }],
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  // Đồng bộ lại khi dữ liệu đã lưu đổi sau router.refresh() (như trình soạn định mức): chỉ reset khi chữ ký đổi.
  const dataSig = source ? source.targets.map((t) => `${t.target_department}:${t.pct}`).join(",") : "";
  const [prevSig, setPrevSig] = useState(dataSig);
  if (prevSig !== dataSig && source) {
    setPrevSig(dataSig);
    setLines(source.targets.map((t) => ({ target: t.target_department, pct: String(t.pct) })));
  }

  const targets = departments.filter((d) => d !== src);
  const lineErrors = lines.map((l, i) => {
    if (l.target !== "" && lines.some((m, j) => j !== i && m.target === l.target)) return vi.usali.allocDuplicate;
    if (l.pct !== "" && !isPct(l.pct)) return vi.usali.allocInvalidPct;
    return null;
  });
  // Tổng chỉ để HIỂN THỊ cảnh báo sớm; Postgres kiểm lại và quyết định.
  const total = lines.reduce((s, l) => (isPct(l.pct) ? s + toNum(l.pct) : s), 0);
  const overTotal = total > 100;
  const hasErrors = lineErrors.some((e) => e !== null) || overTotal;

  function setLine(i: number, patch: Partial<Line>) {
    setError(null);
    setLines((cur) => cur.map((l, k) => (k === i ? { ...l, ...patch } : l)));
  }

  async function save(remove: boolean) {
    setPending(true);
    setError(null);
    setDone(null);
    const res = await saveUsaliAllocationAction({ propertyId, source: src, lines: remove ? [] : lines });
    setPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    if (!remove) setDone(res.data.message);
    if (!source) {
      // Form "thêm quy tắc mới": xóa nhập liệu cũ để không mang sang lần thêm sau.
      setSrc("");
      setLines([{ target: "", pct: "" }]);
    }
    router.refresh();
  }

  const canSave =
    editable && !pending && !hasErrors && src !== "" && lines.every((l) => l.target !== "" && l.pct !== "");

  return (
    <div className="space-y-3 rounded-xl border bg-card p-4">
      {source ? (
        <p className="text-base font-semibold">{source.source_department}</p>
      ) : (
        <select className={inputCls} value={src} onChange={(e) => setSrc(e.target.value)} aria-label={vi.usali.allocSource}>
          <option value="">{vi.usali.allocChoose}</option>
          {departments.filter((d) => !usedSources.includes(d)).map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
      )}
      {lines.map((l, i) => (
        <div key={i} className="space-y-1">
          <div className="grid gap-2 md:grid-cols-[1fr_8rem_auto]">
            <select className={inputCls} disabled={!editable} value={l.target} onChange={(e) => setLine(i, { target: e.target.value })} aria-label={vi.usali.allocTarget}>
              <option value="">{vi.usali.allocChoose}</option>
              {targets.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <input className={inputCls} inputMode="decimal" disabled={!editable} placeholder="%" value={l.pct} onChange={(e) => setLine(i, { pct: e.target.value })} aria-label={vi.usali.allocPct} />
            {editable && lines.length > 1 ? (
              <Button type="button" variant="outline" onClick={() => setLines((cur) => cur.filter((_, k) => k !== i))}>
                {vi.usali.allocRemoveLine}
              </Button>
            ) : null}
          </div>
          {lineErrors[i] ? <p className="text-sm text-destructive">{lineErrors[i]}</p> : null}
        </div>
      ))}
      <p className={overTotal ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
        {overTotal ? vi.usali.allocOver : vi.usali.allocTotal.replace("{pct}", String(total))}
      </p>
      {editable ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" onClick={() => setLines((cur) => [...cur, { target: "", pct: "" }])}>
            {vi.usali.allocAddLine}
          </Button>
          <Button type="button" disabled={!canSave} onClick={() => save(false)}>
            {vi.usali.allocSave}
          </Button>
          {source ? (
            <InlineConfirmButton
              label={vi.usali.allocDelete}
              confirmText={vi.usali.allocDeleteConfirm}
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
