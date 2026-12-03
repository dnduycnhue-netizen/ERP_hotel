"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import type { BreakdownResult } from "./types";

/** Ghi pha lóc (Q339) qua RPC; bảo toàn khối lượng, SOD_YIELD, ghi sổ kho nằm trong Postgres. */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z0-9_]+(?::[A-Za-z0-9._-]+)?/);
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
  rawItemId: uuid,
  rawQty: qty,
  lines: z.array(z.object({ itemId: uuid, qty })).min(1),
  note: z.string().max(300),
});

export async function createBreakdownAction(
  input: z.infer<typeof createSchema>,
): Promise<BreakdownResult<{ id: string }>> {
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.breakdown.invalidInput };
  const d = parsed.data;
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc("breakdown_create", {
    p_property: d.propertyId,
    p_warehouse: d.warehouseId,
    p_raw_item: d.rawItemId,
    p_raw_qty: num(d.rawQty),
    p_lines: d.lines.map((l) => ({ item_id: l.itemId, qty: num(l.qty) })),
    p_note: d.note,
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  revalidatePath(`/${d.propertyId}/restaurant/breakdown`);
  return { ok: true, data: { id: (data as { id: string }).id } };
}

const decideSchema = z.object({ propertyId: uuid, id: uuid, reason: z.string().trim().max(300) });

async function decide(
  fn: "breakdown_approve" | "breakdown_reject" | "breakdown_reverse",
  input: z.infer<typeof decideSchema>,
): Promise<BreakdownResult<{ alert: boolean }>> {
  const parsed = decideSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.breakdown.invalidInput };
  const d = parsed.data;
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const args =
    fn === "breakdown_approve"
      ? { p_property: d.propertyId, p_id: d.id, p_note: d.reason || null }
      : { p_property: d.propertyId, p_id: d.id, p_reason: d.reason };
  const { data, error } = await supabase.rpc(fn, args);
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  revalidatePath(`/${d.propertyId}/restaurant/breakdown`);
  return { ok: true, data: { alert: (data as { alert?: boolean } | null)?.alert === true } };
}

export async function approveBreakdownAction(
  i: z.infer<typeof decideSchema>,
): Promise<BreakdownResult<{ alert: boolean }>> {
  return decide("breakdown_approve", i);
}
export async function rejectBreakdownAction(
  i: z.infer<typeof decideSchema>,
): Promise<BreakdownResult<{ alert: boolean }>> {
  return decide("breakdown_reject", i);
}
export async function reverseBreakdownAction(
  i: z.infer<typeof decideSchema>,
): Promise<BreakdownResult<{ alert: boolean }>> {
  return decide("breakdown_reverse", i);
}

const standardSchema = z.object({
  propertyId: uuid,
  rawItemId: uuid,
  tolerance: pct,
  lines: z.array(z.object({ outputItemId: uuid, yieldPct: pct })),
});

export async function saveBreakdownStandardAction(
  input: z.infer<typeof standardSchema>,
): Promise<BreakdownResult<{ message: string }>> {
  const parsed = standardSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.breakdown.invalidInput };
  const d = parsed.data;
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { error } = await supabase.rpc("breakdown_standard_save", {
    p_property: d.propertyId,
    p_raw_item: d.rawItemId,
    p_tolerance: num(d.tolerance),
    p_lines: d.lines.map((l) => ({ output_item_id: l.outputItemId, yield_pct: num(l.yieldPct) })),
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  revalidatePath(`/${d.propertyId}/restaurant/breakdown/standards`);
  return { ok: true, data: { message: vi.breakdown.standardSaved } };
}
