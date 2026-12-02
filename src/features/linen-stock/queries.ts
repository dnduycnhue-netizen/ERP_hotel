import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { createClient } from "@/lib/supabase/server";
import type { LinenCountForm, LinenParList, LinenStockReport, LinenStockResult } from "./types";

/** Đọc tồn đồ vải / par / form đếm mù (Q331) qua RPC `linen_*`; người đếm chỉ nhận form tối thiểu. */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

async function call<T>(fn: string, args: Record<string, unknown>): Promise<LinenStockResult<T>> {
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc(fn, args);
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: data as T };
}

export const getLinenStockReport = (propertyId: string) =>
  call<LinenStockReport>("linen_stock_report", { p_property: propertyId });
export const getLinenParList = (propertyId: string) =>
  call<LinenParList>("linen_par_list", { p_property: propertyId });
export const getLinenCountForm = (propertyId: string) =>
  call<LinenCountForm>("linen_count_form", { p_property: propertyId });
