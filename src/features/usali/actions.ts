"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import type { UsaliResult } from "./types";

/** Ghi quy tắc phân bổ chi phí chung (Q347) qua RPC; kiểm tra tổng % ≤ 100, một cấp, bộ phận hợp lệ nằm trong Postgres. */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z0-9_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

const saveSchema = z.object({
  propertyId: z.string().uuid(),
  source: z.string().trim().min(1).max(100),
  lines: z.array(
    z.object({
      target: z.string().trim().min(1).max(100),
      // Tỷ lệ chuyển nguyên văn cho Postgres (không cộng trừ ở JS).
      pct: z.string().trim().regex(/^\d{1,3}([.,]\d{1,4})?$/),
    }),
  ),
});

export async function saveUsaliAllocationAction(
  input: z.infer<typeof saveSchema>,
): Promise<UsaliResult<{ message: string }>> {
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.usali.allocInvalid };
  const d = parsed.data;
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { error } = await supabase.rpc("usali_allocation_save", {
    p_property: d.propertyId,
    p_source: d.source,
    p_lines: d.lines.map((l) => ({ target_department: l.target, pct: l.pct.replace(",", ".") })),
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  revalidatePath(`/${d.propertyId}/reports/usali`);
  revalidatePath(`/${d.propertyId}/reports/usali/allocation`);
  return { ok: true, data: { message: d.lines.length === 0 ? vi.usali.allocRemoved : vi.usali.allocSaved } };
}
