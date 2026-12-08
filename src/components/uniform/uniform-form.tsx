"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { issueUniformAction } from "@/features/uniform/actions";
import { vi } from "@/i18n/vi";
import { earliestLogDate, isLogDateValid } from "@/lib/log-date";

const inputCls = "h-10 w-full rounded-lg border border-border bg-background px-2.5 text-base";
const MONEY_RE = /^\d{1,16}([.,]\d{1,2})?$/;

/** Cấp đồng phục cho nhân viên; ngày hợp lệ (≤ hôm nay, lùi tối đa 7 ngày) do Postgres kiểm lại. */
export function UniformForm({ propertyId, today }: { propertyId: string; today: string }) {
  const router = useRouter();
  const [employeeCode, setEmployeeCode] = useState("");
  const [employeeName, setEmployeeName] = useState("");
  const [department, setDepartment] = useState("");
  const [itemName, setItemName] = useState("");
  const [size, setSize] = useState("");
  const [qty, setQty] = useState("1");
  const [unitValue, setUnitValue] = useState("");
  const [date, setDate] = useState(today);
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const qtyError = !/^\d{1,2}$/.test(qty.trim()) || Number(qty) < 1 || Number(qty) > 20 ? vi.uniform.invalidQty : null;
  const valueError = unitValue !== "" && !MONEY_RE.test(unitValue.trim()) ? vi.uniform.invalidMoney : null;
  const dateError = date !== "" && !isLogDateValid(date, today) ? vi.logDate.range.replace("{min}", earliestLogDate(today)) : null;
  const canSubmit = !dateError &&
    !pending && employeeCode.trim() !== "" && employeeName.trim() !== "" && itemName.trim() !== "" &&
    date !== "" && !qtyError && !valueError;

  function reset() {
    setEmployeeCode("");
    setEmployeeName("");
    setDepartment("");
    setItemName("");
    setSize("");
    setQty("1");
    setUnitValue("");
    setDate(today);
    setNote("");
    setError(null);
    setDone(null);
  }

  async function submit() {
    setPending(true);
    setError(null);
    setDone(null);
    const res = await issueUniformAction({
      propertyId, employeeCode, employeeName, department, itemName, size, qty, unitValue, date, note,
    });
    setPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setDone(vi.uniform.issued);
    setItemName("");
    setSize("");
    setQty("1");
    setNote("");
    router.refresh();
  }

  const field = (label: string, node: React.ReactNode) => (
    <label className="space-y-1 text-sm">
      <span className="block font-medium">{label}</span>
      {node}
    </label>
  );

  return (
    <div className="space-y-3 rounded-xl border bg-card p-4">
      <h2 className="text-base font-semibold">{vi.uniform.newTitle}</h2>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
        {field(vi.uniform.employeeCode, <input className={inputCls} maxLength={30} value={employeeCode} onChange={(e) => { setError(null); setEmployeeCode(e.target.value); }} />)}
        {field(vi.uniform.employeeName, <input className={inputCls} maxLength={120} value={employeeName} onChange={(e) => { setError(null); setEmployeeName(e.target.value); }} />)}
        {field(vi.uniform.department, <input className={inputCls} maxLength={80} value={department} onChange={(e) => setDepartment(e.target.value)} />)}
        {field(vi.uniform.date, <><input type="date" className={inputCls} value={date} min={earliestLogDate(today)} max={today} onChange={(e) => { setError(null); setDate(e.target.value); }} />{dateError ? <span className="block text-sm text-destructive">{dateError}</span> : null}</>)}
        {field(vi.uniform.itemName, <input className={inputCls} maxLength={80} value={itemName} onChange={(e) => { setError(null); setItemName(e.target.value); }} />)}
        {field(vi.uniform.size, <input className={inputCls} maxLength={20} value={size} onChange={(e) => setSize(e.target.value)} />)}
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.uniform.qty}</span>
          <input className={inputCls} inputMode="numeric" value={qty} onChange={(e) => { setError(null); setQty(e.target.value); }} />
          {qtyError ? <span className="block text-sm text-destructive">{qtyError}</span> : null}
        </label>
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.uniform.unitValue}</span>
          <input className={inputCls} inputMode="decimal" value={unitValue} onChange={(e) => { setError(null); setUnitValue(e.target.value); }} />
          {valueError ? <span className="block text-sm text-destructive">{valueError}</span> : null}
        </label>
        {field(vi.uniform.note, <input className={`${inputCls} md:col-span-2`} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />)}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={!canSubmit} onClick={submit}>{vi.uniform.submit}</Button>
        <Button type="button" variant="outline" disabled={pending} onClick={reset}>{vi.logForm.clear}</Button>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {done ? <p className="text-sm text-green-700">{done}</p> : null}
    </div>
  );
}
