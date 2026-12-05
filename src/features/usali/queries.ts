import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { createClient } from "@/lib/supabase/server";
import type { UsaliAllocationList, UsaliReport, UsaliResult } from "./types";

/** Đọc chi phí theo bộ phận USALI (Q346) qua RPC `usali_report`; quyền `report.view.rpt_opex` kiểm trong Postgres. */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z0-9_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

export async function getUsaliReport(propertyId: string, month: string | null): Promise<UsaliResult<UsaliReport>> {
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc("usali_report", { p_property: propertyId, p_month: month });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: data as UsaliReport };
}

export async function getUsaliAllocations(propertyId: string): Promise<UsaliResult<UsaliAllocationList>> {
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc("usali_allocation_list", { p_property: propertyId });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: data as UsaliAllocationList };
}
