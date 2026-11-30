import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import type { MeterResult, MeterRow, MeterUsage } from "./types";

/** Đọc đồng hồ và tiêu thụ (Q316) qua RPC `meter_list` / `meter_usage`; quyền và phép tính nằm trong Postgres. */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

async function rpcClient(): Promise<SupabaseClient> {
  return (await createClient()) as unknown as SupabaseClient;
}

const utility = z.enum(["electric", "water", "gas"]);
const num = z.coerce.number();
const numNull = z.coerce.number().nullable();

const listSchema = z.object({
  ok: z.literal(true),
  meters: z.array(
    z.object({
      id: z.string(),
      code: z.string(),
      name: z.string(),
      utility,
      unit: z.string(),
      location: z.string().nullable(),
      multiplier: num,
      active: z.boolean(),
      last: z
        .object({
          id: z.string(),
          value: num,
          date: z.string(),
          slot: z.enum(["morning", "evening"]),
          by_name: z.string().nullable(),
        })
        .nullable(),
    }),
  ),
});

const usageSchema = z.object({
  ok: z.literal(true),
  meters: z.array(
    z.object({
      id: z.string(),
      code: z.string(),
      name: z.string(),
      utility,
      unit: z.string(),
      days: z.array(
        z.object({
          date: z.string(),
          day_usage: numNull,
          night_usage: numNull,
          total: numNull,
          rooms_sold: numNull,
          per_room: numNull,
          night_avg7: numNull,
          spike: z.boolean(),
        }),
      ),
    }),
  ),
});

export async function listMeters(propertyId: string): Promise<MeterResult<MeterRow[]>> {
  const supabase = await rpcClient();
  const { data, error } = await supabase.rpc("meter_list", { p_property: propertyId });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  const parsed = listSchema.safeParse(data);
  if (!parsed.success) return { ok: false, error: vi.meters.error };
  return {
    ok: true,
    data: parsed.data.meters.map((m) => ({
      id: m.id,
      code: m.code,
      name: m.name,
      utility: m.utility,
      unit: m.unit,
      location: m.location,
      multiplier: m.multiplier,
      active: m.active,
      last: m.last
        ? { id: m.last.id, value: m.last.value, date: m.last.date, slot: m.last.slot, byName: m.last.by_name }
        : null,
    })),
  };
}

/** Tiêu thụ 14 ngày gần nhất; người chỉ có `meter.read` (không `meter.view`) nhận lỗi quyền → trả rỗng. */
export async function getMeterUsage(propertyId: string): Promise<MeterResult<MeterUsage[]>> {
  const supabase = await rpcClient();
  const { data, error } = await supabase.rpc("meter_usage", {
    p_property: propertyId,
    p_from: null,
    p_to: null,
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  const parsed = usageSchema.safeParse(data);
  if (!parsed.success) return { ok: false, error: vi.meters.error };
  return {
    ok: true,
    data: parsed.data.meters.map((m) => ({
      id: m.id,
      code: m.code,
      name: m.name,
      utility: m.utility,
      unit: m.unit,
      days: m.days.map((d) => ({
        date: d.date,
        dayUsage: d.day_usage,
        nightUsage: d.night_usage,
        total: d.total,
        roomsSold: d.rooms_sold,
        perRoom: d.per_room,
        nightAvg7: d.night_avg7,
        spike: d.spike,
      })),
    })),
  };
}
