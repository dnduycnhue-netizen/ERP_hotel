"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import type { LinenStockResult } from "./types";

/** Đặt par / nộp kết quả đếm / hủy lần đếm (Q331) qua RPC; luật và quyền nằm trong Postgres. */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

const uuid = z.string().uuid();
// Đồ vải đếm theo cái: chỉ nhận số nguyên không dấu chấm/phẩy ("1.000" từng bị đọc thành 1 — Muse PAR-02).
const qty = z.string().trim().regex(/^\d{1,7}$/);

async function rpc(fn: string, args: Record<string, unknown>) {
  const supabase = (await createClient()) as unknown as SupabaseClient;
  return supabase.rpc(fn, args);
}

function refresh(propertyId: string) {
  revalidatePath(`/${propertyId}/housekeeping/linen/stock`);
  revalidatePath(`/${propertyId}/housekeeping/linen/count`);
}

const parSchema = z.object({
  propertyId: uuid,
  lines: z.array(z.object({ itemId: uuid, par: qty.nullable() })).min(1),
});

export async function saveLinenParAction(
  input: z.infer<typeof parSchema>,
): Promise<LinenStockResult<{ message: string }>> {
  const parsed = parSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.linenStock.qtyInvalid };
  const { error } = await rpc("linen_par_save", {
    p_property: parsed.data.propertyId,
    p_lines: parsed.data.lines.map((l) => ({
      item_id: l.itemId,
      par_qty: l.par === null ? null : l.par.replace(",", "."),
    })),
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  refresh(parsed.data.propertyId);
  return { ok: true, data: { message: vi.linenStock.parSaved } };
}

const countSchema = z.object({
  propertyId: uuid,
  note: z.string().trim().max(300).nullable().optional(),
  lines: z.array(z.object({ itemId: uuid, qty })).min(1),
});

export async function submitLinenCountAction(
  input: z.infer<typeof countSchema>,
): Promise<LinenStockResult<{ message: string }>> {
  const parsed = countSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.linenStock.qtyInvalid };
  const { error } = await rpc("linen_count_submit", {
    p_property: parsed.data.propertyId,
    p_lines: parsed.data.lines.map((l) => ({ item_id: l.itemId, qty: l.qty.replace(",", ".") })),
    p_note: parsed.data.note?.length ? parsed.data.note : null,
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  refresh(parsed.data.propertyId);
  return { ok: true, data: { message: vi.linenStock.countSubmitted } };
}

const voidSchema = z.object({
  propertyId: uuid,
  countId: uuid,
  reason: z.string().trim().min(5, vi.linenStock.voidReasonShort).max(300),
});

export async function voidLinenCountAction(
  input: z.infer<typeof voidSchema>,
): Promise<LinenStockResult<{ message: string }>> {
  const parsed = voidSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.linenStock.voidReasonShort };
  const { error } = await rpc("linen_count_void", {
    p_count: parsed.data.countId,
    p_reason: parsed.data.reason,
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  refresh(parsed.data.propertyId);
  return { ok: true, data: { message: vi.linenStock.voided } };
}
