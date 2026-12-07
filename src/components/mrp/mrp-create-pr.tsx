"use client";

import Link from "next/link";
import { useState } from "react";
import { InlineConfirmButton } from "@/components/common/inline-confirm-button";
import { createPrDraftFromMrpAction } from "@/features/mrp/actions";
import { vi } from "@/i18n/vi";

/** Tạo đề nghị mua NHÁP từ phần thiếu (xác nhận ngay trên trang; chỉ bản nháp, chưa gửi duyệt). */
export function MrpCreatePr({
  propertyId,
  days,
  safety,
  shortCount,
}: {
  propertyId: string;
  days: number;
  safety: string;
  shortCount: number;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ id: string; docNo: string; lines: number } | null>(null);

  async function create() {
    setPending(true);
    setError(null);
    const res = await createPrDraftFromMrpAction({ propertyId, days, safety });
    setPending(false);
    if (!res.ok) return setError(res.error);
    setCreated(res.data);
  }

  if (created) {
    return (
      <p className="rounded-lg border border-green-300 bg-green-50 p-3 text-sm text-green-800">
        {vi.mrp.prCreated.replace("{doc}", created.docNo).replace("{n}", String(created.lines))}{" "}
        <Link className="font-medium underline" href={`/${propertyId}/procurement/pr/${created.id}`}>
          {vi.mrp.prOpen}
        </Link>
      </p>
    );
  }
  return (
    <div className="space-y-2">
      <InlineConfirmButton
        label={vi.mrp.prCreate}
        confirmText={vi.mrp.prConfirm.replace("{n}", String(shortCount))}
        variant="outline"
        disabled={pending}
        onConfirm={() => void create()}
      />
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
