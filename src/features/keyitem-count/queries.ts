import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import type {
  KeyCountReason,
  KeyCountResult,
  KeyCountReviewDetail,
  KeyCountReviewSession,
  KeyCountStatus,
  KeyCountToday,
  KeyCountWarehouse,
} from "./types";

/** Đọc kiểm kê Key Items (Q324) qua RPC `keyitem_count_*`; người đếm chỉ nhận dữ liệu tối thiểu (mù). */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

async function rpcClient(): Promise<SupabaseClient> {
  return (await createClient()) as unknown as SupabaseClient;
}

const status = z.enum(["open", "recount", "need_reason", "submitted", "voided"]);
const reason = z.enum(["forgot_waste", "pos_wrong_item", "guest_return", "tasting", "unknown"]);
const num = z.coerce.number();
const numNull = z.coerce.number().nullable();

const todaySchema = z.object({
  ok: z.literal(true),
  session: z.object({ id: z.string(), status }).nullable(),
  items: z.array(
    z.object({
      id: z.string(),
      code: z.string(),
      name: z.string(),
      uom: z.string(),
      counted_qty: numNull,
      needs_recount: z.boolean(),
      needs_reason: z.boolean(),
      reason_code: reason.nullable(),
      reason_note: z.string().nullable(),
    }),
  ),
});

const listSchema = z.object({
  ok: z.literal(true),
  sessions: z.array(
    z.object({
      id: z.string(),
      business_date: z.string(),
      status,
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
    status,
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
      uom: z.string(),
      is_extra: z.boolean(),
      counted_qty: numNull,
      first_counted_qty: numNull,
      opening_qty: numNull,
      in_qty: numNull,
      actual_qty: numNull,
      theoretical_qty: numNull,
      variance_qty: numNull,
      variance_pct: numNull,
      over_threshold: z.boolean(),
      unconverted_lines: num,
      reason_code: reason.nullable(),
      reason_note: z.string().nullable(),
    }),
  ),
});

function fail(message: string): { ok: false; error: string } {
  return { ok: false, error: message };
}

/** Kho bếp/nhà hàng (loại `outlet`) của khách sạn. */
export async function listOutletWarehouses(propertyId: string): Promise<KeyCountResult<KeyCountWarehouse[]>> {
  const supabase = await rpcClient();
  const { data, error } = await supabase
    .from("warehouses")
    .select("id, name")
    .eq("property_id", propertyId)
    .eq("kind", "outlet")
    .order("name");
  if (error) return fail(vi.keyCount.error);
  return { ok: true, data: ((data ?? []) as { id: string; name: string }[]).map((r) => ({ id: r.id, name: r.name })) };
}

export async function getKeyCountToday(propertyId: string, warehouseId: string): Promise<KeyCountResult<KeyCountToday>> {
  const supabase = await rpcClient();
  const { data, error } = await supabase.rpc("keyitem_count_today", { p_property: propertyId, p_warehouse: warehouseId });
  if (error) return fail(getRpcErrorMessage(extractRpcCode(error.message)));
  const parsed = todaySchema.safeParse(data);
  if (!parsed.success) return fail(vi.keyCount.error);
  return {
    ok: true,
    data: {
      session: parsed.data.session ? { id: parsed.data.session.id, status: parsed.data.session.status as KeyCountStatus } : null,
      items: parsed.data.items.map((i) => ({
        id: i.id,
        code: i.code,
        name: i.name,
        uom: i.uom,
        countedQty: i.counted_qty,
        needsRecount: i.needs_recount,
        needsReason: i.needs_reason,
        reasonCode: i.reason_code as KeyCountReason | null,
        reasonNote: i.reason_note,
      })),
    },
  };
}

export async function listKeyCountReview(
  propertyId: string,
  from: string | null,
  to: string | null,
): Promise<KeyCountResult<KeyCountReviewSession[]>> {
  const supabase = await rpcClient();
  const { data, error } = await supabase.rpc("keyitem_count_review_list", { p_property: propertyId, p_from: from, p_to: to });
  if (error) return fail(getRpcErrorMessage(extractRpcCode(error.message)));
  const parsed = listSchema.safeParse(data);
  if (!parsed.success) return fail(vi.keyCount.error);
  return {
    ok: true,
    data: parsed.data.sessions.map((s) => ({
      id: s.id,
      businessDate: s.business_date,
      status: s.status as KeyCountStatus,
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

export async function getKeyCountReview(sessionId: string): Promise<KeyCountResult<KeyCountReviewDetail>> {
  const supabase = await rpcClient();
  const { data, error } = await supabase.rpc("keyitem_count_review_get", { p_session: sessionId });
  if (error) return fail(getRpcErrorMessage(extractRpcCode(error.message)));
  const parsed = detailSchema.safeParse(data);
  if (!parsed.success) return fail(vi.keyCount.error);
  const d = parsed.data;
  return {
    ok: true,
    data: {
      session: {
        id: d.session.id,
        businessDate: d.session.business_date,
        status: d.session.status as KeyCountStatus,
        isBaseline: d.session.is_baseline,
        recountUsed: d.session.recount_used,
        warehouseName: d.session.warehouse_name,
        voidReason: d.session.void_reason,
      },
      lines: d.lines.map((l) => ({
        itemId: l.item_id,
        itemCode: l.item_code,
        itemName: l.item_name,
        uom: l.uom,
        isExtra: l.is_extra,
        countedQty: l.counted_qty,
        firstCountedQty: l.first_counted_qty,
        openingQty: l.opening_qty,
        inQty: l.in_qty,
        actualQty: l.actual_qty,
        theoreticalQty: l.theoretical_qty,
        varianceQty: l.variance_qty,
        variancePct: l.variance_pct,
        overThreshold: l.over_threshold,
        unconvertedLines: l.unconverted_lines,
        reasonCode: l.reason_code as KeyCountReason | null,
        reasonNote: l.reason_note,
      })),
    },
  };
}
