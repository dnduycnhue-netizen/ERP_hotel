"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { recordGarbageAction } from "@/features/garbage/actions";
import { GARBAGE_CATEGORIES, type GarbageCategory } from "@/features/garbage/types";
import { vi } from "@/i18n/vi";
import { earliestLogDate, isLogDateValid } from "@/lib/log-date";

const inputCls = "h-10 w-full rounded-lg border border-border bg-background px-2.5 text-base";
const WEIGHT_RE = /^\d{1,10}([.,]\d{1,4})?$/;
const MONEY_RE = /^\d{1,16}([.,]\d{1,2})?$/;
const isPositive = (s: string) => WEIGHT_RE.test(s.trim()) && Number(s.replace(",", ".")) > 0;

/** Ghi một dòng nhật ký rác thải; ngày hợp lệ (≤ hôm nay, lùi tối đa 7 ngày) do Postgres kiểm lại. */
export function GarbageForm({ propertyId, today }: { propertyId: string; today: string }) {
  const router = useRouter();
  const [date, setDate] = useState(today);
  const [category, setCategory] = useState<GarbageCategory>("general");
  const [weightKg, setWeightKg] = useState("");
  const [fee, setFee] = useState("");
  const [collector, setCollector] = useState("");
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const weightError = weightKg !== "" && !isPositive(weightKg) ? vi.garbage.invalidWeight : null;
  const feeError = fee !== "" && !MONEY_RE.test(fee.trim()) ? vi.garbage.invalidFee : null;
  const dateError = date !== "" && !isLogDateValid(date, today) ? vi.logDate.range.replace("{min}", earliestLogDate(today)) : null;
  const canSubmit = !dateError && !pending && date !== "" && isPositive(weightKg) && !weightError && !feeError;

  function reset() {
    setDate(today);
    setCategory("general");
    setWeightKg("");
    setFee("");
    setCollector("");
    setNote("");
    setError(null);
    setDone(null);
  }

  async function submit() {
    setPending(true);
    setError(null);
    setDone(null);
    const res = await recordGarbageAction({ propertyId, date, category, weightKg, fee, collector, note });
    setPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setDone(vi.garbage.recorded);
    setWeightKg("");
    setFee("");
    setNote("");
    router.refresh();
  }

  return (
    <div className="space-y-3 rounded-xl border bg-card p-4">
      <h2 className="text-base font-semibold">{vi.garbage.newTitle}</h2>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.garbage.date}</span>
          <input type="date" className={inputCls} value={date} min={earliestLogDate(today)} max={today} onChange={(e) => { setError(null); setDate(e.target.value); }} />
          {dateError ? <span className="block text-sm text-destructive">{dateError}</span> : null}
        </label>
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.garbage.category}</span>
          <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value as GarbageCategory)}>
            {GARBAGE_CATEGORIES.map((c) => (
              <option key={c} value={c}>{vi.garbage.categories[c]}</option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.garbage.weight}</span>
          <input className={inputCls} inputMode="decimal" value={weightKg} onChange={(e) => { setError(null); setWeightKg(e.target.value); }} />
          {weightError ? <span className="block text-sm text-destructive">{weightError}</span> : null}
        </label>
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.garbage.fee}</span>
          <input className={inputCls} inputMode="decimal" value={fee} onChange={(e) => { setError(null); setFee(e.target.value); }} />
          {feeError ? <span className="block text-sm text-destructive">{feeError}</span> : null}
        </label>
        <label className="space-y-1 text-sm md:col-span-1 lg:col-span-2">
          <span className="block font-medium">{vi.garbage.collector}</span>
          <input className={inputCls} maxLength={120} value={collector} onChange={(e) => setCollector(e.target.value)} />
        </label>
        <label className="space-y-1 text-sm md:col-span-1 lg:col-span-2">
          <span className="block font-medium">{vi.garbage.note}</span>
          <input className={inputCls} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={!canSubmit} onClick={submit}>{vi.garbage.submit}</Button>
        <Button type="button" variant="outline" disabled={pending} onClick={reset}>{vi.logForm.clear}</Button>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {done ? <p className="text-sm text-green-700">{done}</p> : null}
    </div>
  );
}
