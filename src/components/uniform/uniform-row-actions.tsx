"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { InlineConfirmButton } from "@/components/common/inline-confirm-button";
import { ReasonActionButton } from "@/components/common/reason-action-button";
import { Button } from "@/components/ui/button";
import { markUniformLostAction, returnUniformAction, voidUniformAction } from "@/features/uniform/actions";
import { vi } from "@/i18n/vi";

const inputCls = "h-9 rounded-lg border border-border bg-background px-2.5 text-sm";

/** Thao tác trên một phiếu đang giữ: trả lại, đánh dấu mất (kèm khoản trừ + lý do), hủy. Quyền do Postgres kiểm. */
export function UniformRowActions({
  propertyId,
  id,
  canIssue,
  canVoid,
  canManage,
}: {
  propertyId: string;
  id: string;
  canIssue: boolean;
  canVoid: boolean;
  canManage: boolean;
}) {
  const router = useRouter();
  const [lostOpen, setLostOpen] = useState(false);
  const [deduction, setDeduction] = useState("");
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function giveBack() {
    setPending(true);
    setError(null);
    const res = await returnUniformAction({ propertyId, id });
    setPending(false);
    if (!res.ok) return setError(res.error);
    router.refresh();
  }

  async function markLost() {
    setPending(true);
    setError(null);
    const res = await markUniformLostAction({ propertyId, id, deduction, reason });
    setPending(false);
    if (!res.ok) return setError(res.error);
    setLostOpen(false);
    router.refresh();
  }

  const deductionOk = /^\d{1,16}([.,]\d{1,2})?$/.test(deduction.trim());

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {canIssue ? (
          <InlineConfirmButton
            label={vi.uniform.giveBack}
            confirmText={vi.uniform.giveBackConfirm}
            variant="outline"
            disabled={pending}
            onConfirm={() => void giveBack()}
          />
        ) : null}
        {canManage ? (
          <Button type="button" variant="outline" disabled={pending} onClick={() => setLostOpen((v) => !v)}>
            {vi.uniform.markLost}
          </Button>
        ) : null}
        {canVoid ? (
          <ReasonActionButton
            label={vi.uniform.void}
            reasonLabel={vi.uniform.voidReasonLabel}
            onSubmit={async (r) => {
              const res = await voidUniformAction({ propertyId, id, reason: r });
              if (res.ok) router.refresh();
              return res.ok ? { ok: true } : { ok: false, error: res.error };
            }}
          />
        ) : null}
      </div>
      {lostOpen ? (
        <div className="space-y-2 rounded-lg border p-3">
          <label className="block space-y-1 text-sm">
            <span className="block font-medium">{vi.uniform.deduction}</span>
            <input className={inputCls} inputMode="decimal" value={deduction} onChange={(e) => { setError(null); setDeduction(e.target.value); }} />
          </label>
          <label className="block space-y-1 text-sm">
            <span className="block font-medium">{vi.uniform.lostReasonLabel}</span>
            <input className={`${inputCls} w-full`} maxLength={300} value={reason} onChange={(e) => { setError(null); setReason(e.target.value); }} />
          </label>
          <Button type="button" disabled={pending || !deductionOk || reason.trim().length < 3} onClick={() => void markLost()}>
            {vi.uniform.markLostConfirm}
          </Button>
        </div>
      ) : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
