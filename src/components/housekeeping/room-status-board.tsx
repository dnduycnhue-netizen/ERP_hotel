"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  getRoomHistoryAction,
  setRoomStatusAction,
} from "@/features/room-status/actions";
import {
  ROOM_OOS_REASON_MIN,
  ROOM_STATUSES,
  type RoomBoard,
  type RoomHistoryEvent,
  type RoomRow,
  type RoomStatus,
} from "@/features/room-status/types";
import { vi } from "@/i18n/vi";
import { cn } from "@/lib/utils";

/** Màu theo trạng thái; trạng thái luôn kèm CHỮ, không chỉ dựa vào màu. */
const STATUS_STYLE: Record<RoomStatus, string> = {
  dirty: "border-amber-400 bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-100",
  cleaning: "border-sky-400 bg-sky-50 text-sky-900 dark:bg-sky-950 dark:text-sky-100",
  clean: "border-emerald-400 bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100",
  inspected: "border-teal-500 bg-teal-50 text-teal-900 dark:bg-teal-950 dark:text-teal-100",
  out_of_order: "border-red-400 bg-red-50 text-red-900 dark:bg-red-950 dark:text-red-100",
};

function formatTime(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
  });
}

const EMPTY_SET: ReadonlySet<string> = new Set<string>();

/**
 * Nút chuyển nào được hiện cho một phòng (RS-01): ẩn "Đã kiểm" trên phòng
 * Sạch do chính người xem đặt — SoD `SOD_ROOM_INSPECT` (người kiểm ≠ người
 * đã đặt Sạch, đặc tả M07b §3). Máy chủ vẫn chặn khi bấm, nhưng nút không
 * nên hiện. Các chuyển khác giữ nguyên `next` do RPC quyết (M07b §6–§7):
 * `inspect`/`oos` thuộc `sm_housekeeping` nên người giữ vai trò gộp vẫn
 * thấy nút trên phòng do người khác đặt Sạch — đúng theo ma trận quyền.
 */
export function visibleRoomNext(
  room: RoomRow,
  cleanedByMe: ReadonlySet<string>,
): RoomStatus[] {
  return room.next.filter(
    (status) =>
      !(status === "inspected" && room.status === "clean" && cleanedByMe.has(room.id)),
  );
}

