/**
 * Hợp đồng dữ liệu trạng thái phòng (Q308) — đặc tả docs/modules/M07b-room-status.md.
 * Khớp jsonb của RPC `room_status_board` / `room_status_set` / `room_status_history`.
 */

export const ROOM_STATUSES = [
  "dirty",
  "cleaning",
  "clean",
  "inspected",
  "out_of_order",
] as const;
export type RoomStatus = (typeof ROOM_STATUSES)[number];

/** Lý do tối thiểu khi đặt phòng Hỏng (ký tự). */
export const ROOM_OOS_REASON_MIN = 5;
export const ROOM_REASON_MAX = 300;

export type RoomRow = {
  id: string;
  roomNo: string;
  floor: string | null;
  roomType: string;
  status: RoomStatus;
  statusAt: string | null;
  statusByName: string | null;
  reason: string | null;
  /** Các trạng thái người xem được phép chuyển tới (quyền + luật đã tính trong Postgres). */
  next: RoomStatus[];
};

export type RoomBoard = {
  counts: Partial<Record<RoomStatus, number>>;
  rooms: RoomRow[];
};

export type RoomHistoryEvent = {
  from: RoomStatus;
  to: RoomStatus;
  reason: string | null;
  byName: string | null;
  at: string;
};

export type RoomStatusResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };
