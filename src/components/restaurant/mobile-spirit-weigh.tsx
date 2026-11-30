"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  openSpiritSessionAction,
  saveSpiritLineAction,
  submitSpiritSessionAction,
} from "@/features/spirit-weigh/actions";
import type {
  SpiritItem,
  SpiritToday,
  SpiritWarehouse,
} from "@/features/spirit-weigh/types";
import { interpolate } from "@/components/count/count-utils";
import { validateSpiritDraft } from "@/features/spirit-weigh/validate";
import { vi } from "@/i18n/vi";

type Draft = { sealed: string; weights: string[] };

function initialDraft(item: SpiritItem): Draft {
  return {
    // Chưa có dòng đã lưu → để trống, buộc người cân gõ số (kể cả 0) để không bỏ sót mặt hàng.
    sealed: item.hasLine ? String(item.sealedCount) : "",
    weights: item.openWeightsG.map(String),
  };
}

/** Ml tạm tính chỉ để người cân đối chiếu số vừa nhập (hiển thị); số chính thức do Postgres tính. */
function estimateMl(item: SpiritItem, draft: Draft): number {
  const sealed = Number(draft.sealed) || 0;
  const open = draft.weights.reduce((sum, w) => {
    const grams = Number(w);
    return sum + (Number.isFinite(grams) ? Math.max(grams - item.tareG, 0) / item.densityGMl : 0);
  }, 0);
  return Math.round(sealed * item.bottleMl + open);
}

