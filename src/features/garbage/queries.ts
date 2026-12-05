import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { createClient } from "@/lib/supabase/server";
import type { GarbageList, GarbageReport, GarbageResult } from "./types";

/** Đọc nhật ký rác thải (Q348) qua RPC; quyền kiểm trong Postgres (garbage.view / garbage.record). */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z0-9_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

export async function getGarbageList(propertyId: string, from: string, to: string): Promise<GarbageResult<GarbageList>> {
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc("garbage_list", { p_property: propertyId, p_from: from, p_to: to });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: data as GarbageList };
}

export async function getGarbageReport(propertyId: string, from: string, to: string): Promise<GarbageResult<GarbageReport>> {
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc("garbage_report", { p_property: propertyId, p_from: from, p_to: to });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: data as GarbageReport };
}
