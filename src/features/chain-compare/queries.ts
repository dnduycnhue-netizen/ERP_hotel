import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { describeRpcError } from "@/lib/rpc-error";
import { createClient } from "@/lib/supabase/server";
import type { ChainCompareReport, ChainCompareResult } from "./types";

/** Đọc bảng so sánh chéo (Q342) qua RPC `chain_compare`; quyền `chain.compare.view` kiểm từng khách sạn trong Postgres. */


export async function getChainCompare(from: string, to: string): Promise<ChainCompareResult<ChainCompareReport>> {
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc("chain_compare", { p_from: from, p_to: to });
  if (error) return { ok: false, error: describeRpcError(error) };
  return { ok: true, data: data as ChainCompareReport };
}
