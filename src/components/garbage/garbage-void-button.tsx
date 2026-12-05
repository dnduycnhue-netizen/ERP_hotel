"use client";

import { useRouter } from "next/navigation";
import { ReasonActionButton } from "@/components/common/reason-action-button";
import { voidGarbageAction } from "@/features/garbage/actions";
import { vi } from "@/i18n/vi";

/** Hủy một dòng nhật ký rác thải (cần lý do); quyền do Postgres kiểm. */
export function GarbageVoidButton({ propertyId, id }: { propertyId: string; id: string }) {
  const router = useRouter();
  return (
    <ReasonActionButton
      label={vi.garbage.void}
      reasonLabel={vi.garbage.voidReasonLabel}
      onSubmit={async (reason) => {
        const res = await voidGarbageAction({ propertyId, id, reason });
        if (res.ok) router.refresh();
        return res.ok ? { ok: true } : { ok: false, error: res.error };
      }}
    />
  );
}
