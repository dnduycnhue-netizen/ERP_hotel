"use client";

import { useRouter } from "next/navigation";
import { ReasonActionButton } from "@/components/common/reason-action-button";
import { voidLaundryAction } from "@/features/laundry-runs/actions";
import { vi } from "@/i18n/vi";

/** Hủy một mẻ giặt nội bộ (cần lý do); quyền do Postgres kiểm. */
export function LaundryVoidButton({ propertyId, id }: { propertyId: string; id: string }) {
  const router = useRouter();
  return (
    <ReasonActionButton
      label={vi.laundry.void}
      reasonLabel={vi.laundry.voidReasonLabel}
      onSubmit={async (reason) => {
        const res = await voidLaundryAction({ propertyId, id, reason });
        if (res.ok) router.refresh();
        return res.ok ? { ok: true } : { ok: false, error: res.error };
      }}
    />
  );
}
