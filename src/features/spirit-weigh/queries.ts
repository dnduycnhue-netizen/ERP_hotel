import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import type {
  SpiritResult,
  SpiritReviewDetail,
  SpiritReviewSession,
  SpiritToday,
  SpiritWarehouse,
} from "./types";

/**
 * Đọc dữ liệu cân rượu (Q310) qua RPC `spirit_weigh_*`; quyền và mọi phép tính nằm trong Postgres.
 * Người cân chỉ nhận dữ liệu tối thiểu (mù); người xem nhận số liệu đầy đủ.
 */

export function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

async function rpcClient(): Promise<SupabaseClient> {
  return (await createClient()) as unknown as SupabaseClient;
}

const statusSchema = z.enum(["open", "recount", "submitted", "voided"]);
const num = z.coerce.number();
const numNull = z.coerce.number().nullable();

const todaySchema = z.object({
  ok: z.literal(true),
  session: z.object({ id: z.string(), status: statusSchema }).nullable(),
  items: z.array(
    z.object({
      id: z.string(),
      code: z.string(),
      name: z.string(),
      bottle_ml: num,
      tare_g: num,
      density_g_ml: num,
      sealed_count: num,
      open_weights_g: z.array(num),
      has_line: z.boolean(),
      needs_recount: z.boolean(),
    }),
  ),
});

const listSchema = z.object({
  ok: z.literal(true),
  sessions: z.array(
    z.object({
      id: z.string(),
      business_date: z.string(),
      status: statusSchema,
      is_baseline: z.boolean(),
      warehouse_name: z.string(),
      recount_used: z.boolean(),
      lines: num,
      over_count: num,
      submitted_by_name: z.string().nullable(),
      submitted_at: z.string().nullable(),
    }),
  ),
});

const detailSchema = z.object({
  ok: z.literal(true),
  session: z.object({
    id: z.string(),
    business_date: z.string(),
    status: statusSchema,
    is_baseline: z.boolean(),
    recount_used: z.boolean(),
    warehouse_name: z.string(),
    void_reason: z.string().nullable(),
  }),
  lines: z.array(
    z.object({
      item_id: z.string(),
      item_code: z.string(),
      item_name: z.string(),
      sealed_count: num,
      open_weights_g: z.array(num),
      counted_ml: num,
      first_counted_ml: numNull,
      opening_ml: numNull,
      in_ml: numNull,
      actual_ml: numNull,
      theoretical_ml: numNull,
      variance_ml: numNull,
      variance_pct: numNull,
      over_threshold: z.boolean(),
      unconverted_lines: num,
    }),
  ),
});

function fail(message: string): { ok: false; error: string } {
  return { ok: false, error: message };
}

/** Kho quầy bar (loại `outlet`) của khách sạn, cho ô chọn quầy. */
export async function listBarWarehouses(
  propertyId: string,
): Promise<SpiritResult<SpiritWarehouse[]>> {
  const supabase = await rpcClient();
  const { data, error } = await supabase
    .from("warehouses")
    .select("id, name")
    .eq("property_id", propertyId)
    .eq("kind", "outlet")
    .order("name");
  if (error) return fail(vi.spiritWeigh.error);
  const rows = (data ?? []) as { id: string; name: string }[];
  return { ok: true, data: rows.map((row) => ({ id: row.id, name: row.name })) };
}

export async function getSpiritToday(
  propertyId: string,
  warehouseId: string,
): Promise<SpiritResult<SpiritToday>> {
  const supabase = await rpcClient();
  const { data, error } = await supabase.rpc("spirit_weigh_today", {
    p_property: propertyId,
    p_warehouse: warehouseId,
  });
  if (error) return fail(getRpcErrorMessage(extractRpcCode(error.message)));
  const parsed = todaySchema.safeParse(data);
  if (!parsed.success) return fail(vi.spiritWeigh.error);
  return {
    ok: true,
    data: {
      session: parsed.data.session,
      items: parsed.data.items.map((item) => ({
        id: item.id,
        code: item.code,
        name: item.name,
        bottleMl: item.bottle_ml,
        tareG: item.tare_g,
        densityGMl: item.density_g_ml,
        sealedCount: item.sealed_count,
        openWeightsG: item.open_weights_g,
        hasLine: item.has_line,
        needsRecount: item.needs_recount,
      })),
    },
  };
}

export async function listSpiritReview(
  propertyId: string,
  from: string | null,
  to: string | null,
): Promise<SpiritResult<SpiritReviewSession[]>> {
  const supabase = await rpcClient();
  const { data, error } = await supabase.rpc("spirit_weigh_review_list", {
    p_property: propertyId,
    p_from: from,
    p_to: to,
  });
  if (error) return fail(getRpcErrorMessage(extractRpcCode(error.message)));
  const parsed = listSchema.safeParse(data);
  if (!parsed.success) return fail(vi.spiritWeigh.error);
  return {
    ok: true,
    data: parsed.data.sessions.map((s) => ({
      id: s.id,
      businessDate: s.business_date,
      status: s.status,
      isBaseline: s.is_baseline,
      warehouseName: s.warehouse_name,
      recountUsed: s.recount_used,
      lines: s.lines,
      overCount: s.over_count,
      submittedByName: s.submitted_by_name,
      submittedAt: s.submitted_at,
    })),
  };
}

export async function getSpiritReview(
  sessionId: string,
): Promise<SpiritResult<SpiritReviewDetail>> {
  const supabase = await rpcClient();
  const { data, error } = await supabase.rpc("spirit_weigh_review_get", {
    p_session: sessionId,
  });
  if (error) return fail(getRpcErrorMessage(extractRpcCode(error.message)));
  const parsed = detailSchema.safeParse(data);
  if (!parsed.success) return fail(vi.spiritWeigh.error);
  const d = parsed.data;
  return {
    ok: true,
    data: {
      session: {
        id: d.session.id,
        businessDate: d.session.business_date,
        status: d.session.status,
        isBaseline: d.session.is_baseline,
        recountUsed: d.session.recount_used,
        warehouseName: d.session.warehouse_name,
        voidReason: d.session.void_reason,
      },
      lines: d.lines.map((l) => ({
        itemId: l.item_id,
        itemCode: l.item_code,
        itemName: l.item_name,
        sealedCount: l.sealed_count,
        openWeightsG: l.open_weights_g,
        countedMl: l.counted_ml,
        firstCountedMl: l.first_counted_ml,
        openingMl: l.opening_ml,
        inMl: l.in_ml,
        actualMl: l.actual_ml,
        theoreticalMl: l.theoretical_ml,
        varianceMl: l.variance_ml,
        variancePct: l.variance_pct,
        overThreshold: l.over_threshold,
        unconvertedLines: l.unconverted_lines,
      })),
    },
  };
}
