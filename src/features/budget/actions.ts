"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import type { BudgetResult } from "./types";

/** Lập / sao chép ngân sách (Q330) qua RPC; khóa tháng đã qua, quyền, khoản mục hợp lệ nằm trong Postgres. */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

const uuid = z.string().uuid();
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
// Số tiền chuyển nguyên văn cho Postgres (không cộng trừ tiền ở JS); null = xóa dòng ngân sách.
const amount = z.string().trim().regex(/^\d{1,11}([.,]\d{1,2})?$/).nullable();

const saveSchema = z.object({
  propertyId: uuid,
  month,
  lines: z.array(z.object({ categoryId: uuid, amount })).min(1),
});

export async function saveBudgetAction(
  input: z.infer<typeof saveSchema>,
): Promise<BudgetResult<{ message: string }>> {
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.budget.amountInvalid };
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { error } = await supabase.rpc("budget_save", {
    p_property: parsed.data.propertyId,
    p_month: parsed.data.month,
    p_lines: parsed.data.lines.map((l) => ({
      expense_category_id: l.categoryId,
      amount: l.amount === null ? null : l.amount.replace(",", "."),
    })),
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  revalidatePath(`/${parsed.data.propertyId}/finance/budget`);
  return { ok: true, data: { message: vi.budget.saved } };
}

const copySchema = z.object({ propertyId: uuid, from: month, to: month });

export async function copyBudgetAction(
  input: z.infer<typeof copySchema>,
): Promise<BudgetResult<{ message: string }>> {
  const parsed = copySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.budget.error };
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc("budget_copy", {
    p_property: parsed.data.propertyId,
    p_from: parsed.data.from,
    p_to: parsed.data.to,
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  revalidatePath(`/${parsed.data.propertyId}/finance/budget`);
  const copied = (data as { copied?: number } | null)?.copied ?? 0;
  return { ok: true, data: { message: vi.budget.copied.replace("{n}", String(copied)) } };
}
