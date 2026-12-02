"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import type { ExpiryResult, FefoSuggestion } from "./types";

/** Gợi ý xuất FEFO (Q326) qua RPC `stock_fefo_suggest`; chỉ đọc, không đổi tồn kho. */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

const schema = z.object({
  propertyId: z.string().uuid(),
  warehouseId: z.string().uuid(),
  itemId: z.string().uuid(),
  // Số lượng chuyển nguyên văn cho Postgres (không cộng trừ ở JS).
  qty: z
    .string()
    .trim()
    .regex(/^\d{1,8}([.,]\d{1,4})?$/)
    // Chỉ để báo lỗi sớm bằng câu cụ thể ("0" qua được regex); Postgres vẫn kiểm lại.
    .refine((v) => Number(v.replace(",", ".")) > 0),
});

export async function suggestFefoAction(
  input: z.infer<typeof schema>,
): Promise<ExpiryResult<FefoSuggestion>> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.expiry.qtyInvalid };
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc("stock_fefo_suggest", {
    p_property_id: parsed.data.propertyId,
    p_warehouse_id: parsed.data.warehouseId,
    p_item_id: parsed.data.itemId,
    p_qty: parsed.data.qty.replace(",", "."),
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: data as FefoSuggestion };
}
