"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ReasonActionButton } from "@/components/common/reason-action-button";
import { Button } from "@/components/ui/button";
import {
  approveProductionAction,
  rejectProductionAction,
  reverseProductionAction,
} from "@/features/production/actions";
import type { ProductionStatus } from "@/features/production/types";
import { vi } from "@/i18n/vi";

/** Duyệt / từ chối / đảo biên bản pha lóc (nút hiện theo trạng thái; quyền và SoD do Postgres kiểm). */
export function ProductionDecision({
  propertyId,
  id,
  status,
}: {
  propertyId: string;
  id: string;
  status: ProductionStatus;
}) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  // Trạng thái sau thao tác thành công (BKD-02): đổi giao diện ngay, không chờ
  // router.refresh() tải lại dữ liệu server (nút duyệt mất ngay sau khi duyệt...).
  const [doneStatus, setDoneStatus] = useState<ProductionStatus | null>(null);
  const current = doneStatus ?? status;

  async function approve() {
    setPending(true);
    setError(null);
    const res = await approveProductionAction({ propertyId, id, reason: note });
    setPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setDone(res.data.alert ? vi.production.approvedAlert : vi.production.approved);
    setDoneStatus("posted");
    router.refresh();
  }

  if (current === "submitted") {
    return (
      <div className="space-y-3 rounded-xl border bg-card p-4">
        <label className="block space-y-1 text-sm">
          <span className="block font-medium">{vi.production.approveNote}</span>
          <input
            className="h-10 w-full rounded-lg border border-border bg-background px-2.5 text-base"
            maxLength={300}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
        <div className="flex flex-wrap items-start gap-2">
          <Button type="button" disabled={pending} onClick={approve}>{vi.production.approve}</Button>
          <ReasonActionButton
            label={vi.production.reject}
            reasonLabel={vi.production.reasonLabel}
            onSubmit={async (reason) => {
              const res = await rejectProductionAction({ propertyId, id, reason });
              if (res.ok) setDoneStatus("rejected");
              return res.ok ? { ok: true } : { ok: false, error: res.error };
            }}
          />
        </div>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        {done ? <p className="text-sm text-green-700">{done}</p> : null}
      </div>
    );
  }
  if (current === "posted") {
    return (
      <div className="rounded-xl border bg-card p-4">
        {done ? <p className="mb-2 text-sm text-green-700">{done}</p> : null}
        <ReasonActionButton
          label={vi.production.reverse}
          reasonLabel={vi.production.reasonLabel}
          onSubmit={async (reason) => {
            const res = await reverseProductionAction({ propertyId, id, reason });
            if (res.ok) setDoneStatus("reversed");
            return res.ok ? { ok: true } : { ok: false, error: res.error };
          }}
        />
      </div>
    );
  }
  return null;
}
