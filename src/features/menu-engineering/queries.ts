import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { createClient } from "@/lib/supabase/server";
import type { MenuEngReport, MenuEngResult } from "./types";

/** Đọc Menu Engineering (Q336) qua RPC `menu_engineering`; quyền `report.view.rpt_fnb_revenue` kiểm trong Postgres. */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

export async function getMenuEngineering(
  propertyId: string,
  from: string,
  to: string,
): Promise<MenuEngResult<MenuEngReport>> {
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc("menu_engineering", {
    p_property: propertyId,
    p_from: from,
    p_to: to,
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: data as MenuEngReport };
}
