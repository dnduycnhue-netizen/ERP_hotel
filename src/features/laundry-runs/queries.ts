import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { createClient } from "@/lib/supabase/server";
import type { LaundryList, LaundryReport, LaundryResult } from "./types";

/** Đọc nhật ký giặt nội bộ (Q349) qua RPC; quyền kiểm trong Postgres (laundry.view / laundry.record). */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z0-9_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

export async function getLaundryList(propertyId: string, from: string, to: string): Promise<LaundryResult<LaundryList>> {
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc("laundry_list", { p_property: propertyId, p_from: from, p_to: to });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: data as LaundryList };
}

export async function getLaundryReport(
  propertyId: string,
  from: string,
  to: string,
  externalPrice: string | null,
): Promise<LaundryResult<LaundryReport>> {
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc("laundry_report", {
    p_property: propertyId,
    p_from: from,
    p_to: to,
    p_external_price: externalPrice,
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: data as LaundryReport };
}
