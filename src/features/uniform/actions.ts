"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import type { UniformResult } from "./types";

/** Cấp / trả / mất / hủy đồng phục (Q350) qua RPC; quyền, ngày hợp lệ, khoản trừ tối đa kiểm trong Postgres. */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z0-9_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

const uuid = z.string().uuid();
const money = z.union([z.string().trim().regex(/^\d{1,16}([.,]\d{1,2})?$/), z.literal("")]);
const num = (s: string) => s.replace(",", ".");

const issueSchema = z.object({
  propertyId: uuid,
  employeeCode: z.string().trim().min(1).max(30),
  employeeName: z.string().trim().min(1).max(120),
  department: z.string().trim().max(80),
  itemName: z.string().trim().min(1).max(80),
  size: z.string().trim().max(20),
  qty: z.string().trim().regex(/^\d{1,2}$/),
  unitValue: money,
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  note: z.string().trim().max(300),
});

export async function issueUniformAction(input: z.infer<typeof issueSchema>): Promise<UniformResult<{ id: string }>> {
  const parsed = issueSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.uniform.invalidInput };
  const d = parsed.data;
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc("uniform_issue", {
    p_property: d.propertyId,
    p_employee_code: d.employeeCode,
    p_employee_name: d.employeeName,
    p_department: d.department || null,
    p_item_name: d.itemName,
    p_size: d.size || null,
    p_qty: Number(d.qty),
    p_unit_value: d.unitValue === "" ? 0 : num(d.unitValue),
    p_date: d.date,
    p_note: d.note || null,
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  revalidatePath(`/${d.propertyId}/uniform`);
  return { ok: true, data: { id: (data as { id: string }).id } };
}

const idSchema = z.object({ propertyId: uuid, id: uuid });

export async function returnUniformAction(input: z.infer<typeof idSchema>): Promise<UniformResult<{ id: string }>> {
  const parsed = idSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.uniform.invalidInput };
  const d = parsed.data;
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { error } = await supabase.rpc("uniform_return", { p_property: d.propertyId, p_id: d.id, p_note: null });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  revalidatePath(`/${d.propertyId}/uniform`);
  return { ok: true, data: { id: d.id } };
}

const lostSchema = idSchema.extend({
  deduction: z.string().trim().regex(/^\d{1,16}([.,]\d{1,2})?$/),
  reason: z.string().trim().max(300),
});

export async function markUniformLostAction(input: z.infer<typeof lostSchema>): Promise<UniformResult<{ id: string }>> {
  const parsed = lostSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.uniform.invalidInput };
  const d = parsed.data;
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { error } = await supabase.rpc("uniform_mark_lost", {
    p_property: d.propertyId,
    p_id: d.id,
    p_deduction: num(d.deduction),
    p_reason: d.reason,
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  revalidatePath(`/${d.propertyId}/uniform`);
  return { ok: true, data: { id: d.id } };
}

const voidSchema = idSchema.extend({ reason: z.string().trim().max(300) });

export async function voidUniformAction(input: z.infer<typeof voidSchema>): Promise<UniformResult<{ id: string }>> {
  const parsed = voidSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.uniform.invalidInput };
  const d = parsed.data;
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { error } = await supabase.rpc("uniform_void", { p_property: d.propertyId, p_id: d.id, p_reason: d.reason });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  revalidatePath(`/${d.propertyId}/uniform`);
  return { ok: true, data: { id: d.id } };
}
