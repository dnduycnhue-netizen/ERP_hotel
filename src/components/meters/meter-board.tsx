"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  recordMeterAction,
  saveMeterAction,
  voidMeterReadingAction,
} from "@/features/meter/actions";
import {
  METER_REASON_MIN,
  METER_UTILITIES,
  type MeterRow,
  type MeterSlot,
  type MeterUtility,
} from "@/features/meter/types";
import { vi } from "@/i18n/vi";
import { useCan } from "@/lib/permissions/permissions-provider";

const dmy = (ymd: string): string => ymd.split("-").reverse().join("/");

/** Buổi mặc định theo giờ Việt Nam: trước 14:00 là sáng, sau đó là tối. */
function defaultSlot(): MeterSlot {
  const hour = Number(
    new Date().toLocaleString("en-GB", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", hour12: false }),
  );
  return hour < 14 ? "morning" : "evening";
}

type Draft = { reading: string; slot: MeterSlot; reset: boolean; reason: string };

export function MeterBoard({ propertyId, meters }: { propertyId: string; meters: MeterRow[] }) {
  const router = useRouter();
  const canRead = useCan("meter.read");
  const canManage = useCan("meter.manage");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [voiding, setVoiding] = useState<string | null>(null);
  const [voidReason, setVoidReason] = useState("");
  // Form thêm đồng hồ
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [utility, setUtility] = useState<MeterUtility>("electric");
  const [location, setLocation] = useState("");
  const [multiplier, setMultiplier] = useState("1");

  const draftOf = (id: string): Draft =>
    drafts[id] ?? { reading: "", slot: defaultSlot(), reset: false, reason: "" };
  const setDraft = (id: string, patch: Partial<Draft>) =>
    setDrafts((prev) => ({ ...prev, [id]: { ...draftOf(id), ...patch } }));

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

  const T = vi.meters;

  return (
    <div className="space-y-4">
      {pending ? (
        <p role="status" aria-live="polite" className="text-sm text-muted-foreground">
          …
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

      {meters.length === 0 ? (
        <p className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">{T.empty}</p>
      ) : (
        <ul className="space-y-3">
          {meters.map((m) => {
            const d = draftOf(m.id);
            return (
              <li key={m.id} className="space-y-3 rounded-xl border bg-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-base font-semibold">
                      {m.name} <span className="text-sm font-normal text-muted-foreground">({m.code})</span>
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {T.utility[m.utility]} · {m.unit}
                      {m.location ? ` · ${m.location}` : ""}
                      {m.multiplier !== 1
                        ? ` · ${T.multiplierShort} ${m.multiplier.toLocaleString("vi-VN")}`
                        : ""}
                    </p>
                  </div>
                  <p className="text-right text-sm">
                    <span className="block text-muted-foreground">{T.lastReading}</span>
                    {m.last
                      ? `${m.last.value.toLocaleString("vi-VN")} ${m.unit} · ${dmy(m.last.date)} ${T.slot[m.last.slot]}`
                      : T.noReading}
                  </p>
                </div>

                {canRead && m.active ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block text-sm">
                        <span className="text-muted-foreground">{T.record.reading}</span>
                        <input
                          type="number"
                          inputMode="decimal"
                          step="any"
                          min={0}
                          value={d.reading}
                          onChange={(e) => setDraft(m.id, { reading: e.target.value })}
                          className="mt-1 h-11 w-full rounded-md border bg-background px-3"
                        />
                      </label>
                      <label className="block text-sm">
                        <span className="text-muted-foreground">{T.record.slot}</span>
                        <select
                          value={d.slot}
                          onChange={(e) => setDraft(m.id, { slot: e.target.value as MeterSlot })}
                          className="mt-1 h-11 w-full rounded-md border bg-background px-2"
                        >
                          <option value="morning">{T.slot.morning}</option>
                          <option value="evening">{T.slot.evening}</option>
                        </select>
                      </label>
                    </div>
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={d.reset}
                        onChange={(e) => setDraft(m.id, { reset: e.target.checked })}
                      />
                      {T.record.reset}
                    </label>
                    {d.reset ? (
                      <input
                        type="text"
                        value={d.reason}
                        maxLength={300}
                        placeholder={T.record.resetReason}
                        onChange={(e) => setDraft(m.id, { reason: e.target.value })}
                        className="h-11 w-full rounded-md border bg-background px-3 text-sm"
                      />
                    ) : null}
                    <Button
                      type="button"
                      className="h-11"
                      disabled={
                        pending ||
                        d.reading.trim() === "" ||
                        !Number.isFinite(Number(d.reading)) ||
                        (d.reset && d.reason.trim().length < METER_REASON_MIN)
                      }
                      onClick={() =>
                        run(
                          () =>
                            recordMeterAction({
                              meterId: m.id,
                              slot: d.slot,
                              reading: Number(d.reading),
                              isReset: d.reset,
                              reason: d.reset ? d.reason : null,
                            }),
                          () => setDraft(m.id, { reading: "", reset: false, reason: "" }),
                        )
                      }
                    >
                      {T.record.submit}
                    </Button>
                  </div>
                ) : null}

                {canManage && m.last ? (
                  voiding === m.last.id ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={voidReason}
                        maxLength={300}
                        placeholder={T.manage.voidReason}
                        onChange={(e) => setVoidReason(e.target.value)}
                        className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                      />
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          disabled={pending || voidReason.trim().length < METER_REASON_MIN}
                          onClick={() =>
                            run(
                              () => voidMeterReadingAction({ readingId: m.last!.id, reason: voidReason }),
                              () => {
                                setVoiding(null);
                                setVoidReason("");
                              },
                            )
                          }
                        >
                          {T.manage.voidConfirm}
                        </Button>
                        <Button type="button" size="sm" variant="ghost" onClick={() => setVoiding(null)}>
                          {vi.roomStatus.cancel}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setVoiding(m.last!.id);
                        setVoidReason("");
                      }}
                    >
                      {T.manage.void}
                    </Button>
                  )
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      {canManage ? (
        <section className="space-y-3 rounded-lg border bg-card p-4">
          <h2 className="text-base font-semibold">{T.manage.title}</h2>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm">
              <span className="text-muted-foreground">{T.manage.code}</span>
              <input value={code} maxLength={40} onChange={(e) => setCode(e.target.value)} className="mt-1 h-10 w-full rounded-md border bg-background px-3" />
            </label>
            <label className="block text-sm">
              <span className="text-muted-foreground">{T.manage.utility}</span>
              <select value={utility} onChange={(e) => setUtility(e.target.value as MeterUtility)} className="mt-1 h-10 w-full rounded-md border bg-background px-2">
                {METER_UTILITIES.map((u) => (
                  <option key={u} value={u}>{T.utility[u]}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="block text-sm">
            <span className="text-muted-foreground">{T.manage.name}</span>
            <input value={name} maxLength={120} onChange={(e) => setName(e.target.value)} className="mt-1 h-10 w-full rounded-md border bg-background px-3" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm">
              <span className="text-muted-foreground">{T.manage.location}</span>
              <input value={location} maxLength={120} onChange={(e) => setLocation(e.target.value)} className="mt-1 h-10 w-full rounded-md border bg-background px-3" />
            </label>
            <label className="block text-sm">
              <span className="text-muted-foreground">{T.manage.multiplier}</span>
              <input type="number" step="any" min={0} value={multiplier} onChange={(e) => setMultiplier(e.target.value)} className="mt-1 h-10 w-full rounded-md border bg-background px-3" />
            </label>
          </div>
          <Button
            type="button"
            disabled={pending || code.trim() === "" || name.trim() === "" || !(Number(multiplier) > 0)}
            onClick={() =>
              run(
                () =>
                  saveMeterAction({
                    propertyId,
                    code,
                    name,
                    utility,
                    location: location.trim() === "" ? null : location,
                    multiplier: Number(multiplier),
                  }),
                () => {
                  setCode("");
                  setName("");
                  setLocation("");
                  setMultiplier("1");
                },
              )
            }
          >
            {T.manage.submit}
          </Button>
        </section>
      ) : null}
    </div>
  );
}
