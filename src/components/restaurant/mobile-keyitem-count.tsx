"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  openKeyCountAction,
  saveKeyCountLineAction,
  setKeyCountReasonAction,
  submitKeyCountAction,
} from "@/features/keyitem-count/actions";
import {
  KEY_COUNT_REASONS,
  type KeyCountItem,
  type KeyCountReason,
  type KeyCountToday,
  type KeyCountWarehouse,
} from "@/features/keyitem-count/types";
import { interpolate } from "@/components/count/count-utils";
import { vi } from "@/i18n/vi";
import { resolveUomName, type UomNames } from "@/lib/uom/names";

const QTY_RE = /^\d{1,8}([.,]\d{1,4})?$/;
const normQty = (s: string): string => s.trim().replace(",", ".");

type ReasonDraft = { code: KeyCountReason | ""; note: string };

export type MobileKeyItemCountProps = {
  propertyId: string;
  warehouses: KeyCountWarehouse[];
  warehouseId: string;
  today: KeyCountToday;
  /** Bản đồ mã đơn vị → tên tiếng Việt (server đọc một lần, truyền xuống). */
  uomNames: UomNames;
  /** Nếu có, thông báo thành công đưa ra ngoài để còn lại sau khi màn đếm được dựng lại theo trạng thái phiếu. */
  onNotice?: (message: string | null) => void;
};

export function MobileKeyItemCount({
  propertyId,
  warehouses,
  warehouseId,
  today,
  uomNames,
  onNotice,
}: MobileKeyItemCountProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // Chưa có số đã lưu → để trống, buộc người đếm gõ số (kể cả 0) để không bỏ sót mặt hàng.
  const [qty, setQty] = useState<Record<string, string>>(() =>
    Object.fromEntries(today.items.map((i) => [i.id, i.countedQty === null ? "" : String(i.countedQty)])),
  );
  const [reasons, setReasons] = useState<Record<string, ReasonDraft>>(() =>
    Object.fromEntries(today.items.map((i) => [i.id, { code: i.reasonCode ?? "", note: i.reasonNote ?? "" }])),
  );

  const session = today.session;
  const status = session?.status ?? null;
  const editable = (item: KeyCountItem): boolean =>
    status === "open" || (status === "recount" && item.needsRecount);
  const T = vi.keyCount;

  function start() {
    setError(null);
    startTransition(async () => {
      const res = await openKeyCountAction({ propertyId, warehouseId });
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
    if (status === "need_reason") {
      const missing = today.items.find((i) => i.needsReason && (reasons[i.id]?.code ?? "") === "");
      if (missing) {
        setError(interpolate(T.reasonRequired, { name: missing.name }));
        return;
      }
    } else {
      const bad = today.items.filter(editable).find((i) => !QTY_RE.test((qty[i.id] ?? "").trim()));
      if (bad) {
        setError(interpolate(T.qtyRequired, { name: bad.name }));
        return;
      }
    }
    startTransition(async () => {
      if (status === "need_reason") {
        for (const item of today.items.filter((i) => i.needsReason)) {
          const d = reasons[item.id];
          const res = await setKeyCountReasonAction({
            sessionId: session.id,
            itemId: item.id,
            reason: d.code as KeyCountReason,
            note: d.note.trim() === "" ? null : d.note,
          });
          if (!res.ok) {
            setError(`${item.name}: ${res.error}`);
            return;
          }
        }
      } else {
        for (const item of today.items.filter(editable)) {
          const res = await saveKeyCountLineAction({ sessionId: session.id, itemId: item.id, qty: normQty(qty[item.id]) });
          if (!res.ok) {
            setError(`${item.name}: ${res.error}`);
            return;
          }
        }
      }
      const res = await submitKeyCountAction(session.id);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      // Chỉ giữ thông báo ra ngoài khi nộp xong hẳn (NEW-01): bước chuyển
      // sang "đếm lại" / "chọn lý do" đã có khung vàng theo trạng thái phiếu
      // sau khi tải lại — đưa thêm thông báo đó ra ngoài làm nó hiện 2 lần.
      if (res.data.status === "submitted") {
        if (onNotice) onNotice(res.data.message);
        else setNotice(res.data.message);
      }
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">{T.mobileTitle}</h1>
        <p className="mt-1 text-base text-muted-foreground">{T.mobileHint}</p>
      </div>

      {warehouses.length > 1 ? (
        <label className="block text-base">
          <span className="text-muted-foreground">{T.warehouse}</span>
          <select
            value={warehouseId}
            onChange={(e) => router.push(`/m/${propertyId}/restaurant/key-count?w=${e.target.value}`)}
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

      {session === null ? (
        <Button type="button" className="h-12 w-full text-base" disabled={pending} onClick={start}>
          {T.start}
        </Button>
      ) : status === "submitted" ? (
        <p className="rounded-lg border bg-card p-4 text-base">{T.alreadySubmitted}</p>
      ) : (
        <>
          {status === "recount" ? (
            <p className="rounded-lg border border-amber-400 bg-amber-50 p-3 text-base text-amber-900">{T.recountNeeded}</p>
          ) : null}
          {status === "need_reason" ? (
            <p className="rounded-lg border border-amber-400 bg-amber-50 p-3 text-base text-amber-900">{T.reasonNeeded}</p>
          ) : null}
          <ul className="space-y-3">
            {today.items.map((item) => {
              const canEdit = editable(item);
              const rd = reasons[item.id] ?? { code: "", note: "" };
              return (
                <li key={item.id} className="space-y-2 rounded-xl border bg-card p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-base font-semibold">{item.name}</p>
                      <p className="text-sm text-muted-foreground">{resolveUomName(uomNames, item.uom)}</p>
                    </div>
                    {item.needsRecount ? (
                      <span className="rounded-full border border-amber-500 px-2 py-0.5 text-sm font-semibold text-amber-800">{T.needsRecount}</span>
                    ) : null}
                    {item.needsReason ? (
                      <span className="rounded-full border border-amber-500 px-2 py-0.5 text-sm font-semibold text-amber-800">{T.needsReason}</span>
                    ) : null}
                  </div>
                  <label className="block text-base">
                    <span className="text-muted-foreground">{T.counted} ({resolveUomName(uomNames, item.uom)})</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder={T.qtyPlaceholder}
                      value={qty[item.id] ?? ""}
                      disabled={!canEdit}
                      onChange={(e) => setQty({ ...qty, [item.id]: e.target.value })}
                      className="mt-1 h-11 w-full rounded-md border bg-background px-3"
                    />
                  </label>
                  {item.needsReason ? (
                    <div className="space-y-2">
                      <select
                        value={rd.code}
                        onChange={(e) => setReasons({ ...reasons, [item.id]: { ...rd, code: e.target.value as KeyCountReason | "" } })}
                        className="h-11 w-full rounded-md border bg-background px-2"
                      >
                        <option value="">{T.reasonPlaceholder}</option>
                        {KEY_COUNT_REASONS.map((r) => (
                          <option key={r} value={r}>
                            {T.reason[r]}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        maxLength={300}
                        placeholder={T.reasonNote}
                        value={rd.note}
                        onChange={(e) => setReasons({ ...reasons, [item.id]: { ...rd, note: e.target.value } })}
                        className="h-11 w-full rounded-md border bg-background px-3"
                      />
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
          <Button type="button" className="h-12 w-full text-base" disabled={pending} onClick={submit}>
            {status === "need_reason" ? T.submitReasons : T.submit}
          </Button>
        </>
      )}
    </div>
  );
}
