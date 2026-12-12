"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { vi } from "@/i18n/vi";
import { describeRpcError } from "@/lib/rpc-error";
import { createClient } from "@/lib/supabase/server";

/** Bậc giá theo tổng số lượng cả chuỗi của một dòng hợp đồng khung (Q372). Kiểm tra hợp lệ nằm trong Postgres. */

export type PriceTier = { minQty: string; unitPrice: string };
export type PriceTiersResult<T> = { ok: true; data: T } | { ok: false; error: string };

const uuid = z.string().uuid();
const num = z.string().trim().regex(/^\d{1,14}([.,]\d{1,4})?$/);
const setSchema = z.object({
  propertyId: uuid,
  lineId: uuid,
  tiers: z.array(z.object({ minQty: num, unitPrice: num })).max(10),
});

export async function listPriceTiersAction(lineId: string): Promise<PriceTiersResult<PriceTier[]>> {
  if (!uuid.safeParse(lineId).success) return { ok: false, error: vi.priceTiers.invalid };
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase
    .from("price_agreement_tiers")
    .select("min_qty, unit_price")
    .eq("line_id", lineId)
    .order("min_qty", { ascending: true });
  if (error) return { ok: false, error: describeRpcError(error) };
  return {
    ok: true,
    data: (data ?? []).map((r: { min_qty: number | string; unit_price: number | string }) => ({
      minQty: String(r.min_qty),
      unitPrice: String(r.unit_price),
    })),
  };
}

export async function setPriceTiersAction(input: z.infer<typeof setSchema>): Promise<PriceTiersResult<{ tiers: number }>> {
  const p = setSchema.safeParse(input);
  if (!p.success) return { ok: false, error: vi.priceTiers.invalid };
  const d = p.data;
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc("price_tiers_set", {
    p_property: d.propertyId,
    p_line_id: d.lineId,
    p_tiers: d.tiers.map((t) => ({ min_qty: t.minQty.replace(",", "."), unit_price: t.unitPrice.replace(",", ".") })),
  });
  if (error) return { ok: false, error: describeRpcError(error) };
  revalidatePath(`/${d.propertyId}/master/prices`);
  return { ok: true, data: { tiers: Number((data as { tiers?: number } | null)?.tiers ?? 0) } };
}
