import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { createClient } from "@/lib/supabase/server";
import type { MrpPlan, MrpResult } from "./types";

/** Đọc đề xuất nhu cầu vật tư (Q351) qua RPC `mrp_plan`; quyền `mrp.view` kiểm trong Postgres. */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z0-9_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

export async function getMrpPlan(propertyId: string, days: number, safetyPct: string): Promise<MrpResult<MrpPlan>> {
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc("mrp_plan", { p_property: propertyId, p_days: days, p_safety_pct: safetyPct });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: data as MrpPlan };
}
