import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { createClient } from "@/lib/supabase/server";
import type { ExpiryReport, ExpiryResult } from "./types";

/** Đọc báo cáo lô sắp/đã hết hạn qua RPC `stock_expiry_report` (quyền `stock.view_qty`). */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

export async function getExpiryReport(
  propertyId: string,
  days: number,
  warehouseId: string | null,
): Promise<ExpiryResult<ExpiryReport>> {
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc("stock_expiry_report", {
    p_property_id: propertyId,
    p_days: days,
    p_warehouse_id: warehouseId,
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: data as ExpiryReport };
}
