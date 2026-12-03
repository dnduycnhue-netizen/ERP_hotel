import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { createClient } from "@/lib/supabase/server";
import type {
  ProductionDetail,
  ProductionItem,
  ProductionList,
  ProductionReportRow,
  ProductionResult,
  ProductionStandardOutput,
} from "./types";

/** Đọc sản xuất lô (Q341) qua RPC; quyền kiểm trong Postgres. */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

async function call<T>(fn: string, args: Record<string, unknown>): Promise<ProductionResult<T>> {
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc(fn, args);
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: data as T };
}

export async function getProductionItems(propertyId: string): Promise<ProductionResult<ProductionItem[]>> {
  const res = await call<{ items: ProductionItem[] }>("production_items", { p_property: propertyId });
  return res.ok ? { ok: true, data: res.data.items } : res;
}

export const getProductionList = (propertyId: string, from: string, to: string) =>
  call<ProductionList>("production_list", { p_property: propertyId, p_from: from, p_to: to, p_status: null });

export const getProductionDetail = (propertyId: string, id: string) =>
  call<ProductionDetail>("production_get", { p_property: propertyId, p_id: id });

export async function getProductionStandards(
  propertyId: string,
): Promise<ProductionResult<{ editable: boolean; outputs: ProductionStandardOutput[] }>> {
  return call("production_standard_list", { p_property: propertyId });
}

export async function getProductionReport(
  propertyId: string,
  from: string,
  to: string,
): Promise<ProductionResult<ProductionReportRow[]>> {
  const res = await call<{ rows: ProductionReportRow[] }>("production_report", {
    p_property: propertyId,
    p_from: from,
    p_to: to,
  });
  return res.ok ? { ok: true, data: res.data.rows } : res;
}

/** Kho của khách sạn (RLS giới hạn theo quyền) để chọn nơi sản xuất. */
export async function listProductionWarehouses(
  propertyId: string,
): Promise<ProductionResult<{ id: string; name: string }[]>> {
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase
    .from("warehouses")
    .select("id, name")
    .eq("property_id", propertyId)
    .order("name");
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: (data ?? []) as { id: string; name: string }[] };
}