export function MobileSpiritWeigh({
  propertyId,
  warehouses,
  warehouseId,
  today,
}: {
  propertyId: string;
  warehouses: SpiritWarehouse[];
  warehouseId: string;
  today: SpiritToday;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Draft>>(() =>
    Object.fromEntries(today.items.map((item) => [item.id, initialDraft(item)])),
  );

  const session = today.session;
  const recount = session?.status === "recount";
  const editable = (item: SpiritItem): boolean =>
    session !== null &&
    (session.status === "open" || (recount && item.needsRecount));

  function setDraft(itemId: string, patch: Partial<Draft>) {
    setDrafts((prev) => ({ ...prev, [itemId]: { ...prev[itemId], ...patch } }));
  }

  function start() {
    setError(null);
    startTransition(async () => {
      const res = await openSpiritSessionAction({ propertyId, warehouseId });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.refresh();
    });
  }

  function submit() {
    if (!session) return;
    setError(null);
    setNotice(null);
    // Kiểm toàn bộ bản nháp trước khi gửi để báo lỗi rõ và không lưu dở dang.
    for (const item of today.items.filter(editable)) {
      const draft = drafts[item.id] ?? initialDraft(item);
      const problem = validateSpiritDraft(item, draft.sealed, draft.weights);
      if (problem?.kind === "sealedMissing") {
        setError(interpolate(vi.spiritWeigh.sealedRequired, { name: item.name }));
        return;
      }
      if (problem?.kind === "weightMissing") {
        setError(interpolate(vi.spiritWeigh.weightRequired, { name: item.name }));
        return;
      }
      if (problem?.kind === "weightOutOfRange") {
        setError(
          interpolate(vi.spiritWeigh.weightOutOfRange, {
            name: item.name,
            weight: problem.weight.toLocaleString("vi-VN"),
            min: problem.min.toLocaleString("vi-VN"),
            max: problem.max.toLocaleString("vi-VN"),
          }),
        );
        return;
      }
    }
    startTransition(async () => {
      for (const item of today.items.filter(editable)) {
        const draft = drafts[item.id] ?? initialDraft(item);
        const res = await saveSpiritLineAction({
          sessionId: session.id,
          itemId: item.id,
          sealed: Number(draft.sealed) || 0,
          openWeights: draft.weights.map(Number).filter((w) => Number.isFinite(w) && w > 0),
        });
        if (!res.ok) {
          setError(`${item.name}: ${res.error}`);
          return;
        }
      }
      const res = await submitSpiritSessionAction(session.id);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setNotice(res.data.message);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">{vi.spiritWeigh.mobileTitle}</h1>
        <p className="mt-1 text-base text-muted-foreground">{vi.spiritWeigh.mobileHint}</p>
      </div>

      {warehouses.length > 1 ? (
        <label className="block text-base">
          <span className="text-muted-foreground">{vi.spiritWeigh.warehouse}</span>
          <select
            value={warehouseId}
            onChange={(event) =>
              router.push(`/m/${propertyId}/restaurant/bar-weigh?w=${event.target.value}`)
            }
            className="mt-1 h-11 w-full rounded-md border bg-background px-2"
          >
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      {error ? (
        <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-base text-red-900">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="rounded-lg border bg-card p-3 text-base">
          {notice}
        </p>
      ) : null}

      {today.items.length === 0 ? (
        <p className="rounded-lg border bg-card p-4 text-base text-muted-foreground">
          {vi.spiritWeigh.noItems}
        </p>
      ) : session === null ? (
        <Button type="button" className="h-12 w-full text-base" disabled={pending} onClick={start}>
          {vi.spiritWeigh.start}
        </Button>
      ) : session.status === "submitted" ? (
        <p className="rounded-lg border bg-card p-4 text-base">{vi.spiritWeigh.alreadySubmitted}</p>
      ) : (
        <>
          {recount ? (
            <p className="rounded-lg border border-amber-400 bg-amber-50 p-3 text-base text-amber-900">
              {vi.spiritWeigh.recountNeeded}
            </p>
          ) : null}
          <ul className="space-y-3">
            {today.items.map((item) => {
              const draft = drafts[item.id] ?? initialDraft(item);
              const canEdit = editable(item);
              return (
                <li key={item.id} className="space-y-2 rounded-xl border bg-card p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-base font-semibold">{item.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {item.bottleMl} {vi.spiritWeigh.bottleMl}
                      </p>
                    </div>
                    {item.needsRecount ? (
                      <span className="rounded-full border border-amber-500 px-2 py-0.5 text-sm font-semibold text-amber-800">
                        {vi.spiritWeigh.needsRecount}
                      </span>
                    ) : null}
                  </div>
                  <label className="block text-base">
                    <span className="text-muted-foreground">{vi.spiritWeigh.sealed}</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      placeholder={vi.spiritWeigh.sealedPlaceholder}
                      value={draft.sealed}
                      disabled={!canEdit}
                      onChange={(event) => setDraft(item.id, { sealed: event.target.value })}
                      className="mt-1 h-11 w-full rounded-md border bg-background px-3"
                    />
                  </label>
                  <div className="space-y-2">
                    <p className="text-base text-muted-foreground">{vi.spiritWeigh.openBottles}</p>
                    {draft.weights.map((weight, index) => (
                      <div key={index} className="flex gap-2">
                        <input
                          type="number"
                          inputMode="decimal"
                          step="0.1"
                          min={0}
                          value={weight}
                          placeholder={vi.spiritWeigh.weightPlaceholder}
                          disabled={!canEdit}
                          onChange={(event) =>
                            setDraft(item.id, {
                              weights: draft.weights.map((w, i) => (i === index ? event.target.value : w)),
                            })
                          }
                          className="h-11 min-w-0 flex-1 rounded-md border bg-background px-3"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          disabled={!canEdit}
                          onClick={() =>
                            setDraft(item.id, { weights: draft.weights.filter((_, i) => i !== index) })
                          }
                        >
                          {vi.spiritWeigh.removeBottle}
                        </Button>
                      </div>
                    ))}
                    {canEdit ? (
                      <Button
                        type="button"
                        variant="outline"
                        className="h-11"
                        onClick={() => setDraft(item.id, { weights: [...draft.weights, ""] })}
                      >
                        {vi.spiritWeigh.addBottle}
                      </Button>
                    ) : null}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {vi.spiritWeigh.estimate}: {estimateMl(item, draft)} {vi.spiritWeigh.ml}
                  </p>
                </li>
              );
            })}
          </ul>
          <Button type="button" className="h-12 w-full text-base" disabled={pending} onClick={submit}>
            {vi.spiritWeigh.submit}
          </Button>
        </>
      )}
    </div>
  );
}
