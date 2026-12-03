import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { createClient } from "@/lib/supabase/server";
import type {
  BreakdownDetail,
  BreakdownItem,
  BreakdownList,
  BreakdownReportRow,
  BreakdownResult,
  BreakdownStandardRaw,
} from "./types";

/** Đọc pha lóc (Q339) qua RPC; quyền kiểm trong Postgres. */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z0-9_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

async function call<T>(fn: string, args: Record<string, unknown>): Promise<BreakdownResult<T>> {
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc(fn, args);
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: data as T };
}

export async function getBreakdownItems(propertyId: string): Promise<BreakdownResult<BreakdownItem[]>> {
  const res = await call<{ items: BreakdownItem[] }>("breakdown_items", { p_property: propertyId });
  return res.ok ? { ok: true, data: res.data.items } : res;
}

export const getBreakdownList = (propertyId: string, from: string, to: string) =>
  call<BreakdownList>("breakdown_list", { p_property: propertyId, p_from: from, p_to: to, p_status: null });

export const getBreakdownDetail = (propertyId: string, id: string) =>
  call<BreakdownDetail>("breakdown_get", { p_property: propertyId, p_id: id });

export async function getBreakdownStandards(
  propertyId: string,
): Promise<BreakdownResult<{ editable: boolean; raws: BreakdownStandardRaw[] }>> {
  return call("breakdown_standard_list", { p_property: propertyId });
}

export async function getBreakdownReport(
  propertyId: string,
  from: string,
  to: string,
): Promise<BreakdownResult<BreakdownReportRow[]>> {
  const res = await call<{ rows: BreakdownReportRow[] }>("breakdown_report", {
    p_property: propertyId,
    p_from: from,
    p_to: to,
  });
  return res.ok ? { ok: true, data: res.data.rows } : res;
}

/** Kho của khách sạn (RLS giới hạn theo quyền) để chọn nơi pha lóc. */
export async function listBreakdownWarehouses(
  propertyId: string,
): Promise<BreakdownResult<{ id: string; name: string }[]>> {
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase
    .from("warehouses")
    .select("id, name")
    .eq("property_id", propertyId)
    .order("name");
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: (data ?? []) as { id: string; name: string }[] };
}
