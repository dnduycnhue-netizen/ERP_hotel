import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { createClient } from "@/lib/supabase/server";
import type { UniformList, UniformReport, UniformResult } from "./types";

/** Đọc sổ đồng phục (Q350) qua RPC; quyền kiểm trong Postgres (uniform.view / uniform.issue). */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z0-9_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

export async function getUniformList(
  propertyId: string,
  status: string | null,
  search: string | null,
): Promise<UniformResult<UniformList>> {
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc("uniform_list", { p_property: propertyId, p_status: status, p_search: search });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: data as UniformList };
}

export async function getUniformReport(propertyId: string, from: string, to: string): Promise<UniformResult<UniformReport>> {
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc("uniform_report", { p_property: propertyId, p_from: from, p_to: to });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: data as UniformReport };
}
