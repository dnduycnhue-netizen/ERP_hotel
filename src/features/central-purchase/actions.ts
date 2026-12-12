"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { vi } from "@/i18n/vi";
import { describeRpcError } from "@/lib/rpc-error";
import { createClient } from "@/lib/supabase/server";
import type { CentralOrder, CentralResult } from "./types";

const schema = z.object({
  propertyId: z.string().uuid(),
  supplierId: z.string().uuid(),
  channel: z.enum(["contract", "quote", "market"]),
  lineIds: z.array(z.string().uuid()).min(1).max(200),
});

/**
 * Tạo đơn mua NHÁP cho từng khách sạn từ các dòng đề nghị đã chọn (Q361). Mọi kiểm tra (quyền ở từng khách sạn, đề nghị đã
 * duyệt, còn số lượng, nhà cung cấp cùng tổ chức, giá/giá trần) nằm trong Postgres; tất cả hoặc không gì.
 */
export async function createCentralOrdersAction(
  input: z.infer<typeof schema>,
): Promise<CentralResult<{ orders: CentralOrder[]; tierLines: number }>> {
  const p = schema.safeParse(input);
  if (!p.success) return { ok: false, error: vi.central.invalidInput };
  const d = p.data;
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc("central_po_create", {
    p_anchor: d.propertyId,
    p_pr_line_ids: d.lineIds,
    p_supplier: d.supplierId,
    p_channel: d.channel,
  });
  if (error) return { ok: false, error: describeRpcError(error) };
  revalidatePath(`/${d.propertyId}/central-purchase`);
  revalidatePath(`/${d.propertyId}/procurement`);
  const r = data as { orders: CentralOrder[]; tier_lines?: number };
  return { ok: true, data: { orders: r.orders, tierLines: Number(r.tier_lines ?? 0) } };
}
