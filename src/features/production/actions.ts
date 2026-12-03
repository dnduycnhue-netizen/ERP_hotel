"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import type { ProductionResult } from "./types";

/** Ghi sản xuất lô (Q341) qua RPC; SOD_PRODUCTION, ghi sổ kho, giá vốn nằm trong Postgres. */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

const uuid = z.string().uuid();
// Số lượng chuyển nguyên văn cho Postgres (không cộng trừ ở JS).
const qty = z.string().trim().regex(/^\d{1,10}([.,]\d{1,4})?$/);
const pct = z.string().trim().regex(/^\d{1,3}([.,]\d{1,4})?$/);
const num = (s: string) => s.replace(",", ".");

const createSchema = z.object({
  propertyId: uuid,
  warehouseId: uuid,
  outputItemId: uuid,
  outputQty: qty,
  lines: z.array(z.object({ itemId: uuid, qty })).min(1),
  note: z.string().max(300),
});

export async function createProductionAction(
  input: z.infer<typeof createSchema>,
): Promise<ProductionResult<{ id: string }>> {
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.production.invalidInput };
  const d = parsed.data;
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc("production_create", {
    p_property: d.propertyId,
    p_warehouse: d.warehouseId,
    p_output_item: d.outputItemId,
    p_output_qty: num(d.outputQty),
    p_lines: d.lines.map((l) => ({ item_id: l.itemId, qty: num(l.qty) })),
    p_note: d.note,
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  revalidatePath(`/${d.propertyId}/restaurant/production`);
  return { ok: true, data: { id: (data as { id: string }).id } };
}

const decideSchema = z.object({ propertyId: uuid, id: uuid, reason: z.string().trim().max(300) });

async function decide(
  fn: "production_approve" | "production_reject" | "production_reverse",
  input: z.infer<typeof decideSchema>,
): Promise<ProductionResult<{ alert: boolean }>> {
  const parsed = decideSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.production.invalidInput };
  const d = parsed.data;
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const args =
    fn === "production_approve"
      ? { p_property: d.propertyId, p_id: d.id, p_note: d.reason || null }
      : { p_property: d.propertyId, p_id: d.id, p_reason: d.reason };
  const { data, error } = await supabase.rpc(fn, args);
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  revalidatePath(`/${d.propertyId}/restaurant/production`);
  return { ok: true, data: { alert: (data as { alert?: boolean } | null)?.alert === true } };
}

export async function approveProductionAction(
  i: z.infer<typeof decideSchema>,
): Promise<ProductionResult<{ alert: boolean }>> {
  return decide("production_approve", i);
}
export async function rejectProductionAction(
  i: z.infer<typeof decideSchema>,
): Promise<ProductionResult<{ alert: boolean }>> {
  return decide("production_reject", i);
}
export async function reverseProductionAction(
  i: z.infer<typeof decideSchema>,
): Promise<ProductionResult<{ alert: boolean }>> {
  return decide("production_reverse", i);
}

const standardSchema = z.object({
  propertyId: uuid,
  outputItemId: uuid,
  tolerance: pct,
  lines: z.array(z.object({ inputItemId: uuid, qtyPerUnit: qty })),
});

export async function saveProductionStandardAction(
  input: z.infer<typeof standardSchema>,
): Promise<ProductionResult<{ message: string }>> {
  const parsed = standardSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.production.invalidInput };
  const d = parsed.data;
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { error } = await supabase.rpc("production_standard_save", {
    p_property: d.propertyId,
    p_output_item: d.outputItemId,
    p_tolerance: num(d.tolerance),
    p_lines: d.lines.map((l) => ({ input_item_id: l.inputItemId, qty_per_unit: num(l.qtyPerUnit) })),
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  revalidatePath(`/${d.propertyId}/restaurant/production/standards`);
  return { ok: true, data: { message: vi.production.standardSaved } };
}
