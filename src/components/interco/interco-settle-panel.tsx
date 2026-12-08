"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { InlineConfirmButton } from "@/components/common/inline-confirm-button";
import { formatMoney } from "@/components/common/money-text";
import { ReasonActionButton } from "@/components/common/reason-action-button";
import { Button } from "@/components/ui/button";
import {
  confirmIntercoSettlementAction,
  createIntercoSettlementAction,
  rejectIntercoSettlementAction,
} from "@/features/interco/actions";
import type { IntercoSettleList } from "@/features/interco/types";
import { vi } from "@/i18n/vi";

const inputCls = "h-10 w-full rounded-lg border border-border bg-background px-2.5 text-base";
const AMOUNT_RE = /^\d{1,16}([.,]\d{1,2})?$/;

const STATUS = {
  pending: vi.interco.settleStatusPending,
  confirmed: vi.interco.settleStatusConfirmed,
  rejected: vi.interco.settleStatusRejected,
};

/** Thanh toán công nợ nội bộ: bên trả ghi nhận, bên thu xác nhận (SoD và vượt số còn nợ do Postgres kiểm). */
export function IntercoSettlePanel({ propertyId, data, today }: { propertyId: string; data: IntercoSettleList; today: string }) {
  const router = useRouter();
  const [cp, setCp] = useState(data.outstanding_payable[0]?.counterparty_entity_id ?? "");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today);
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const amountError = amount !== "" && (!AMOUNT_RE.test(amount.trim()) || Number(amount.replace(",", ".")) <= 0) ? vi.interco.settleInvalidAmount : null;
  const canCreate = data.can_settle && !pending && cp !== "" && amount !== "" && !amountError && reference.trim() !== "" && date !== "";

  async function create() {
    setPending(true);
    setError(null);
    setDone(null);
    const res = await createIntercoSettlementAction({ propertyId, counterpartyId: cp, amount, paidDate: date, reference, note });
    setPending(false);
    if (!res.ok) return setError(res.error);
    setDone(vi.interco.settleCreated);
    setAmount("");
    setReference("");
    setNote("");
    router.refresh();
  }

  return (
    <section className="space-y-3">
      <h2 className="text-base font-semibold">{vi.interco.settleTitle}</h2>
      <p className="text-sm text-muted-foreground">{vi.interco.settleHint}</p>

      {data.can_settle && data.outstanding_payable.length > 0 ? (
        <div className="space-y-3 rounded-xl border bg-card p-4">
          <div className="grid gap-3 md:grid-cols-4">
            <label className="space-y-1 text-sm">
              <span className="block font-medium">{vi.interco.settleCounterparty}</span>
              <select className={inputCls} value={cp} onChange={(e) => setCp(e.target.value)}>
                {data.outstanding_payable.map((o) => (
                  <option key={o.counterparty_entity_id} value={o.counterparty_entity_id}>
                    {o.counterparty} — {vi.interco.settleOutstanding.replace("{amount}", formatMoney(o.amount))}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-sm">
              <span className="block font-medium">{vi.interco.settleAmount}</span>
              <input className={inputCls} inputMode="decimal" value={amount} onChange={(e) => { setError(null); setAmount(e.target.value); }} />
              {amountError ? <span className="block text-sm text-destructive">{amountError}</span> : null}
            </label>
            <label className="space-y-1 text-sm">
              <span className="block font-medium">{vi.interco.settleDate}</span>
              <input type="date" className={inputCls} value={date} max={today} onChange={(e) => setDate(e.target.value)} />
            </label>
            <label className="space-y-1 text-sm">
              <span className="block font-medium">{vi.interco.settleReference}</span>
              <input className={inputCls} maxLength={120} value={reference} onChange={(e) => setReference(e.target.value)} />
            </label>
          </div>
          <label className="block space-y-1 text-sm">
            <span className="block font-medium">{vi.interco.settleNote}</span>
            <input className={inputCls} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <Button type="button" disabled={!canCreate} onClick={create}>{vi.interco.settleSubmit}</Button>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          {done ? <p className="text-sm text-green-700">{done}</p> : null}
        </div>
      ) : data.can_settle ? (
        <p className="text-sm text-muted-foreground">{vi.interco.settleNoOutstanding}</p>
      ) : null}

      {data.rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{vi.interco.settleNone}</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="px-3 py-2 text-left font-medium">{vi.interco.settleDate}</th>
                <th className="px-3 py-2 text-left font-medium">{vi.interco.counterparty}</th>
                <th className="px-3 py-2 text-left font-medium">{vi.interco.settleReference}</th>
                <th className="px-3 py-2 text-right font-medium">{vi.interco.amount}</th>
                <th className="px-3 py-2 text-left font-medium">{vi.interco.colStatus}</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r) => (
                <tr key={r.id} className="border-t align-top">
                  <td className="px-3 py-2">{r.paid_date}</td>
                  <td className="px-3 py-2">{r.counterparty} <span className="text-xs text-muted-foreground">({r.role === "payer" ? vi.interco.settleRolePayer : vi.interco.settleRolePayee})</span></td>
                  <td className="px-3 py-2">{r.reference}{r.note ? <span className="block text-xs text-muted-foreground">{r.note}</span> : null}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatMoney(r.amount)}</td>
                  <td className="px-3 py-2">{STATUS[r.status]}{r.reject_reason ? <span className="block text-xs text-muted-foreground">{r.reject_reason}</span> : null}</td>
                  <td className="px-3 py-2">
                    {r.status === "pending" && r.role === "payee" && data.can_settle ? (
                      <div className="flex flex-wrap gap-2">
                        <InlineConfirmButton
                          label={vi.interco.settleConfirm}
                          confirmText={vi.interco.settleConfirmText}
                          onConfirm={async () => {
                            const res = await confirmIntercoSettlementAction({ propertyId, id: r.id });
                            if (!res.ok) setError(res.error);
                            else router.refresh();
                          }}
                        />
                        <ReasonActionButton
                          label={vi.interco.settleReject}
                          reasonLabel={vi.interco.reasonLabel}
                          onSubmit={async (reason) => {
                            const res = await rejectIntercoSettlementAction({ propertyId, id: r.id, reason });
                            if (res.ok) router.refresh();
                            return res.ok ? { ok: true } : { ok: false, error: res.error };
                          }}
                        />
                      </div>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {error ? <p className="p-3 text-sm text-destructive">{error}</p> : null}
        </div>
      )}
    </section>
  );
}
