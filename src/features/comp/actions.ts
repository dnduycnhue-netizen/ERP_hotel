"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import { COMP_NOTE_MIN_OTHER, COMP_REASONS, COMP_REJECT_NOTE_MIN, type CompResult } from "./types";

/** Ghi/duyệt/hủy tặng món (Q314) qua RPC; quyền, SoD và luật trạng thái nằm trong Postgres. */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

async function rpcClient(): Promise<SupabaseClient> {
  return (await createClient()) as unknown as SupabaseClient;
}

const requestSchema = z
  .object({
    propertyId: z.string().uuid(),
    recipeId: z.string().uuid({ message: vi.comps.form.validationRecipe }),
    qty: z.number().positive({ message: vi.comps.form.validationQty }).max(10000),
    reasonCode: z.enum(COMP_REASONS),
    note: z.string().trim().max(300).nullable().optional(),
  })
  .refine(
    (v) => v.reasonCode !== "other" || (v.note?.trim().length ?? 0) >= COMP_NOTE_MIN_OTHER,
    { message: vi.comps.form.validationNote, path: ["note"] },
  );

export async function requestCompAction(
  input: z.infer<typeof requestSchema>,
): Promise<CompResult<{ message: string }>> {
  const parsed = requestSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? vi.comps.error };
  }
  const supabase = await rpcClient();
  const { error } = await supabase.rpc("comp_request", {
    p_property: parsed.data.propertyId,
    p_recipe: parsed.data.recipeId,
    p_qty: parsed.data.qty,
    p_reason_code: parsed.data.reasonCode,
    p_note: parsed.data.note?.length ? parsed.data.note : null,
    p_date: null,
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: { message: vi.comps.form.done } };
}

const decideSchema = z.object({
  compId: z.string().uuid(),
  approve: z.boolean(),
  note: z.string().trim().max(300).nullable().optional(),
});

export async function decideCompAction(
  input: z.infer<typeof decideSchema>,
): Promise<CompResult<{ message: string }>> {
  const parsed = decideSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.comps.error };
  if (!parsed.data.approve && (parsed.data.note?.trim().length ?? 0) < COMP_REJECT_NOTE_MIN) {
    return { ok: false, error: vi.comps.rejectShort };
  }
  const supabase = await rpcClient();
  const { error } = await supabase.rpc("comp_decide", {
    p_comp: parsed.data.compId,
    p_approve: parsed.data.approve,
    p_note: parsed.data.note?.length ? parsed.data.note : null,
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return {
    ok: true,
    data: { message: parsed.data.approve ? vi.comps.approvedMsg : vi.comps.rejectedMsg },
  };
}

export async function cancelCompAction(compId: string): Promise<CompResult<{ message: string }>> {
  if (!z.string().uuid().safeParse(compId).success) return { ok: false, error: vi.comps.error };
  const supabase = await rpcClient();
  const { error } = await supabase.rpc("comp_cancel", { p_comp: compId });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: { message: vi.comps.cancelledMsg } };
}
