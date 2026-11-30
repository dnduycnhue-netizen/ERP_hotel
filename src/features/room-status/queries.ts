import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import {
  ROOM_STATUSES,
  type RoomBoard,
  type RoomHistoryEvent,
  type RoomStatusResult,
} from "./types";

/**
 * Đọc bảng phòng / lịch sử (Q308) qua RPC `room_status_board` / `room_status_history`.
 * Quyền, luật chuyển trạng thái và danh sách `next` đã tính trong Postgres; file này chỉ gọi RPC,
 * kiểm hình dạng bằng Zod và đổi snake_case sang camelCase.
 */

const statusSchema = z.enum(ROOM_STATUSES);

const boardSchema = z.object({
  ok: z.literal(true),
  counts: z.record(z.string(), z.number()),
  rooms: z.array(
    z.object({
      id: z.string(),
      room_no: z.string(),
      floor: z.string().nullable(),
      room_type: z.string(),
      status: statusSchema,
      status_at: z.string().nullable(),
      status_by_name: z.string().nullable(),
      reason: z.string().nullable(),
      next: z.array(statusSchema),
    }),
  ),
});

const historySchema = z.object({
  ok: z.literal(true),
  events: z.array(
    z.object({
      from: statusSchema,
      to: statusSchema,
      reason: z.string().nullable(),
      by_name: z.string().nullable(),
      at: z.string(),
    }),
  ),
});

export function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

async function rpcClient(): Promise<SupabaseClient> {
  // Kiểu hàm RPC mới chưa nằm trong database.types.ts cho tới khi sinh lại sau migration.
  return (await createClient()) as unknown as SupabaseClient;
}

export async function getRoomBoard(
  propertyId: string,
): Promise<RoomStatusResult<RoomBoard>> {
  const supabase = await rpcClient();
  const { data, error } = await supabase.rpc("room_status_board", {
    p_property: propertyId,
  });
  if (error) {
    return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  }
  const parsed = boardSchema.safeParse(data);
  if (!parsed.success) {
    return { ok: false, error: vi.roomStatus.error };
  }
  const counts: RoomBoard["counts"] = {};
  for (const status of ROOM_STATUSES) {
    const n = parsed.data.counts[status];
    if (typeof n === "number") counts[status] = n;
  }
  return {
    ok: true,
    data: {
      counts,
      rooms: parsed.data.rooms.map((room) => ({
        id: room.id,
        roomNo: room.room_no,
        floor: room.floor,
        roomType: room.room_type,
        status: room.status,
        statusAt: room.status_at,
        statusByName: room.status_by_name,
        reason: room.reason,
        next: room.next,
      })),
    },
  };
}

export async function getRoomHistory(
  roomId: string,
): Promise<RoomStatusResult<RoomHistoryEvent[]>> {
  const supabase = await rpcClient();
  const { data, error } = await supabase.rpc("room_status_history", {
    p_room: roomId,
    p_limit: 20,
  });
  if (error) {
    return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  }
  const parsed = historySchema.safeParse(data);
  if (!parsed.success) {
    return { ok: false, error: vi.roomStatus.error };
  }
  return {
    ok: true,
    data: parsed.data.events.map((event) => ({
      from: event.from,
      to: event.to,
      reason: event.reason,
      byName: event.by_name,
      at: event.at,
    })),
  };
}
