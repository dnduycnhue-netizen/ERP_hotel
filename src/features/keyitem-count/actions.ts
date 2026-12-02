"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import { KEY_COUNT_REASONS, KEY_COUNT_VOID_REASON_MIN, type KeyCountResult } from "./types";

/** Ghi kiểm kê Key Items (Q324) qua RPC; ngưỡng, đếm lại một lần, lý do bắt buộc nằm trong Postgres. */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

async function rpcClient(): Promise<SupabaseClient> {
  return (await createClient()) as unknown as SupabaseClient;
}

const uuid = z.string().uuid();

export async function openKeyCountAction(input: {
  propertyId: string;
  warehouseId: string;
}): Promise<KeyCountResult<{ id: string }>> {
  if (!uuid.safeParse(input.propertyId).success || !uuid.safeParse(input.warehouseId).success) {
    return { ok: false, error: vi.keyCount.error };
  }
  const supabase = await rpcClient();
  const { data, error } = await supabase.rpc("keyitem_count_open", {
    p_property: input.propertyId,
    p_warehouse: input.warehouseId,
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  const id = (data as { id?: unknown } | null)?.id;
  return typeof id === "string" ? { ok: true, data: { id } } : { ok: false, error: vi.keyCount.error };
}

// Số lượng chuyển nguyên văn cho Postgres (không cộng trừ ở JS); chấp nhận tối đa 4 chữ số thập phân.
const qtyText = z.string().trim().regex(/^\d{1,8}(\.\d{1,4})?$/);

const lineSchema = z.object({ sessionId: uuid, itemId: uuid, qty: qtyText });

export async function saveKeyCountLineAction(
  input: z.infer<typeof lineSchema>,
): Promise<KeyCountResult<{ message: string }>> {
  const parsed = lineSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.keyCount.qtyInvalid };
  const supabase = await rpcClient();
  const { error } = await supabase.rpc("keyitem_count_save_line", {
    p_session: parsed.data.sessionId,
    p_item: parsed.data.itemId,
    p_qty: parsed.data.qty,
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: { message: vi.keyCount.saved } };
}

const reasonSchema = z.object({
  sessionId: uuid,
  itemId: uuid,
  reason: z.enum(KEY_COUNT_REASONS),
  note: z.string().trim().max(300).nullable().optional(),
});

export async function setKeyCountReasonAction(
  input: z.infer<typeof reasonSchema>,
): Promise<KeyCountResult<{ message: string }>> {
  const parsed = reasonSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.keyCount.error };
  const supabase = await rpcClient();
  const { error } = await supabase.rpc("keyitem_count_set_reason", {
    p_session: parsed.data.sessionId,
    p_item: parsed.data.itemId,
    p_reason: parsed.data.reason,
    p_note: parsed.data.note?.length ? parsed.data.note : null,
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: { message: vi.keyCount.saved } };
}

export async function submitKeyCountAction(
  sessionId: string,
): Promise<KeyCountResult<{ status: "recount" | "need_reason" | "submitted"; message: string }>> {
  if (!uuid.safeParse(sessionId).success) return { ok: false, error: vi.keyCount.error };
  const supabase = await rpcClient();
  const { data, error } = await supabase.rpc("keyitem_count_submit", { p_session: sessionId });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  const status = (data as { status?: unknown } | null)?.status;
  if (status === "recount") return { ok: true, data: { status, message: vi.keyCount.recountNeeded } };
  if (status === "need_reason") return { ok: true, data: { status, message: vi.keyCount.reasonNeeded } };
  return { ok: true, data: { status: "submitted", message: vi.keyCount.submitted } };
}

const voidSchema = z.object({
  sessionId: uuid,
  reason: z.string().trim().min(KEY_COUNT_VOID_REASON_MIN, vi.keyCount.review.voidReasonShort).max(300),
});

export async function voidKeyCountAction(
  input: z.infer<typeof voidSchema>,
): Promise<KeyCountResult<{ message: string }>> {
  const parsed = voidSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? vi.keyCount.error };
  const supabase = await rpcClient();
  const { error } = await supabase.rpc("keyitem_count_void", { p_session: parsed.data.sessionId, p_reason: parsed.data.reason });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: { message: vi.keyCount.review.voided } };
}
