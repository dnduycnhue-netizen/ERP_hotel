"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { formatMoney } from "@/components/common/money-text";
import { Button } from "@/components/ui/button";
import {
  cancelCompAction,
  decideCompAction,
  requestCompAction,
} from "@/features/comp/actions";
import {
  COMP_NOTE_MIN_OTHER,
  COMP_REASONS,
  COMP_REJECT_NOTE_MIN,
  type CompList,
  type CompReason,
  type CompRecipeOption,
} from "@/features/comp/types";
import { vi } from "@/i18n/vi";
import { useCan } from "@/lib/permissions/permissions-provider";

const dmy = (ymd: string): string => ymd.split("-").reverse().join("/");

export function CompsBoard({
  propertyId,
  list,
  recipes,
}: {
  propertyId: string;
  list: CompList;
  recipes: CompRecipeOption[];
}) {
  const router = useRouter();
  const canRequest = useCan("restaurant.comp.request");
  const canApprove = useCan("restaurant.comp.approve");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [recipeId, setRecipeId] = useState("");
  const [qty, setQty] = useState("");
  const [reason, setReason] = useState<CompReason>("vip");
  const [note, setNote] = useState("");
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState("");

  function run(action: () => Promise<{ ok: true; data: { message: string } } | { ok: false; error: string }>, after?: () => void) {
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

  function submit() {
    run(
      () =>
        requestCompAction({
          propertyId,
          recipeId,
          qty: Number(qty),
          reasonCode: reason,
          note: note.trim() === "" ? null : note,
        }),
      () => {
        setQty("");
        setNote("");
      },
    );
  }

  const T = vi.comps;
  const th = "px-3 py-2.5 text-[11px] font-semibold tracking-wider whitespace-nowrap text-muted-foreground uppercase";

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(
          [
            ["pending", T.totals.pending, String(list.totals.pending)],
            ["approved", T.totals.approved, String(list.totals.approved)],
            ["rejected", T.totals.rejected, String(list.totals.rejected)],
            ["value", T.totals.approvedValue, formatMoney(list.totals.approvedValue)],
          ] as const
        ).map(([key, label, value]) => (
          <div key={key} className="rounded-lg border bg-card p-3">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-lg font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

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

      {canRequest ? (
        <section className="space-y-3 rounded-lg border bg-card p-4">
          <h2 className="text-base font-semibold">{T.form.title}</h2>
          <label className="block text-sm">
            <span className="text-muted-foreground">{T.form.recipe}</span>
            <select
              value={recipeId}
              onChange={(e) => setRecipeId(e.target.value)}
              className="mt-1 h-10 w-full rounded-md border bg-background px-2"
            >
              <option value="">{T.form.recipePlaceholder}</option>
              {recipes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm">
              <span className="text-muted-foreground">{T.form.qty}</span>
              <input
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                className="mt-1 h-10 w-full rounded-md border bg-background px-3"
              />
            </label>
            <label className="block text-sm">
              <span className="text-muted-foreground">{T.form.reason}</span>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value as CompReason)}
                className="mt-1 h-10 w-full rounded-md border bg-background px-2"
              >
                {COMP_REASONS.map((code) => (
                  <option key={code} value={code}>
                    {T.reasons[code]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block text-sm">
            <span className="text-muted-foreground">
              {reason === "other" ? T.form.noteRequired : T.form.note}
            </span>
            <input
              type="text"
              value={note}
              maxLength={300}
              onChange={(e) => setNote(e.target.value)}
              className="mt-1 h-10 w-full rounded-md border bg-background px-3"
            />
          </label>
          <Button
            type="button"
            disabled={
              pending ||
              recipeId === "" ||
              !(Number(qty) > 0) ||
              (reason === "other" && note.trim().length < COMP_NOTE_MIN_OTHER)
            }
            onClick={submit}
          >
            {T.form.submit}
          </Button>
        </section>
      ) : null}

      {list.comps.length === 0 ? (
        <p className="rounded-lg border bg-card p-6 text-sm text-muted-foreground">{T.empty}</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-left">
              <tr>
                <th className={th}>{T.table.date}</th>
                <th className={th}>{T.table.recipe}</th>
                <th className={`${th} text-right`}>{T.table.qty}</th>
                <th className={th}>{T.table.reason}</th>
                <th className={`${th} text-right`}>{T.table.value}</th>
                <th className={th}>{T.table.requestedBy}</th>
                <th className={th}>{T.table.status}</th>
                <th className={th}>{T.table.actions}</th>
              </tr>
            </thead>
            <tbody>
              {list.comps.map((c) => (
                <tr key={c.id} className="border-t align-top">
                  <td className="px-3 py-3 whitespace-nowrap">{dmy(c.businessDate)}</td>
                  <td className="px-3 py-3">{c.recipeName}</td>
                  <td className="px-3 py-3 text-right">{c.qty}</td>
                  <td className="px-3 py-3">
                    {T.reasons[c.reasonCode]}
                    {c.note ? <span className="block text-xs text-muted-foreground">{c.note}</span> : null}
                  </td>
                  <td className="px-3 py-3 text-right">{formatMoney(c.valueAmount)}</td>
                  <td className="px-3 py-3">{c.requestedByName ?? "—"}</td>
                  <td className="px-3 py-3">
                    {T.status[c.status]}
                    {c.decidedByName && c.status !== "pending" ? (
                      <span className="block text-xs text-muted-foreground">
                        {T.decidedBy} {c.decidedByName}
                      </span>
                    ) : null}
                    {c.decisionNote ? (
                      <span className="block text-xs text-muted-foreground">{c.decisionNote}</span>
                    ) : null}
                  </td>
                  <td className="px-3 py-3">
                    {c.status === "pending" ? (
                      <div className="flex flex-wrap gap-2">
                        {canApprove ? (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              disabled={pending}
                              onClick={() => run(() => decideCompAction({ compId: c.id, approve: true }))}
                            >
                              {T.approve}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={pending}
                              onClick={() => {
                                setRejecting(c.id);
                                setRejectNote("");
                              }}
                            >
                              {T.reject}
                            </Button>
                          </>
                        ) : null}
                        {c.mine && canRequest ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={pending}
                            onClick={() => run(() => cancelCompAction(c.id))}
                          >
                            {T.cancel}
                          </Button>
                        ) : null}
                      </div>
                    ) : (
                      "—"
                    )}
                    {rejecting === c.id ? (
                      <div className="mt-2 space-y-2">
                        <input
                          type="text"
                          value={rejectNote}
                          maxLength={300}
                          placeholder={T.rejectNote}
                          onChange={(e) => setRejectNote(e.target.value)}
                          className="h-9 w-full rounded-md border bg-background px-2 text-sm"
                        />
                        <Button
                          type="button"
                          size="sm"
                          disabled={pending || rejectNote.trim().length < COMP_REJECT_NOTE_MIN}
                          onClick={() =>
                            run(
                              () => decideCompAction({ compId: c.id, approve: false, note: rejectNote }),
                              () => setRejecting(null),
                            )
                          }
                        >
                          {T.rejectConfirm}
                        </Button>
                      </div>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
