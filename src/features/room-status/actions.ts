"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import { getRoomHistory } from "./queries";
import { setRoomStatusSchema, type SetRoomStatusInput } from "./schema";
import type { RoomHistoryEvent, RoomStatusResult } from "./types";

/**
 * Đổi trạng thái phòng (Q308) qua RPC `room_status_set`; mọi quy tắc (quyền, luật chuyển,
 * SoD kiểm phòng, lý do khi Hỏng) nằm trong Postgres. Giao diện tự `router.refresh()` khi thành công.
 */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

export async function setRoomStatusAction(
  input: SetRoomStatusInput,
): Promise<RoomStatusResult<{ message: string }>> {
  const parsed = setRoomStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? vi.roomStatus.error };
  }
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { error } = await supabase.rpc("room_status_set", {
    p_room: parsed.data.roomId,
    p_status: parsed.data.status,
    p_reason: parsed.data.reason?.length ? parsed.data.reason : null,
  });
  if (error) {
    return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  }
  return { ok: true, data: { message: vi.roomStatus.updated } };
}

export async function getRoomHistoryAction(
  roomId: string,
): Promise<RoomStatusResult<RoomHistoryEvent[]>> {
  return getRoomHistory(roomId);
}
