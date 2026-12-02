"use client";

import { ReasonActionButton } from "@/components/common/reason-action-button";
import { voidLinenCountAction } from "@/features/linen-stock/actions";
import { vi } from "@/i18n/vi";

/** Hủy lần đếm tồn đồ vải gần nhất kèm lý do (quyền `linen.manage` do RPC kiểm). */
export function LinenCountVoid({ propertyId, countId }: { propertyId: string; countId: string }) {
  return (
    <section className="space-y-2 rounded-lg border bg-card p-4">
      <h2 className="text-base font-semibold">{vi.linenStock.voidTitle}</h2>
      <p className="text-sm text-muted-foreground">{vi.linenStock.voidHint}</p>
      <ReasonActionButton
        size="sm"
        label={vi.linenStock.voidButton}
        reasonLabel={vi.linenStock.voidReason}
        onSubmit={async (reason) => {
          const res = await voidLinenCountAction({ propertyId, countId, reason });
          return res.ok ? { ok: true } : { ok: false, error: res.error };
        }}
      />
    </section>
  );
}
