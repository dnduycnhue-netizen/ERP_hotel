"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { saveHkAssignmentsAction } from "@/features/hk-assign/actions";
import type { HkBoard } from "@/features/hk-assign/types";
import { vi } from "@/i18n/vi";

/** Soạn phân phòng theo ngày; chỉ gửi những phòng đổi so với bản đang lưu. Quyền/ngày do RPC kiểm. */
export function HkAssignEditor({ propertyId, board }: { propertyId: string; board: HkBoard }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const initial = Object.fromEntries(board.rooms.map((r) => [r.room_id, r.attendant_id ?? ""]));
  const [choice, setChoice] = useState<Record<string, string>>(initial);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  function save() {
    const lines = board.rooms
      .filter((r) => (choice[r.room_id] ?? "") !== (r.attendant_id ?? ""))
      .map((r) => ({ roomId: r.room_id, attendantId: choice[r.room_id] === "" ? null : choice[r.room_id] }));
    setError(null);
    setInfo(null);
    if (lines.length === 0) {
      setInfo(vi.hkAssign.noChanges);
      return;
    }
    startTransition(async () => {
      const res = await saveHkAssignmentsAction({ propertyId, date: board.date, lines });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setInfo(res.data.message);
      router.refresh();
    });
  }

  if (board.rooms.length === 0) {
    return <p className="text-sm text-muted-foreground">{vi.hkAssign.noRooms}</p>;
  }

  return (
    <section className="space-y-3 rounded-lg border bg-card p-4">
      <div>
        <h2 className="text-base font-semibold">
          {vi.hkAssign.editorTitle} — {board.date}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {board.editable ? vi.hkAssign.editorHint : vi.hkAssign.readOnlyNote}
        </p>
        {board.attendants.length === 0 ? (
          <p className="mt-1 text-sm text-muted-foreground">{vi.hkAssign.noAttendants}</p>
        ) : null}
      </div>
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50 text-left">
              <th className="px-3 py-2 font-medium">{vi.hkAssign.colRoom}</th>
              <th className="px-3 py-2 font-medium">{vi.hkAssign.colFloor}</th>
              <th className="px-3 py-2 font-medium">{vi.hkAssign.colStatus}</th>
              <th className="px-3 py-2 font-medium">{vi.hkAssign.colAttendant}</th>
            </tr>
          </thead>
          <tbody>
            {board.rooms.map((r) => (
              <tr key={r.room_id} className="border-b last:border-0">
                <td className="px-3 py-2 font-medium">{r.room_no}</td>
                <td className="px-3 py-2">{r.floor ?? vi.common.noData}</td>
                <td className="px-3 py-2">{vi.roomStatus.status[r.status as keyof typeof vi.roomStatus.status] ?? r.status}</td>
                <td className="px-3 py-2">
                  <select
                    value={choice[r.room_id] ?? ""}
                    disabled={!board.editable || pending}
                    onChange={(e) => setChoice((prev) => ({ ...prev, [r.room_id]: e.target.value }))}
                    className="h-9 w-full min-w-44 rounded-lg border border-border bg-background px-2"
                  >
                    <option value="">{vi.hkAssign.unassigned}</option>
                    {board.attendants.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name ?? a.code ?? a.id}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {board.editable ? (
        <Button type="button" disabled={pending} onClick={save}>
          {vi.hkAssign.save}
        </Button>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {info ? <p className="text-sm text-muted-foreground">{info}</p> : null}
    </section>
  );
}