export function RoomStatusBoard({
  board,
  cleanedByMe = EMPTY_SET,
}: {
  board: RoomBoard;
  /**
   * Id các phòng đang Sạch do chính người xem đặt (trang truyền xuống) —
   * dùng để ẩn nút tự kiểm theo SoD, xem `visibleRoomNext`.
   */
  cleanedByMe?: ReadonlySet<string>;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [filter, setFilter] = useState<RoomStatus | "all">("all");
  const [floor, setFloor] = useState<string>("all");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // Phòng đang nhập lý do Hỏng.
  const [oosRoom, setOosRoom] = useState<RoomRow | null>(null);
  const [reason, setReason] = useState("");
  const [historyRoom, setHistoryRoom] = useState<RoomRow | null>(null);
  const [history, setHistory] = useState<RoomHistoryEvent[] | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const floors = useMemo(() => {
    const set = new Set<string>();
    for (const room of board.rooms) set.add(room.floor ?? "");
    return [...set].sort((a, b) => a.localeCompare(b, "vi", { numeric: true }));
  }, [board.rooms]);

  const visible = board.rooms.filter(
    (room) =>
      (filter === "all" || room.status === filter) &&
      (floor === "all" || (room.floor ?? "") === floor),
  );
  const groups = useMemo(() => {
    const map = new Map<string, RoomRow[]>();
    for (const room of visible) {
      const key = room.floor ?? "";
      map.set(key, [...(map.get(key) ?? []), room]);
    }
    return [...map.entries()].sort(([a], [b]) =>
      a.localeCompare(b, "vi", { numeric: true }),
    );
  }, [visible]);

  function change(room: RoomRow, status: RoomStatus, why?: string) {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const res = await setRoomStatusAction({
        roomId: room.id,
        status,
        reason: why ?? null,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setNotice(res.data.message);
      setOosRoom(null);
      setReason("");
      router.refresh();
    });
  }

  function openHistory(room: RoomRow) {
    setHistoryRoom(room);
    setHistory(null);
    setHistoryError(null);
    void getRoomHistoryAction(room.id).then((res) => {
      if (res.ok) setHistory(res.data);
      else setHistoryError(res.error);
    });
  }

  if (board.rooms.length === 0) {
    return (
      <p className="rounded-lg border bg-card p-6 text-sm text-muted-foreground">
        {vi.roomStatus.empty}
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label={vi.roomStatus.title}>
        <button
          type="button"
          onClick={() => setFilter("all")}
          aria-pressed={filter === "all"}
          className={cn(
            "rounded-full border px-3 py-1.5 text-sm font-medium",
            filter === "all" ? "border-brand/40 bg-brand/10 text-brand" : "bg-background",
          )}
        >
          {vi.roomStatus.allStatuses} ({board.rooms.length})
        </button>
        {ROOM_STATUSES.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setFilter(status)}
            aria-pressed={filter === status}
            className={cn(
              "rounded-full border px-3 py-1.5 text-sm font-medium",
              STATUS_STYLE[status],
              filter === status && "ring-2 ring-brand/50",
            )}
          >
            {vi.roomStatus.status[status]} ({board.counts[status] ?? 0})
          </button>
        ))}
      </div>

      {floors.length > 1 ? (
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">{vi.roomStatus.floor}</span>
          <select
            value={floor}
            onChange={(event) => setFloor(event.target.value)}
            className="h-9 rounded-md border bg-background px-2"
          >
            <option value="all">{vi.roomStatus.allFloors}</option>
            {floors.map((f) => (
              <option key={f} value={f}>
                {f === "" ? vi.roomStatus.noFloor : `${vi.roomStatus.floor} ${f}`}
              </option>
            ))}
          </select>
        </label>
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

      {groups.map(([floorKey, rooms]) => (
        <section key={floorKey} className="space-y-2">
          <h2 className="text-sm font-semibold text-muted-foreground">
            {floorKey === "" ? vi.roomStatus.noFloor : `${vi.roomStatus.floor} ${floorKey}`}
          </h2>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {rooms.map((room) => (
              <li
                key={room.id}
                className={cn("rounded-lg border p-3 text-sm", STATUS_STYLE[room.status])}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-base font-bold">{room.roomNo}</p>
                    <p className="text-xs opacity-80">{room.roomType}</p>
                  </div>
                  <span className="rounded-full border border-current px-2 py-0.5 text-xs font-semibold">
                    {vi.roomStatus.status[room.status]}
                  </span>
                </div>
                {room.statusAt ? (
                  <p className="mt-1 text-xs opacity-80">
                    {vi.roomStatus.updatedBy} {room.statusByName ?? "—"}{" "}
                    {vi.roomStatus.updatedAt} {formatTime(room.statusAt)}
                  </p>
                ) : null}
                {room.reason ? (
                  <p className="mt-1 text-xs">
                    {vi.roomStatus.reasonLabel}: {room.reason}
                  </p>
                ) : null}
                <div className="mt-2 flex flex-wrap gap-2">
                  {visibleRoomNext(room, cleanedByMe).map((status) => (
                    <Button
                      key={status}
                      type="button"
                      size="sm"
                      variant={status === "out_of_order" ? "outline" : "default"}
                      disabled={pending}
                      onClick={() => {
                        if (status === "out_of_order") {
                          setOosRoom(room);
                          setReason("");
                          setError(null);
                        } else {
                          change(room, status);
                        }
                      }}
                    >
                      {vi.roomStatus.action[status]}
                    </Button>
                  ))}
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => openHistory(room)}
                  >
                    {vi.roomStatus.history}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {oosRoom ? (
        <section
          role="dialog"
          aria-label={vi.roomStatus.action.out_of_order}
          className="space-y-2 rounded-lg border bg-card p-4"
        >
          <p className="font-medium">
            {vi.roomStatus.action.out_of_order} — {oosRoom.roomNo}
          </p>
          <textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder={vi.roomStatus.reasonPlaceholder}
            maxLength={300}
            className="min-h-20 w-full rounded-md border bg-background p-2 text-sm"
          />
          {reason.trim().length > 0 && reason.trim().length < ROOM_OOS_REASON_MIN ? (
            <p className="text-xs text-red-700">{vi.roomStatus.reasonTooShort}</p>
          ) : null}
          <div className="flex gap-2">
            <Button
              type="button"
              disabled={pending || reason.trim().length < ROOM_OOS_REASON_MIN}
              onClick={() => change(oosRoom, "out_of_order", reason.trim())}
            >
              {vi.roomStatus.confirm}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setOosRoom(null)}>
              {vi.roomStatus.cancel}
            </Button>
          </div>
        </section>
      ) : null}

      {historyRoom ? (
        <section
          role="dialog"
          aria-label={vi.roomStatus.historyTitle}
          className="space-y-2 rounded-lg border bg-card p-4"
        >
          <p className="font-medium">
            {vi.roomStatus.historyTitle} — {historyRoom.roomNo}
          </p>
          {historyError ? (
            <p role="alert" className="text-sm text-red-700">{historyError}</p>
          ) : history === null ? (
            <p className="text-sm text-muted-foreground">{vi.roomStatus.historyLoading}</p>
          ) : history.length === 0 ? (
            <p className="text-sm text-muted-foreground">{vi.roomStatus.historyEmpty}</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {history.map((event) => (
                <li key={`${event.at}-${event.to}`}>
                  {formatTime(event.at)} · {vi.roomStatus.status[event.from]} →{" "}
                  {vi.roomStatus.status[event.to]} · {event.byName ?? "—"}
                  {event.reason ? ` · ${event.reason}` : ""}
                </li>
              ))}
            </ul>
          )}
          <Button type="button" variant="ghost" onClick={() => setHistoryRoom(null)}>
            {vi.roomStatus.close}
          </Button>
        </section>
      ) : null}
    </div>
  );
}
