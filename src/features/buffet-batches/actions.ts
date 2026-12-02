"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import { BUFFET_VOID_REASON_MIN, type BuffetBatchResult } from "./types";

/** Ghi mẻ buffet (Q325) qua RPC; kiểm tra phiên, món, số phần nằm trong Postgres. */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

async function rpcClient(): Promise<SupabaseClient> {
  return (await createClient()) as unknown as SupabaseClient;
}

const uuid = z.string().uuid();
// Số phần chuyển nguyên văn cho Postgres (không cộng trừ ở JS); tối đa 4 chữ số thập phân.
const qtyText = z.string().trim().regex(/^\d{1,8}([.,]\d{1,4})?$/);
// Số phần của mẻ phải > 0 (báo lỗi cụ thể thay vì lỗi chung từ Postgres); số phần thừa được phép 0.
const positiveQtyText = qtyText.refine((v) => Number(v.replace(",", ".")) > 0);

function refresh(propertyId: string, sessionId: string) {
  revalidatePath(`/${propertyId}/restaurant/buffet/${sessionId}`);
  revalidatePath(`/m/${propertyId}/restaurant/buffet`);
}

const recordSchema = z.object({
  propertyId: uuid,
  sessionId: uuid,
  recipeId: uuid,
  portions: positiveQtyText.nullable(),
  note: z.string().trim().max(300).nullable().optional(),
});

export async function recordBuffetBatchAction(
  input: z.infer<typeof recordSchema>,
): Promise<BuffetBatchResult<{ message: string }>> {
  const parsed = recordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.buffetBatches.portionsInvalid };
  const supabase = await rpcClient();
  const { error } = await supabase.rpc("buffet_batch_record", {
    p_property_id: parsed.data.propertyId,
    p_session_id: parsed.data.sessionId,
    p_recipe_id: parsed.data.recipeId,
    p_portions: parsed.data.portions === null ? null : parsed.data.portions.replace(",", "."),
    p_note: parsed.data.note?.length ? parsed.data.note : null,
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  refresh(parsed.data.propertyId, parsed.data.sessionId);
  return { ok: true, data: { message: vi.buffetBatches.recorded } };
}

const voidSchema = z.object({
  propertyId: uuid,
  sessionId: uuid,
  batchId: uuid,
  reason: z.string().trim().min(BUFFET_VOID_REASON_MIN, vi.buffetBatches.voidReasonShort).max(300),
});

export async function voidBuffetBatchAction(
  input: z.infer<typeof voidSchema>,
): Promise<BuffetBatchResult<{ message: string }>> {
  const parsed = voidSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.buffetBatches.voidReasonShort };
  const supabase = await rpcClient();
  const { error } = await supabase.rpc("buffet_batch_void", {
    p_property_id: parsed.data.propertyId,
    p_batch_id: parsed.data.batchId,
    p_reason: parsed.data.reason,
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  refresh(parsed.data.propertyId, parsed.data.sessionId);
  return { ok: true, data: { message: vi.buffetBatches.voided } };
}

const leftoverSchema = z.object({
  propertyId: uuid,
  sessionId: uuid,
  lines: z
    .array(z.object({ recipeId: uuid, portions: qtyText, note: z.string().trim().max(300).nullable().optional() }))
    .min(1),
});

export async function saveBuffetLeftoverAction(
  input: z.infer<typeof leftoverSchema>,
): Promise<BuffetBatchResult<{ message: string }>> {
  const parsed = leftoverSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.buffetBatches.portionsInvalid };
  const supabase = await rpcClient();
  const { error } = await supabase.rpc("buffet_leftover_save", {
    p_property_id: parsed.data.propertyId,
    p_session_id: parsed.data.sessionId,
    p_lines: parsed.data.lines.map((l) => ({
      recipe_id: l.recipeId,
      leftover_portions: l.portions.replace(",", "."),
      note: l.note?.length ? l.note : null,
    })),
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  refresh(parsed.data.propertyId, parsed.data.sessionId);
  return { ok: true, data: { message: vi.buffetBatches.leftoverSaved } };
}
