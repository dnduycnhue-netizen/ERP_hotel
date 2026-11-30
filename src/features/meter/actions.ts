"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import { METER_REASON_MIN, METER_UTILITIES, type MeterResult } from "./types";

/** Ghi chỉ số / quản lý đồng hồ (Q316) qua RPC; quyền, thứ tự chỉ số, cảnh báo đêm vọt nằm trong Postgres. */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

async function rpcClient(): Promise<SupabaseClient> {
  return (await createClient()) as unknown as SupabaseClient;
}

const recordSchema = z
  .object({
    meterId: z.string().uuid(),
    slot: z.enum(["morning", "evening"]),
    reading: z.number({ message: vi.meters.record.readingRequired }).min(0).max(1_000_000_000_000),
    isReset: z.boolean(),
    reason: z.string().trim().max(300).nullable().optional(),
  })
  .refine((v) => !v.isReset || (v.reason?.trim().length ?? 0) >= METER_REASON_MIN, {
    message: vi.meters.record.resetShort,
    path: ["reason"],
  });

export async function recordMeterAction(
  input: z.infer<typeof recordSchema>,
): Promise<MeterResult<{ message: string }>> {
  const parsed = recordSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? vi.meters.error };
  }
  const supabase = await rpcClient();
  const { data, error } = await supabase.rpc("meter_record", {
    p_meter: parsed.data.meterId,
    p_slot: parsed.data.slot,
    p_reading: parsed.data.reading,
    p_is_reset: parsed.data.isReset,
    p_reason: parsed.data.isReset ? parsed.data.reason : null,
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  const spike = (data as { spike?: unknown } | null)?.spike === true;
  return { ok: true, data: { message: spike ? vi.meters.record.spike : vi.meters.record.done } };
}

const saveSchema = z.object({
  propertyId: z.string().uuid(),
  code: z.string().trim().min(1).max(40),
  name: z.string().trim().min(1).max(120),
  utility: z.enum(METER_UTILITIES as unknown as [string, ...string[]]),
  location: z.string().trim().max(120).nullable().optional(),
  multiplier: z.number().positive().max(100000),
});

export async function saveMeterAction(
  input: z.infer<typeof saveSchema>,
): Promise<MeterResult<{ message: string }>> {
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.meters.error };
  const supabase = await rpcClient();
  const { error } = await supabase.rpc("meter_save", {
    p_property: parsed.data.propertyId,
    p_id: null,
    p_code: parsed.data.code,
    p_name: parsed.data.name,
    p_utility: parsed.data.utility,
    p_location: parsed.data.location?.length ? parsed.data.location : null,
    p_multiplier: parsed.data.multiplier,
    p_active: true,
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: { message: vi.meters.manage.done } };
}

const voidSchema = z.object({
  readingId: z.string().uuid(),
  reason: z.string().trim().min(METER_REASON_MIN, vi.meters.manage.voidShort).max(300),
});

export async function voidMeterReadingAction(
  input: z.infer<typeof voidSchema>,
): Promise<MeterResult<{ message: string }>> {
  const parsed = voidSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? vi.meters.error };
  }
  const supabase = await rpcClient();
  const { error } = await supabase.rpc("meter_void", {
    p_reading: parsed.data.readingId,
    p_reason: parsed.data.reason,
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: { message: vi.meters.manage.voidDone } };
}
