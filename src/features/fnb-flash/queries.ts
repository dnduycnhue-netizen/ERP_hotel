import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { createClient } from "@/lib/supabase/server";
import type { FlashReport, FlashResult } from "./types";

/** Đọc Flash cost F&B (Q337) qua RPC `fnb_flash`; quyền `report.view.rpt_fnb_revenue` kiểm trong Postgres. */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

export async function getFnbFlash(propertyId: string, date: string | null): Promise<FlashResult<FlashReport>> {
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc("fnb_flash", { p_property: propertyId, p_date: date });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: data as FlashReport };
}
