"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { voidKeyCountAction } from "@/features/keyitem-count/actions";
import { KEY_COUNT_VOID_REASON_MIN } from "@/features/keyitem-count/types";
import { vi } from "@/i18n/vi";

/** Hủy phiếu kiểm kê Key Items kèm lý do (quyền `keycount.review` do RPC kiểm). */
export function KeyItemVoidForm({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  function confirm() {
    setError(null);
    startTransition(async () => {
      const res = await voidKeyCountAction({ sessionId, reason });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.refresh();
    });
  }

  if (!open) {
    return (
      <div>
        <Button type="button" variant="outline" onClick={() => setOpen(true)}>
          {vi.keyCount.review.voidButton}
        </Button>
      </div>
    );
  }
  return (
    <section className="space-y-2 rounded-lg border bg-card p-4">
      <textarea
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder={vi.keyCount.review.voidReason}
        maxLength={300}
        className="min-h-20 w-full rounded-md border bg-background p-2 text-sm"
      />
      {error ? (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      ) : null}
      <div className="flex gap-2">
        <Button type="button" disabled={pending || reason.trim().length < KEY_COUNT_VOID_REASON_MIN} onClick={confirm}>
          {vi.keyCount.review.voidConfirm}
        </Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
          {vi.roomStatus.cancel}
        </Button>
      </div>
    </section>
  );
}
