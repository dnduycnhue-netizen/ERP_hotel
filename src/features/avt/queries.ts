import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { createClient } from "@/lib/supabase/server";
import type { AvtDaily, AvtResult, AvtTrendDay } from "./types";

/** Đọc AvT hằng ngày (Q334) qua RPC `avt_daily` / `avt_trend`; quyền `avt.view` kiểm trong Postgres. */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

async function call<T>(fn: string, args: Record<string, unknown>): Promise<AvtResult<T>> {
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc(fn, args);
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: data as T };
}

export const getAvtDaily = (propertyId: string, date: string | null) =>
  call<AvtDaily>("avt_daily", { p_property: propertyId, p_date: date });

export async function getAvtTrend(propertyId: string, days: number): Promise<AvtResult<AvtTrendDay[]>> {
  const res = await call<{ days: AvtTrendDay[] }>("avt_trend", { p_property: propertyId, p_days: days });
  return res.ok ? { ok: true, data: res.data.days } : res;
}
