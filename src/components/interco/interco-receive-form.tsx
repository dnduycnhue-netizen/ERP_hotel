"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { receiveIntercoAction } from "@/features/interco/actions";
import type { IntercoLine } from "@/features/interco/types";
import { vi } from "@/i18n/vi";
import { enqueueOfflineJob } from "@/lib/offline/db";
import { useOfflineSync } from "@/lib/offline/use-offline-sync";
import { resolveUomName, type UomNames } from "@/lib/uom/names";

const inputCls = "h-10 w-full rounded-lg border border-border bg-background px-2.5 text-base";
const OK_RE = /^\d{1,10}([.,]\d{1,4})?$/;

/** Nhận MÙ: đếm số thực nhận từng dòng, không có số lượng gửi nào để so; Postgres kiểm giới hạn. */
export function IntercoReceiveForm({
  propertyId,
  id,
  lines,
  uomNames,
}: {
  propertyId: string;
  id: string;
  lines: IntercoLine[];
  uomNames: UomNames;
}) {
  const router = useRouter();
  const { online } = useOfflineSync({
    onIntercoReceiveSynced: ({ transferId }) => {
      if (transferId === id) router.refresh();
    },
  });
  const [queued, setQueued] = useState(false);
  const [qty, setQty] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ok = lines.every((l) => OK_RE.test((qty[l.id] ?? "").trim()));

  async function submit() {
    setPending(true);
    setError(null);
    // Cùng một khóa cho lần gửi trực tiếp và lần xếp hàng nếu gửi bị đứt (Q371).
    const clientUuid = crypto.randomUUID();
    const input = { propertyId, id, clientUuid, lines: lines.map((l) => ({ lineId: l.id, qty: (qty[l.id] ?? "").trim() })) };
    // Q368: mất mạng (hoặc gửi bị đứt) thì xếp hàng; gửi lại được nhờ kiểm trạng thái phiếu.
    let res: Awaited<ReturnType<typeof receiveIntercoAction>> | null = null;
    if (online) {
      try {
        res = await receiveIntercoAction(input);
      } catch {
        res = null;
      }
    }
    if (res === null) {
      try {
        await enqueueOfflineJob({
          propertyId,
          grId: null,
          countId: null,
          kind: "interco_receive",
          clientUuid,
          payload: { kind: "interco_receive", input },
          createdAt: Date.now(),
        });
        setQueued(true);
      } catch {
        setError(vi.offline.queueUnavailable);
      }
      setPending(false);
      return;
    }
    setPending(false);
    if (!res.ok) return setError(res.error);
    router.refresh();
  }

  return (
    <div className="space-y-3 rounded-xl border bg-card p-4">
      <h2 className="text-base font-semibold">{vi.interco.receiveTitle}</h2>
      <p className="text-sm text-muted-foreground">{vi.interco.receiveHint}</p>
      {lines.map((l) => (
        <label key={l.id} className="grid gap-2 text-sm md:grid-cols-[1fr_10rem] md:items-center">
          <span>
            <span className="font-medium">{l.name}</span> <span className="text-xs text-muted-foreground">{l.code}{l.lot_no ? ` · ${l.lot_no}` : ""} · {resolveUomName(uomNames, l.uom)}</span>
          </span>
          <input className={inputCls} inputMode="decimal" placeholder="0" value={qty[l.id] ?? ""} onChange={(e) => { setError(null); setQty((c) => ({ ...c, [l.id]: e.target.value })); }} aria-label={l.name} />
        </label>
      ))}
      <Button type="button" disabled={pending || queued || !ok} onClick={submit}>{vi.interco.receiveSubmit}</Button>
      {queued ? <p className="text-sm text-amber-700">{vi.offline.queuedInterco}</p> : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
