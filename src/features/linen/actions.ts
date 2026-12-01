"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import { LINEN_REASON_MIN, type LinenResult } from "./types";

/** Gửi giặt / nhận lại (đếm mù) / hủy phiếu (Q322) qua RPC; quyền, SoD và so sánh thiếu–hỏng nằm trong Postgres. */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

async function rpcClient(): Promise<SupabaseClient> {
  return (await createClient()) as unknown as SupabaseClient;
}

const uuid = z.string().uuid();
// Số lượng chỉ chuyển nguyên văn cho Postgres (không cộng trừ ở JS).
const qty = z.string().trim().regex(/^\d{1,9}(\.\d{1,4})?$/);

const sendSchema = z.object({
  propertyId: uuid,
  laundry: z.string().trim().min(2).max(80),
  note: z.string().trim().max(300).nullable().optional(),
  lines: z.array(z.object({ itemId: uuid, qty })).min(1).max(50),
});

export async function sendLinenAction(
  input: z.infer<typeof sendSchema>,
): Promise<LinenResult<{ message: string }>> {
  const parsed = sendSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.linen.error };
  const v = parsed.data;
  const supabase = await rpcClient();
  const { error } = await supabase.rpc("linen_send", {
    p_property: v.propertyId,
    p_laundry: v.laundry,
    p_note: v.note?.length ? v.note : null,
    p_lines: v.lines.map((l) => ({ item_id: l.itemId, qty: l.qty })),
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: { message: vi.linen.form.done } };
}

const receiveSchema = z.object({
  batchId: uuid,
  lines: z.array(z.object({ itemId: uuid, good: qty, damaged: qty })).min(1).max(50),
});

export async function receiveLinenAction(
  input: z.infer<typeof receiveSchema>,
): Promise<LinenResult<{ message: string }>> {
  const parsed = receiveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.linen.receive.invalid };
  const v = parsed.data;
  const supabase = await rpcClient();
  const { error } = await supabase.rpc("linen_receive", {
    p_batch: v.batchId,
    p_lines: v.lines.map((l) => ({ item_id: l.itemId, good: l.good, damaged: l.damaged })),
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: { message: vi.linen.receive.done } };
}

const cancelSchema = z.object({
  batchId: uuid,
  reason: z.string().trim().min(LINEN_REASON_MIN, vi.linen.cancel.short).max(300),
});

export async function cancelLinenAction(
  input: z.infer<typeof cancelSchema>,
): Promise<LinenResult<{ message: string }>> {
  const parsed = cancelSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? vi.linen.error };
  const supabase = await rpcClient();
  const { error } = await supabase.rpc("linen_cancel", { p_batch: parsed.data.batchId, p_reason: parsed.data.reason });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: { message: vi.linen.cancel.done } };
}
