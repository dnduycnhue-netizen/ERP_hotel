import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import {
  COMP_REASONS,
  type CompList,
  type CompRecipeOption,
  type CompResult,
} from "./types";

/** Đọc danh sách tặng món (Q314) qua RPC `comp_list`; quyền và tổng đã tính trong Postgres. */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

async function rpcClient(): Promise<SupabaseClient> {
  return (await createClient()) as unknown as SupabaseClient;
}

const num = z.coerce.number();
const listSchema = z.object({
  ok: z.literal(true),
  totals: z.object({
    pending: num,
    approved: num,
    rejected: num,
    cancelled: num,
    approved_value: num,
  }),
  comps: z.array(
    z.object({
      id: z.string(),
      business_date: z.string(),
      recipe_name: z.string(),
      qty: num,
      reason_code: z.enum(COMP_REASONS),
      note: z.string().nullable(),
      status: z.enum(["pending", "approved", "rejected", "cancelled"]),
      value_amount: num,
      requested_by_name: z.string().nullable(),
      decided_by_name: z.string().nullable(),
      decision_note: z.string().nullable(),
      mine: z.boolean(),
    }),
  ),
});

export async function listComps(
  propertyId: string,
  from: string | null,
  to: string | null,
): Promise<CompResult<CompList>> {
  const supabase = await rpcClient();
  const { data, error } = await supabase.rpc("comp_list", {
    p_property: propertyId,
    p_from: from,
    p_to: to,
    p_status: null,
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  const parsed = listSchema.safeParse(data);
  if (!parsed.success) return { ok: false, error: vi.comps.error };
  const d = parsed.data;
  return {
    ok: true,
    data: {
      totals: {
        pending: d.totals.pending,
        approved: d.totals.approved,
        rejected: d.totals.rejected,
        cancelled: d.totals.cancelled,
        approvedValue: d.totals.approved_value,
      },
      comps: d.comps.map((c) => ({
        id: c.id,
        businessDate: c.business_date,
        recipeName: c.recipe_name,
        qty: c.qty,
        reasonCode: c.reason_code,
        note: c.note,
        status: c.status,
        valueAmount: c.value_amount,
        requestedByName: c.requested_by_name,
        decidedByName: c.decided_by_name,
        decisionNote: c.decision_note,
        mine: c.mine,
      })),
    },
  };
}

/** Món đang bán cho ô chọn của form ghi comp (đọc qua RLS của `recipes`). */
export async function listCompRecipes(
  propertyId: string,
): Promise<CompResult<CompRecipeOption[]>> {
  const supabase = await rpcClient();
  const { data: prop } = await supabase
    .from("properties")
    .select("org_id")
    .eq("id", propertyId)
    .maybeSingle();
  const orgId = (prop as { org_id?: string } | null)?.org_id;
  if (!orgId) return { ok: true, data: [] };
  const { data, error } = await supabase
    .from("recipes")
    .select("id, name")
    .eq("org_id", orgId)
    .eq("is_active", true)
    .order("name");
  if (error) return { ok: false, error: vi.comps.error };
  return {
    ok: true,
    data: ((data ?? []) as { id: string; name: string }[]).map((r) => ({ id: r.id, name: r.name })),
  };
}
