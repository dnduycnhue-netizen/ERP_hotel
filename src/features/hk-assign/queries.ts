import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { createClient } from "@/lib/supabase/server";
import type { HkBoard, HkMyRoom, HkReconcile, HkResult } from "./types";

/** Đọc phân phòng / đối soát (Q328) qua RPC `hk_assign_*`, `hk_my_rooms`; quyền kiểm trong Postgres. */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

async function call<T>(fn: string, args: Record<string, unknown>): Promise<HkResult<T>> {
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc(fn, args);
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: data as T };
}

export function getHkBoard(propertyId: string, date: string | null) {
  return call<HkBoard>("hk_assign_board", { p_property: propertyId, p_date: date });
}

export function getHkReconcile(propertyId: string, date: string | null) {
  return call<HkReconcile>("hk_assign_reconcile", { p_property: propertyId, p_date: date });
}

export async function getMyRooms(propertyId: string): Promise<HkResult<{ date: string; rooms: HkMyRoom[] }>> {
  return call("hk_my_rooms", { p_property: propertyId, p_date: null });
}
