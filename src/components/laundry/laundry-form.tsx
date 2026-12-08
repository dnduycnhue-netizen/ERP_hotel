"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { recordLaundryAction } from "@/features/laundry-runs/actions";
import { LAUNDRY_LOAD_TYPES, type LaundryLoadType } from "@/features/laundry-runs/types";
import { vi } from "@/i18n/vi";
import { earliestLogDate, isLogDateValid } from "@/lib/log-date";

const inputCls = "h-10 w-full rounded-lg border border-border bg-background px-2.5 text-base";
const WEIGHT_RE = /^\d{1,10}([.,]\d{1,4})?$/;
const MONEY_RE = /^\d{1,16}([.,]\d{1,2})?$/;
const isPositive = (s: string) => WEIGHT_RE.test(s.trim()) && Number(s.replace(",", ".")) > 0;
const isCycles = (s: string) => /^\d{1,2}$/.test(s.trim()) && Number(s) >= 1;

/** Ghi một mẻ giặt nội bộ; ngày hợp lệ (≤ hôm nay, lùi tối đa 7 ngày) do Postgres kiểm lại. */
export function LaundryForm({ propertyId, today }: { propertyId: string; today: string }) {
  const router = useRouter();
  const [date, setDate] = useState(today);
  const [loadType, setLoadType] = useState<LaundryLoadType>("room_linen");
  const [weightKg, setWeightKg] = useState("");
  const [cycles, setCycles] = useState("1");
  const [chemical, setChemical] = useState("");
  const [energy, setEnergy] = useState("");
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const weightError = weightKg !== "" && !isPositive(weightKg) ? vi.laundry.invalidWeight : null;
  const cyclesError = !isCycles(cycles) ? vi.laundry.invalidCycles : null;
  const chemError = chemical !== "" && !MONEY_RE.test(chemical.trim()) ? vi.laundry.invalidMoney : null;
  const energyError = energy !== "" && !MONEY_RE.test(energy.trim()) ? vi.laundry.invalidMoney : null;
  const dateError = date !== "" && !isLogDateValid(date, today) ? vi.logDate.range.replace("{min}", earliestLogDate(today)) : null;
  const canSubmit = !dateError &&
    !pending && date !== "" && isPositive(weightKg) && !cyclesError && !chemError && !energyError;

  function reset() {
    setDate(today);
    setLoadType("room_linen");
    setWeightKg("");
    setCycles("1");
    setChemical("");
    setEnergy("");
    setNote("");
    setError(null);
    setDone(null);
  }

  async function submit() {
    setPending(true);
    setError(null);
    setDone(null);
    const res = await recordLaundryAction({
      propertyId, date, loadType, weightKg, cycles, chemicalCost: chemical, energyCost: energy, note,
    });
    setPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setDone(vi.laundry.recorded);
    setWeightKg("");
    setChemical("");
    setEnergy("");
    setNote("");
    router.refresh();
  }

  return (
    <div className="space-y-3 rounded-xl border bg-card p-4">
      <h2 className="text-base font-semibold">{vi.laundry.newTitle}</h2>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.laundry.date}</span>
          <input type="date" className={inputCls} value={date} min={earliestLogDate(today)} max={today} onChange={(e) => { setError(null); setDate(e.target.value); }} />
          {dateError ? <span className="block text-sm text-destructive">{dateError}</span> : null}
        </label>
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.laundry.loadType}</span>
          <select className={inputCls} value={loadType} onChange={(e) => setLoadType(e.target.value as LaundryLoadType)}>
            {LAUNDRY_LOAD_TYPES.map((c) => (
              <option key={c} value={c}>{vi.laundry.types[c]}</option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.laundry.weight}</span>
          <input className={inputCls} inputMode="decimal" value={weightKg} onChange={(e) => { setError(null); setWeightKg(e.target.value); }} />
          {weightError ? <span className="block text-sm text-destructive">{weightError}</span> : null}
        </label>
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.laundry.cycles}</span>
          <input className={inputCls} inputMode="numeric" value={cycles} onChange={(e) => { setError(null); setCycles(e.target.value); }} />
          {cyclesError ? <span className="block text-sm text-destructive">{cyclesError}</span> : null}
        </label>
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.laundry.chemical}</span>
          <input className={inputCls} inputMode="decimal" value={chemical} onChange={(e) => { setError(null); setChemical(e.target.value); }} />
          {chemError ? <span className="block text-sm text-destructive">{chemError}</span> : null}
        </label>
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.laundry.energy}</span>
          <input className={inputCls} inputMode="decimal" value={energy} onChange={(e) => { setError(null); setEnergy(e.target.value); }} />
          {energyError ? <span className="block text-sm text-destructive">{energyError}</span> : null}
        </label>
        <label className="space-y-1 text-sm md:col-span-2">
          <span className="block font-medium">{vi.laundry.note}</span>
          <input className={inputCls} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={!canSubmit} onClick={submit}>{vi.laundry.submit}</Button>
        <Button type="button" variant="outline" disabled={pending} onClick={reset}>{vi.logForm.clear}</Button>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {done ? <p className="text-sm text-green-700">{done}</p> : null}
    </div>
  );
}
