"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import type { MrpPlan, MrpResult } from "./types";

/**
 * Tạo ĐỀ NGHỊ MUA NHÁP từ phần thiếu của đề xuất nhu cầu vật tư (Q355).
 * Tính lại `mrp_plan` ở máy chủ (không tin số lượng do trình duyệt gửi), rồi gọi `pr_save_draft`:
 * quyền `mrp.view` (trong mrp_plan) và `pr.create` (trong pr_save_draft) đều kiểm trong Postgres.
 * Chỉ tạo bản nháp; gửi duyệt, duyệt và tạo đơn mua vẫn theo luồng Thu mua thường (SoD, giá trần).
 */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z0-9_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

const schema = z.object({
  propertyId: z.string().uuid(),
  days: z.number().int().min(1).max(30),
  safety: z.string().regex(/^\d{1,3}(\.\d{1,2})?$/),
});

export async function createPrDraftFromMrpAction(
  input: z.infer<typeof schema>,
): Promise<MrpResult<{ id: string; docNo: string; lines: number }>> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.mrp.prInvalid };
  const d = parsed.data;
  const supabase = (await createClient()) as unknown as SupabaseClient;

  const plan = await supabase.rpc("mrp_plan", { p_property: d.propertyId, p_days: d.days, p_safety_pct: d.safety });
  if (plan.error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(plan.error.message)) };
  const data = plan.data as MrpPlan;
  const short = data.items.filter((i) => i.shortfall > 0);
  if (short.length === 0) return { ok: false, error: vi.mrp.prNoShortfall };

  const reason = vi.mrp.prLineReason.replace("{from}", data.from).replace("{to}", data.to);
  const saved = await supabase.rpc("pr_save_draft", {
    p_property_id: d.propertyId,
    p_pr: {
      kind: "stock",
      note: vi.mrp.prNote.replace("{from}", data.from).replace("{to}", data.to).replace("{safety}", String(data.safety_pct)),
      // Số lượng giữ nguyên từ Postgres (làm tròn lên 4 số lẻ đã có sẵn), không cộng trừ ở JS.
      lines: short.map((i) => ({ item_id: i.item_id, qty: i.shortfall, uom: i.uom, reason })),
    },
  });
  if (saved.error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(saved.error.message)) };
  const res = saved.data as { id: string; doc_no: string };
  revalidatePath(`/${d.propertyId}/procurement/pr`);
  return { ok: true, data: { id: res.id, docNo: res.doc_no, lines: short.length } };
}
