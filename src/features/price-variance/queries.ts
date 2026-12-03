import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { createClient } from "@/lib/supabase/server";
import type { PriceVarianceReport, PriceVarianceResult } from "./types";

/** Đọc biến động giá nhập (Q335) qua RPC `price_variance`; quyền `stock.view_value` kiểm trong Postgres. */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

export async function getPriceVariance(
  propertyId: string,
  from: string,
  to: string,
): Promise<PriceVarianceResult<PriceVarianceReport>> {
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc("price_variance", {
    p_property: propertyId,
    p_from: from,
    p_to: to,
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: data as PriceVarianceReport };
}
