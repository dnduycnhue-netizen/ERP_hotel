"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { InlineConfirmButton } from "@/components/common/inline-confirm-button";
import { ReasonActionButton } from "@/components/common/reason-action-button";
import {
  approveIntercoAction,
  cancelIntercoAction,
  closeShortIntercoAction,
  rejectIntercoAction,
  sendIntercoAction,
  submitIntercoAction,
} from "@/features/interco/actions";
import type { IntercoDetail } from "@/features/interco/types";
import { vi } from "@/i18n/vi";

/** Nút theo trạng thái; quyền và SoD do Postgres kiểm lại (nút chỉ gợi ý theo quyền đã tính). */
export function IntercoActions({ propertyId, detail }: { propertyId: string; detail: IntercoDetail }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const { id, status } = detail.transfer;
  const base = { propertyId, id };

  async function run(fn: () => Promise<{ ok: boolean; error?: string }>) {
    setPending(true);
    setError(null);
    const res = await fn();
    setPending(false);
    if (!res.ok) return setError(res.error ?? vi.interco.invalidInput);
    router.refresh();
  }
  const reasonBtn = (label: string, call: (reason: string) => Promise<{ ok: boolean; error?: string }>) => (
    <ReasonActionButton
      label={label}
      reasonLabel={vi.interco.reasonLabel}
      onSubmit={async (reason) => {
        const res = await call(reason);
        if (res.ok) router.refresh();
        return res.ok ? { ok: true } : { ok: false, error: res.error ?? vi.interco.invalidInput };
      }}
    />
  );

  const buttons: React.ReactNode[] = [];
  if (status === "draft" && detail.can_send)
    buttons.push(<InlineConfirmButton key="submit" label={vi.interco.submit} confirmText={vi.interco.submitConfirm} disabled={pending} onConfirm={() => void run(() => submitIntercoAction(base))} />);
  if (status === "pending_approval" && detail.can_approve) {
    buttons.push(<InlineConfirmButton key="approve" label={vi.interco.approve} confirmText={vi.interco.approveConfirm} disabled={pending} onConfirm={() => void run(() => approveIntercoAction(base))} />);
    buttons.push(<span key="reject">{reasonBtn(vi.interco.reject, (reason) => rejectIntercoAction({ ...base, reason }))}</span>);
  }
  if (status === "approved" && detail.can_send)
    buttons.push(<InlineConfirmButton key="send" label={vi.interco.send} confirmText={vi.interco.sendConfirm} disabled={pending} onConfirm={() => void run(() => sendIntercoAction(base))} />);
  if (status === "short_pending" && detail.can_close)
    buttons.push(<span key="close">{reasonBtn(vi.interco.closeShort, (reason) => closeShortIntercoAction({ ...base, reason }))}</span>);
  if (["draft", "pending_approval", "approved"].includes(status) && (detail.can_send || detail.can_close))
    buttons.push(<span key="cancel">{reasonBtn(vi.interco.cancel, (reason) => cancelIntercoAction({ ...base, reason }))}</span>);

  if (buttons.length === 0) return null;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-start gap-2">{buttons}</div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
