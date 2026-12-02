import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { createClient } from "@/lib/supabase/server";
import type { BuffetBatchResult, BuffetBatchesSummary } from "./types";

/** Đọc tổng hợp mẻ + giá vốn của một phiên buffet qua RPC `buffet_session_batches_get`. */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

export async function getBuffetBatches(
  propertyId: string,
  sessionId: string,
): Promise<BuffetBatchResult<BuffetBatchesSummary>> {
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc("buffet_session_batches_get", {
    p_property_id: propertyId,
    p_session_id: sessionId,
  });
  if (error) {
    return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  }
  return { ok: true, data: data as BuffetBatchesSummary };
}
