"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import type { LaundryResult } from "./types";

/** Ghi / hủy mẻ giặt nội bộ (Q349) qua RPC; ngày hợp lệ, quyền, lý do hủy kiểm trong Postgres. */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z0-9_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

const uuid = z.string().uuid();
// Số chuyển nguyên văn cho Postgres (không cộng trừ ở JS).
const weight = z.string().trim().regex(/^\d{1,10}([.,]\d{1,4})?$/);
const money = z.union([z.string().trim().regex(/^\d{1,16}([.,]\d{1,2})?$/), z.literal("")]);
const cycles = z.string().trim().regex(/^\d{1,2}$/);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const num = (s: string) => s.replace(",", ".");

const recordSchema = z.object({
  propertyId: uuid,
  date,
  loadType: z.enum(["room_linen", "fnb_linen", "spa_pool", "uniform", "other"]),
  weightKg: weight,
  cycles,
  chemicalCost: money,
  energyCost: money,
  note: z.string().trim().max(300),
});

export async function recordLaundryAction(
  input: z.infer<typeof recordSchema>,
): Promise<LaundryResult<{ id: string }>> {
  const parsed = recordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.laundry.invalidInput };
  const d = parsed.data;
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc("laundry_record", {
    p_property: d.propertyId,
    p_date: d.date,
    p_load_type: d.loadType,
    p_weight_kg: num(d.weightKg),
    p_cycles: Number(d.cycles),
    p_chemical_cost: d.chemicalCost === "" ? 0 : num(d.chemicalCost),
    p_energy_cost: d.energyCost === "" ? 0 : num(d.energyCost),
    p_note: d.note || null,
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  revalidatePath(`/${d.propertyId}/laundry`);
  return { ok: true, data: { id: (data as { id: string }).id } };
}

const voidSchema = z.object({ propertyId: uuid, id: uuid, reason: z.string().trim().max(300) });

export async function voidLaundryAction(
  input: z.infer<typeof voidSchema>,
): Promise<LaundryResult<{ id: string }>> {
  const parsed = voidSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.laundry.invalidInput };
  const d = parsed.data;
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { error } = await supabase.rpc("laundry_void", { p_property: d.propertyId, p_id: d.id, p_reason: d.reason });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  revalidatePath(`/${d.propertyId}/laundry`);
  return { ok: true, data: { id: d.id } };
}
