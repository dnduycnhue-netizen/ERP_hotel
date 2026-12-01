"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { cancelLinenAction, sendLinenAction } from "@/features/linen/actions";
import {
  LINEN_REASON_MIN,
  type LinenBatch,
  type LinenItemOption,
  type LinenStatus,
} from "@/features/linen/types";
import { vi } from "@/i18n/vi";
import { useCan } from "@/lib/permissions/permissions-provider";

const fmt = (n: number | null): string => (n === null ? vi.linen.hidden : n.toLocaleString("vi-VN"));
const normQty = (s: string): string => s.trim().replace(",", ".");
const when = (iso: string): string =>
  new Date(iso).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });

type FormLine = { itemId: string; qty: string };

export function LinenBoard({
  propertyId,
  batches,
  items,
}: {
  propertyId: string;
  batches: LinenBatch[];
  items: LinenItemOption[];
}) {
  const router = useRouter();
  const canSend = useCan("linen.send");
  const canManage = useCan("linen.manage");
  const canReceive = useCan("linen.receive");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [filter, setFilter] = useState<LinenStatus | "all">("all");
  const [laundry, setLaundry] = useState("");
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<FormLine[]>([{ itemId: "", qty: "" }]);
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const T = vi.linen;

  function run(
    action: () => Promise<{ ok: true; data: { message: string } } | { ok: false; error: string }>,
    after?: () => void,
  ) {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const res = await action();
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setNotice(res.data.message);
      after?.();
      router.refresh();
    });
  }

  const usedIds = new Set(lines.map((l) => l.itemId).filter((id) => id !== ""));
  const formValid =
    laundry.trim().length >= 2 &&
    lines.length > 0 &&
    lines.every((l) => l.itemId !== "" && /^\d{1,9}([.,]\d{1,4})?$/.test(l.qty.trim()) && Number(normQty(l.qty)) > 0) &&
    usedIds.size === lines.length;

  function submitSend() {
    run(
      () =>
        sendLinenAction({
          propertyId,
          laundry,
          note: note.trim() === "" ? null : note,
          lines: lines.map((l) => ({ itemId: l.itemId, qty: normQty(l.qty) })),
        }),
      () => {
        setLaundry("");
        setNote("");
        setLines([{ itemId: "", qty: "" }]);
      },
    );
  }

  const visible = batches.filter((b) => filter === "all" || b.status === filter);
  const th = "px-3 py-2.5 text-[11px] font-semibold tracking-wider whitespace-nowrap text-muted-foreground uppercase";

  return (
    <div className="space-y-4">
      {pending ? (
        <p role="status" aria-live="polite" className="text-sm text-muted-foreground">
          {T.working}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="rounded-lg border bg-card p-3 text-sm">
          {notice}
        </p>
      ) : null}

      {canSend ? (
        <section className="space-y-3 rounded-lg border bg-card p-4">
          <h2 className="text-base font-semibold">{T.form.title}</h2>
          <label className="block text-sm">
            <span className="text-muted-foreground">{T.form.laundry}</span>
            <input value={laundry} maxLength={80} onChange={(e) => setLaundry(e.target.value)} className="mt-1 h-10 w-full rounded-md border bg-background px-3" />
          </label>
          <label className="block text-sm">
            <span className="text-muted-foreground">{T.form.note}</span>
            <input value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} className="mt-1 h-10 w-full rounded-md border bg-background px-3" />
          </label>
          {items.length === 0 ? (
            <p className="text-sm text-muted-foreground">{T.form.noItems}</p>
          ) : (
            <div className="space-y-2">
              {lines.map((l, idx) => (
                <div key={idx} className="grid grid-cols-[1fr_7rem_auto] items-end gap-2">
                  <label className="block text-sm">
                    <span className="text-muted-foreground">{T.form.item}</span>
                    <select
                      value={l.itemId}
                      onChange={(e) => setLines(lines.map((x, i) => (i === idx ? { ...x, itemId: e.target.value } : x)))}
                      className="mt-1 h-10 w-full rounded-md border bg-background px-2"
                    >
                      <option value="">{T.form.itemPlaceholder}</option>
                      {items.map((it) => (
                        <option key={it.id} value={it.id} disabled={usedIds.has(it.id) && l.itemId !== it.id}>
                          {it.name} ({it.uom})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm">
                    <span className="text-muted-foreground">{T.form.qty}</span>
                    <input
                      inputMode="decimal"
                      value={l.qty}
                      onChange={(e) => setLines(lines.map((x, i) => (i === idx ? { ...x, qty: e.target.value } : x)))}
                      className="mt-1 h-10 w-full rounded-md border bg-background px-3"
                    />
                  </label>
                  <Button type="button" variant="ghost" size="sm" disabled={lines.length === 1} onClick={() => setLines(lines.filter((_, i) => i !== idx))}>
                    {T.form.removeLine}
                  </Button>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" disabled={lines.length >= 50} onClick={() => setLines([...lines, { itemId: "", qty: "" }])}>
                {T.form.addLine}
              </Button>
            </div>
          )}
          <div>
            <Button type="button" disabled={pending || !formValid} onClick={submitSend}>
              {T.form.submit}
            </Button>
          </div>
        </section>
      ) : null}

      <div className="flex flex-wrap gap-2" role="group">
        {(["all", "sent", "received", "cancelled"] as const).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={filter === s}
            onClick={() => setFilter(s)}
            className={`rounded-full border px-3 py-1.5 text-sm font-medium ${filter === s ? "border-brand/40 bg-brand/10 text-brand" : "bg-background"}`}
          >
            {s === "all" ? T.filterAll : T.status[s]}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="rounded-lg border bg-card p-6 text-sm text-muted-foreground">{T.empty}</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-left">
              <tr>
                <th className={th}>{T.table.docNo}</th>
                <th className={th}>{T.table.laundry}</th>
                <th className={th}>{T.table.sentAt}</th>
                <th className={th}>{T.table.status}</th>
                <th className={th}>{T.table.totalSent}</th>
                <th className={th}>{T.table.missing}</th>
                <th className={th}>{T.table.damaged}</th>
                <th className={th}>{T.table.actions}</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((b) => {
                const sent = b.status === "sent";
                const canCancel = sent && (canManage || (canSend && b.mineSent));
                return (
                  <tr key={b.id} className="border-t align-top">
                    <td className="px-3 py-3 font-mono text-xs whitespace-nowrap">
                      <Link href={`/${propertyId}/housekeeping/linen/${b.id}`} className="font-bold text-primary hover:underline">
                        {b.docNo}
                      </Link>
                    </td>
                    <td className="px-3 py-3">{b.laundryName}</td>
                    <td className="px-3 py-3 whitespace-nowrap">{when(b.sentAt)}</td>
                    <td className="px-3 py-3 whitespace-nowrap">{T.status[b.status]}</td>
                    <td className="px-3 py-3">{fmt(b.totalSent)}</td>
                    <td className="px-3 py-3">
                      {b.status === "received" ? `${fmt(b.totalMissing)}${b.lossPct !== null ? ` (${b.lossPct.toLocaleString("vi-VN")}%)` : ""}` : "—"}
                    </td>
                    <td className="px-3 py-3">{b.status === "received" ? fmt(b.totalDamaged) : "—"}</td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-2">
                        {sent && canReceive ? (
                          <Link href={`/${propertyId}/housekeeping/linen/${b.id}`} className="inline-flex h-8 items-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground">
                            {T.action.receive}
                          </Link>
                        ) : null}
                        {canCancel ? (
                          <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => { setCancelId(b.id); setReason(""); }}>
                            {T.cancel.button}
                          </Button>
                        ) : null}
                      </div>
                      {cancelId === b.id ? (
                        <div className="mt-2 space-y-2">
                          <input
                            type="text"
                            value={reason}
                            maxLength={300}
                            placeholder={T.cancel.reason}
                            onChange={(e) => setReason(e.target.value)}
                            className="h-9 w-full rounded-md border bg-background px-2 text-sm"
                          />
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              size="sm"
                              disabled={pending || reason.trim().length < LINEN_REASON_MIN}
                              onClick={() => run(() => cancelLinenAction({ batchId: b.id, reason }), () => setCancelId(null))}
                            >
                              {T.cancel.confirm}
                            </Button>
                            <Button type="button" size="sm" variant="ghost" onClick={() => setCancelId(null)}>
                              {T.cancel.back}
                            </Button>
                          </div>
                        </div>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
