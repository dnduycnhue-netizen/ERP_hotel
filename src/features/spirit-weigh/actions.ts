"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import { SPIRIT_VOID_REASON_MIN, type SpiritResult } from "./types";

/**
 * Ghi cân rượu (Q310) qua RPC; mọi quy tắc (quyền, khoảng gram hợp lệ, đủ mặt hàng, ngưỡng lệch,
 * cân lại một lần) nằm trong Postgres. Giao diện tự `router.refresh()` khi thành công.
 */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

async function rpcClient(): Promise<SupabaseClient> {
  return (await createClient()) as unknown as SupabaseClient;
}

const uuid = z.string().uuid();

export async function openSpiritSessionAction(input: {
  propertyId: string;
  warehouseId: string;
}): Promise<SpiritResult<{ id: string }>> {
  if (!uuid.safeParse(input.propertyId).success || !uuid.safeParse(input.warehouseId).success) {
    return { ok: false, error: vi.spiritWeigh.error };
  }
  const supabase = await rpcClient();
  const { data, error } = await supabase.rpc("spirit_weigh_open", {
    p_property: input.propertyId,
    p_warehouse: input.warehouseId,
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  const id = (data as { id?: unknown } | null)?.id;
  return typeof id === "string" ? { ok: true, data: { id } } : { ok: false, error: vi.spiritWeigh.error };
}

const lineSchema = z.object({
  sessionId: uuid,
  itemId: uuid,
  sealed: z.number().int().min(0).max(500),
  openWeights: z.array(z.number().positive().max(10000)).max(100),
});

export async function saveSpiritLineAction(
  input: z.infer<typeof lineSchema>,
): Promise<SpiritResult<{ message: string }>> {
  const parsed = lineSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.spiritWeigh.error };
  const supabase = await rpcClient();
  const { error } = await supabase.rpc("spirit_weigh_save_line", {
    p_session: parsed.data.sessionId,
    p_item: parsed.data.itemId,
    p_sealed: parsed.data.sealed,
    p_open_weights: parsed.data.openWeights,
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: { message: vi.spiritWeigh.saved } };
}

export async function submitSpiritSessionAction(
  sessionId: string,
): Promise<SpiritResult<{ status: "recount" | "submitted"; message: string }>> {
  if (!uuid.safeParse(sessionId).success) return { ok: false, error: vi.spiritWeigh.error };
  const supabase = await rpcClient();
  const { data, error } = await supabase.rpc("spirit_weigh_submit", { p_session: sessionId });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  const status = (data as { status?: unknown } | null)?.status;
  if (status === "recount") {
    return { ok: true, data: { status: "recount", message: vi.spiritWeigh.recountNeeded } };
  }
  return { ok: true, data: { status: "submitted", message: vi.spiritWeigh.submitted } };
}

const voidSchema = z.object({
  sessionId: uuid,
  reason: z.string().trim().min(SPIRIT_VOID_REASON_MIN, vi.spiritWeigh.review.voidReasonShort).max(300),
});

export async function voidSpiritSessionAction(
  input: z.infer<typeof voidSchema>,
): Promise<SpiritResult<{ message: string }>> {
  const parsed = voidSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? vi.spiritWeigh.error };
  }
  const supabase = await rpcClient();
  const { error } = await supabase.rpc("spirit_weigh_void", {
    p_session: parsed.data.sessionId,
    p_reason: parsed.data.reason,
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: { message: vi.spiritWeigh.review.voided } };
}
