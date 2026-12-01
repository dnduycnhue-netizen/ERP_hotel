"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { maintenanceOpAction, reportMaintenanceAction } from "@/features/maintenance/actions";
import {
  MAINT_NOTE_MIN,
  MAINT_PRIORITIES,
  type MaintAssignee,
  type MaintPriority,
  type MaintRoomOption,
  type MaintStatus,
  type MaintTicket,
} from "@/features/maintenance/types";
import { vi } from "@/i18n/vi";
import { useCan } from "@/lib/permissions/permissions-provider";

type Prompt = { id: string; kind: "complete" | "close" | "reopen" | "cancel" | "assign" };

export function MaintenanceBoard({
  propertyId,
  tickets,
  rooms,
  assignees,
  detailBase,
  compact = false,
}: {
  propertyId: string;
  tickets: MaintTicket[];
  rooms: MaintRoomOption[];
  assignees: MaintAssignee[];
  /** Đường dẫn trang chi tiết (desktop); rỗng thì không có link. */
  detailBase: string | null;
  /** Một phiếu (trang chi tiết): ẩn form báo sự cố và bộ lọc, chỉ giữ nút thao tác. */
  compact?: boolean;
}) {
  const router = useRouter();
  const canReport = useCan("maintenance.report");
  const canWork = useCan("maintenance.work");
  const canManage = useCan("maintenance.manage");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [filter, setFilter] = useState<MaintStatus | "all">("all");
  const [prompt, setPrompt] = useState<Prompt | null>(null);
  const [text, setText] = useState("");
  const [assignee, setAssignee] = useState("");
  // Form báo sự cố
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [kind, setKind] = useState<"room" | "area">("room");
  const [roomId, setRoomId] = useState("");
  const [area, setArea] = useState("");
  const [priority, setPriority] = useState<MaintPriority>("normal");

  const T = vi.maintenance;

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

  function submitReport() {
    run(
      () =>
        reportMaintenanceAction({
          propertyId,
          title,
          description: description.trim() === "" ? null : description,
          kind,
          roomId: kind === "room" ? roomId : null,
          area: kind === "area" ? area : null,
          priority,
        }),
      () => {
        setTitle("");
        setDescription("");
        setArea("");
        setRoomId("");
      },
    );
  }

  function confirmPrompt(t: MaintTicket) {
    if (!prompt) return;
    const done = () => {
      setPrompt(null);
      setText("");
      setAssignee("");
    };
    switch (prompt.kind) {
      case "complete":
        return run(() => maintenanceOpAction({ op: "complete", ticketId: t.id, note: text }), done);
      case "close":
        return run(() => maintenanceOpAction({ op: "close", ticketId: t.id, note: text.trim() === "" ? null : text }), done);
      case "reopen":
        return run(() => maintenanceOpAction({ op: "reopen", ticketId: t.id, note: text }), done);
      case "cancel":
        return run(() => maintenanceOpAction({ op: "cancel", ticketId: t.id, note: text }), done);
      case "assign":
        return run(() => maintenanceOpAction({ op: "assign", ticketId: t.id, userId: assignee }), done);
    }
  }

  const needsText = (k: Prompt["kind"]) => k === "complete" || k === "reopen" || k === "cancel";
  const placeholderOf = (k: Prompt["kind"]): string =>
    k === "complete" ? T.action.completeNote : k === "reopen" ? T.action.reopenReason : k === "cancel" ? T.action.cancelReason : T.action.closeNote;

  const visible = tickets.filter((t) => filter === "all" || t.status === filter);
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

      {canReport && !compact ? (
        <section className="space-y-3 rounded-lg border bg-card p-4">
          <h2 className="text-base font-semibold">{T.form.title}</h2>
          <label className="block text-sm">
            <span className="text-muted-foreground">{T.form.titleLabel}</span>
            <input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} className="mt-1 h-10 w-full rounded-md border bg-background px-3" />
          </label>
          <label className="block text-sm">
            <span className="text-muted-foreground">{T.form.description}</span>
            <textarea value={description} maxLength={1000} onChange={(e) => setDescription(e.target.value)} className="mt-1 min-h-16 w-full rounded-md border bg-background p-2" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm">
              <span className="text-muted-foreground">{T.form.kind}</span>
              <select value={kind} onChange={(e) => setKind(e.target.value as "room" | "area")} className="mt-1 h-10 w-full rounded-md border bg-background px-2">
                <option value="room">{T.form.kindRoom}</option>
                <option value="area">{T.form.kindArea}</option>
              </select>
            </label>
            <label className="block text-sm">
              <span className="text-muted-foreground">{T.form.priority}</span>
              <select value={priority} onChange={(e) => setPriority(e.target.value as MaintPriority)} className="mt-1 h-10 w-full rounded-md border bg-background px-2">
                {MAINT_PRIORITIES.map((p) => (
                  <option key={p} value={p}>{T.priority[p]}</option>
                ))}
              </select>
            </label>
          </div>
          {kind === "room" ? (
            <label className="block text-sm">
              <span className="text-muted-foreground">{T.form.room}</span>
              <select value={roomId} onChange={(e) => setRoomId(e.target.value)} className="mt-1 h-10 w-full rounded-md border bg-background px-2">
                <option value="">{T.form.roomPlaceholder}</option>
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>{r.roomNo}</option>
                ))}
              </select>
            </label>
          ) : (
            <label className="block text-sm">
              <span className="text-muted-foreground">{T.form.area}</span>
              <input value={area} maxLength={80} placeholder={T.form.areaPlaceholder} onChange={(e) => setArea(e.target.value)} className="mt-1 h-10 w-full rounded-md border bg-background px-3" />
            </label>
          )}
          <Button
            type="button"
            disabled={pending || title.trim() === "" || (kind === "room" ? roomId === "" : area.trim().length < 2)}
            onClick={submitReport}
          >
            {T.form.submit}
          </Button>
        </section>
      ) : null}

      {compact ? null : (
      <div className="flex flex-wrap gap-2" role="group">
        {(["all", "open", "in_progress", "done", "closed", "cancelled"] as const).map((s) => (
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
      )}

      {visible.length === 0 ? (
        <p className="rounded-lg border bg-card p-6 text-sm text-muted-foreground">{T.empty}</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-left">
              <tr>
                <th className={th}>{T.table.docNo}</th>
                <th className={th}>{T.table.location}</th>
                <th className={th}>{T.table.subject}</th>
                <th className={th}>{T.table.priority}</th>
                <th className={th}>{T.table.status}</th>
                <th className={th}>{T.table.assignee}</th>
                <th className={th}>{T.table.actions}</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((t) => {
                const open = t.status === "open";
                const inProg = t.status === "in_progress";
                const done = t.status === "done";
                const canComplete = inProg && (canManage || (canWork && t.mineAssigned));
                const canCloseOrReopen = done && (canManage || (canReport && t.mineReported));
                const canCancel =
                  (open || inProg) && (canManage || (open && canReport && t.mineReported));
                return (
                  <tr key={t.id} className="border-t align-top">
                    <td className="px-3 py-3 font-mono text-xs whitespace-nowrap">
                      {detailBase ? (
                        <Link href={`${detailBase}/${t.id}`} className="font-bold text-primary hover:underline">
                          {t.docNo}
                        </Link>
                      ) : (
                        t.docNo
                      )}
                    </td>
                    <td className="px-3 py-3">
                      {t.location}
                      {t.roomStatus ? (
                        <span className="block text-xs text-muted-foreground">
                          {vi.roomStatus.status[t.roomStatus as keyof typeof vi.roomStatus.status] ?? t.roomStatus}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-3 py-3">{t.title}</td>
                    <td className="px-3 py-3 whitespace-nowrap">{T.priority[t.priority]}</td>
                    <td className="px-3 py-3 whitespace-nowrap">{T.status[t.status]}</td>
                    <td className="px-3 py-3">{t.assignedToName ?? "—"}</td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-2">
                        {open && canWork ? (
                          <Button type="button" size="sm" disabled={pending} onClick={() => run(() => maintenanceOpAction({ op: "claim", ticketId: t.id }))}>
                            {T.action.claim}
                          </Button>
                        ) : null}
                        {(open || inProg) && canManage ? (
                          <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => { setPrompt({ id: t.id, kind: "assign" }); setAssignee(""); }}>
                            {T.action.assign}
                          </Button>
                        ) : null}
                        {canComplete ? (
                          <Button type="button" size="sm" disabled={pending} onClick={() => { setPrompt({ id: t.id, kind: "complete" }); setText(""); }}>
                            {T.action.complete}
                          </Button>
                        ) : null}
                        {canCloseOrReopen ? (
                          <>
                            <Button type="button" size="sm" disabled={pending} onClick={() => { setPrompt({ id: t.id, kind: "close" }); setText(""); }}>
                              {T.action.close}
                            </Button>
                            <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => { setPrompt({ id: t.id, kind: "reopen" }); setText(""); }}>
                              {T.action.reopen}
                            </Button>
                          </>
                        ) : null}
                        {canCancel ? (
                          <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => { setPrompt({ id: t.id, kind: "cancel" }); setText(""); }}>
                            {T.action.cancel}
                          </Button>
                        ) : null}
                      </div>
                      {prompt?.id === t.id ? (
                        <div className="mt-2 space-y-2">
                          {prompt.kind === "assign" ? (
                            <select value={assignee} onChange={(e) => setAssignee(e.target.value)} className="h-9 w-full rounded-md border bg-background px-2 text-sm">
                              <option value="">{T.action.assignTo}</option>
                              {assignees.map((a) => (
                                <option key={a.id} value={a.id}>{a.name}</option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="text"
                              value={text}
                              maxLength={1000}
                              placeholder={placeholderOf(prompt.kind)}
                              onChange={(e) => setText(e.target.value)}
                              className="h-9 w-full rounded-md border bg-background px-2 text-sm"
                            />
                          )}
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              size="sm"
                              disabled={
                                pending ||
                                (prompt.kind === "assign" ? assignee === "" : needsText(prompt.kind) && text.trim().length < MAINT_NOTE_MIN)
                              }
                              onClick={() => confirmPrompt(t)}
                            >
                              {T.action.confirm}
                            </Button>
                            <Button type="button" size="sm" variant="ghost" onClick={() => setPrompt(null)}>
                              {T.action.back}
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
