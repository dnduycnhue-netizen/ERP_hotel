import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { describeRpcError } from "@/lib/rpc-error";
import { createClient } from "@/lib/supabase/server";
import type { CentralLine, CentralResult } from "./types";

/** Đọc nhu cầu đã duyệt của các khách sạn (Q361) qua RPC; quyền central.purchase + po.create kiểm trong Postgres. */
export async function getCentralPending(propertyId: string): Promise<CentralResult<{ lines: CentralLine[] }>> {
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc("central_pending", { p_property: propertyId });
  if (error) return { ok: false, error: describeRpcError(error) };
  return { ok: true, data: data as { lines: CentralLine[] } };
}
