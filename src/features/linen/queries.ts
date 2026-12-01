import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import type {
  LinenBatch,
  LinenDetail,
  LinenItemOption,
  LinenResult,
  LinenStatus,
  LinenSummaryRow,
} from "./types";

/** Đọc đồ vải giặt (Q322) qua RPC `linen_*`; quyền và việc che số lượng gửi (đếm mù) do Postgres thực thi. */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

async function rpcClient(): Promise<SupabaseClient> {
  return (await createClient()) as unknown as SupabaseClient;
}

const status = z.enum(["sent", "received", "cancelled"]);
const num = z.coerce.number();
const numOrNull = z.coerce.number().nullable();

const listSchema = z.object({
  ok: z.literal(true),
  batches: z.array(
    z.object({
      id: z.string(),
      doc_no: z.string(),
      business_date: z.string(),
      laundry_name: z.string(),
      status,
      sent_at: z.string(),
      received_at: z.string().nullable(),
      sent_by_name: z.string().nullable(),
      received_by_name: z.string().nullable(),
      line_count: num,
      total_sent: numOrNull,
      total_missing: numOrNull,
      total_damaged: numOrNull,
      loss_pct: numOrNull,
      mine_sent: z.boolean(),
    }),
  ),
});

const getSchema = z.object({
  ok: z.literal(true),
  batch: z.object({
    id: z.string(),
    property_id: z.string(),
    doc_no: z.string(),
    business_date: z.string(),
    laundry_name: z.string(),
    note: z.string().nullable(),
    status,
    sent_at: z.string(),
    sent_by_name: z.string().nullable(),
    received_at: z.string().nullable(),
    received_by_name: z.string().nullable(),
    loss_pct: numOrNull,
    cancel_reason: z.string().nullable(),
    mine_sent: z.boolean(),
  }),
  lines: z.array(
    z.object({
      item_id: z.string(),
      code: z.string(),
      name: z.string(),
      uom: z.string(),
      qty_sent: numOrNull,
      qty_good: numOrNull,
      qty_damaged: numOrNull,
      qty_missing: numOrNull,
    }),
  ),
});

const summarySchema = z.object({
  ok: z.literal(true),
  items: z.array(
    z.object({
      item_id: z.string(),
      code: z.string(),
      name: z.string(),
      uom: z.string(),
      sent: num,
      good: num,
      damaged: num,
      missing: num,
      loss_pct: numOrNull,
    }),
  ),
});

export async function listLinenBatches(propertyId: string): Promise<LinenResult<LinenBatch[]>> {
  const supabase = await rpcClient();
  const { data, error } = await supabase.rpc("linen_list", { p_property: propertyId, p_status: null, p_limit: 200 });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  const parsed = listSchema.safeParse(data);
  if (!parsed.success) return { ok: false, error: vi.linen.error };
  return {
    ok: true,
    data: parsed.data.batches.map((b) => ({
      id: b.id,
      docNo: b.doc_no,
      businessDate: b.business_date,
      laundryName: b.laundry_name,
      status: b.status as LinenStatus,
      sentAt: b.sent_at,
      receivedAt: b.received_at,
      sentByName: b.sent_by_name,
      receivedByName: b.received_by_name,
      lineCount: b.line_count,
      totalSent: b.total_sent,
      totalMissing: b.total_missing,
      totalDamaged: b.total_damaged,
      lossPct: b.loss_pct,
      mineSent: b.mine_sent,
    })),
  };
}

export async function getLinenBatch(batchId: string): Promise<LinenResult<LinenDetail>> {
  const supabase = await rpcClient();
  const { data, error } = await supabase.rpc("linen_get", { p_batch: batchId });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  const parsed = getSchema.safeParse(data);
  if (!parsed.success) return { ok: false, error: vi.linen.error };
  const b = parsed.data.batch;
  return {
    ok: true,
    data: {
      id: b.id,
      propertyId: b.property_id,
      docNo: b.doc_no,
      businessDate: b.business_date,
      laundryName: b.laundry_name,
      note: b.note,
      status: b.status as LinenStatus,
      sentAt: b.sent_at,
      sentByName: b.sent_by_name,
      receivedAt: b.received_at,
      receivedByName: b.received_by_name,
      lossPct: b.loss_pct,
      cancelReason: b.cancel_reason,
      mineSent: b.mine_sent,
      lines: parsed.data.lines.map((l) => ({
        itemId: l.item_id,
        code: l.code,
        name: l.name,
        uom: l.uom,
        qtySent: l.qty_sent,
        qtyGood: l.qty_good,
        qtyDamaged: l.qty_damaged,
        qtyMissing: l.qty_missing,
      })),
    },
  };
}

/** Đồ vải để chọn khi gửi giặt; lỗi quyền → danh sách rỗng (không chặn trang). */
export async function listLinenItems(propertyId: string): Promise<LinenItemOption[]> {
  const supabase = await rpcClient();
  const { data, error } = await supabase.rpc("linen_form_options", { p_property: propertyId });
  if (error) return [];
  const parsed = z
    .object({ items: z.array(z.object({ id: z.string(), code: z.string(), name: z.string(), uom: z.string() })) })
    .safeParse(data);
  return parsed.success ? parsed.data.items : [];
}

/** Báo cáo hao hụt 30 ngày; người không có quyền xem số lượng → null (ẩn mục). */
export async function getLinenSummary(propertyId: string): Promise<LinenSummaryRow[] | null> {
  const supabase = await rpcClient();
  const { data, error } = await supabase.rpc("linen_summary", { p_property: propertyId, p_from: null, p_to: null });
  if (error) return null;
  const parsed = summarySchema.safeParse(data);
  if (!parsed.success) return null;
  return parsed.data.items.map((i) => ({
    itemId: i.item_id,
    code: i.code,
    name: i.name,
    uom: i.uom,
    sent: i.sent,
    good: i.good,
    damaged: i.damaged,
    missing: i.missing,
    lossPct: i.loss_pct,
  }));
}
