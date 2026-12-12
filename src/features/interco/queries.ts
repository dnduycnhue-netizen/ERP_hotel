import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { describeRpcError } from "@/lib/rpc-error";
import { createClient } from "@/lib/supabase/server";
import type {
  IntercoDestination,
  IntercoDetail,
  IntercoList,
  IntercoLedgerReport,
  IntercoMarginReport,
  IntercoResult,
  IntercoSettleList,
  IntercoStockItem,
} from "./types";

/** Đọc điều chuyển liên khách sạn (Q359) qua RPC; quyền và chế độ nhận mù do Postgres quyết định. */

async function call<T>(fn: string, args: Record<string, unknown>): Promise<IntercoResult<T>> {
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc(fn, args);
  if (error) return { ok: false, error: describeRpcError(error) };
  return { ok: true, data: data as T };
}

export const getIntercoList = (propertyId: string, direction: "out" | "in") =>
  call<IntercoList>("interco_list", { p_property: propertyId, p_direction: direction });

export const getIntercoDetail = (id: string) => call<IntercoDetail>("interco_get", { p_id: id });

export const getIntercoDestinations = (propertyId: string) =>
  call<{ properties: IntercoDestination[] }>("interco_destinations", { p_property: propertyId });

export const getIntercoStock = (warehouseId: string) =>
  call<{ items: IntercoStockItem[] }>("interco_stock", { p_warehouse: warehouseId });

export const getIntercoSettleList = (propertyId: string) =>
  call<IntercoSettleList>("interco_settle_list", { p_property: propertyId });

export const getIntercoLedger = (propertyId: string, from: string, to: string) =>
  call<IntercoLedgerReport>("interco_ledger_report", { p_property: propertyId, p_from: from, p_to: to });

export const getIntercoMargin = (propertyId: string, from: string, to: string) =>
  call<IntercoMarginReport>("interco_margin_report", { p_property: propertyId, p_from: from, p_to: to });
