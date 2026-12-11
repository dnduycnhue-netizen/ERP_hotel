"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { vi } from "@/i18n/vi";
import { describeRpcError } from "@/lib/rpc-error";
import { createClient } from "@/lib/supabase/server";
import { getIntercoDetail, getIntercoStock } from "./queries";
import type { IntercoResult, IntercoStockItem } from "./types";

/** Ghi điều chuyển liên khách sạn (Q359) qua RPC; trạng thái, SoD, nhận mù, ghi sổ nằm trong Postgres. */

const uuid = z.string().uuid();
// Số lượng chuyển nguyên văn cho Postgres (không cộng trừ ở JS).
const qty = z.string().trim().regex(/^\d{1,10}([.,]\d{1,4})?$/);
const num = (s: string) => s.replace(",", ".");

async function rpc(fn: string, args: Record<string, unknown>): Promise<IntercoResult<Record<string, unknown>>> {
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc(fn, args);
  if (error) return { ok: false, error: describeRpcError(error) };
  return { ok: true, data: (data ?? {}) as Record<string, unknown> };
}

const saveSchema = z.object({
  propertyId: uuid,
  id: uuid.nullable(),
  fromWarehouseId: uuid,
  toWarehouseId: uuid,
  note: z.string().trim().max(300),
  lines: z.array(z.object({ itemId: uuid, qty, lotId: uuid.nullable() })).min(1).max(100),
});

export async function saveIntercoDraftAction(
  input: z.infer<typeof saveSchema>,
): Promise<IntercoResult<{ id: string; docNo: string }>> {
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.interco.invalidInput };
  const d = parsed.data;
  const res = await rpc("interco_save_draft", {
    p_transfer: {
      id: d.id,
      from_warehouse_id: d.fromWarehouseId,
      to_warehouse_id: d.toWarehouseId,
      note: d.note,
      lines: d.lines.map((l) => ({ item_id: l.itemId, qty_stock: num(l.qty), lot_id: l.lotId })),
    },
  });
  if (!res.ok) return res;
  revalidatePath(`/${d.propertyId}/interco`);
  return { ok: true, data: { id: String(res.data.id), docNo: String(res.data.doc_no) } };
}

const stepSchema = z.object({ propertyId: uuid, id: uuid });
const reasonSchema = stepSchema.extend({ reason: z.string().trim().max(300) });
const receiveSchema = stepSchema.extend({
  lines: z.array(z.object({ lineId: uuid, qty })).min(1).max(100),
});

async function step(
  fn: string,
  input: { propertyId: string; id: string },
  extra: Record<string, unknown> = {},
): Promise<IntercoResult<{ status: string }>> {
  const res = await rpc(fn, { p_id: input.id, ...extra });
  if (!res.ok) return res;
  revalidatePath(`/${input.propertyId}/interco`);
  revalidatePath(`/${input.propertyId}/interco/${input.id}`);
  return { ok: true, data: { status: String(res.data.status ?? "") } };
}

export async function submitIntercoAction(i: z.infer<typeof stepSchema>) {
  const p = stepSchema.safeParse(i);
  return p.success ? step("interco_submit", p.data) : ({ ok: false, error: vi.interco.invalidInput } as const);
}
export async function approveIntercoAction(i: z.infer<typeof stepSchema>) {
  const p = stepSchema.safeParse(i);
  return p.success ? step("interco_approve", p.data) : ({ ok: false, error: vi.interco.invalidInput } as const);
}
export async function sendIntercoAction(i: z.infer<typeof stepSchema>) {
  const p = stepSchema.safeParse(i);
  return p.success ? step("interco_send", p.data) : ({ ok: false, error: vi.interco.invalidInput } as const);
}
export async function rejectIntercoAction(i: z.infer<typeof reasonSchema>) {
  const p = reasonSchema.safeParse(i);
  return p.success ? step("interco_reject", p.data, { p_reason: p.data.reason }) : ({ ok: false, error: vi.interco.invalidInput } as const);
}
export async function cancelIntercoAction(i: z.infer<typeof reasonSchema>) {
  const p = reasonSchema.safeParse(i);
  return p.success ? step("interco_cancel", p.data, { p_reason: p.data.reason }) : ({ ok: false, error: vi.interco.invalidInput } as const);
}
export async function closeShortIntercoAction(i: z.infer<typeof reasonSchema>) {
  const p = reasonSchema.safeParse(i);
  return p.success ? step("interco_close_short", p.data, { p_reason: p.data.reason }) : ({ ok: false, error: vi.interco.invalidInput } as const);
}
export async function receiveIntercoAction(i: z.infer<typeof receiveSchema>) {
  const p = receiveSchema.safeParse(i);
  if (!p.success) return { ok: false, error: vi.interco.invalidInput } as const;
  return step("interco_receive", p.data, {
    p_lines: p.data.lines.map((l) => ({ line_id: l.lineId, qty_received: num(l.qty) })),
  });
}

/** Trạng thái phiếu (đồng bộ offline dùng để biết phiếu đã được nhận chưa). */
export async function getIntercoStatusAction(id: string): Promise<IntercoResult<{ status: string }>> {
  if (!uuid.safeParse(id).success) return { ok: false, error: vi.interco.invalidInput };
  const res = await getIntercoDetail(id);
  if (!res.ok) return res;
  return { ok: true, data: { status: res.data.transfer.status } };
}

export async function loadIntercoStockAction(
  warehouseId: string,
): Promise<IntercoResult<{ items: IntercoStockItem[] }>> {
  if (!uuid.safeParse(warehouseId).success) return { ok: false, error: vi.interco.invalidInput };
  return getIntercoStock(warehouseId);
}

const settleCreateSchema = z.object({
  propertyId: uuid,
  counterpartyId: uuid,
  amount: z.string().trim().regex(/^\d{1,16}([.,]\d{1,2})?$/),
  paidDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reference: z.string().trim().min(1).max(120),
  note: z.string().trim().max(300),
});

/** Bên trả ghi nhận đã chuyển khoản (chờ bên thu xác nhận). Hệ thống không chuyển tiền. */
export async function createIntercoSettlementAction(
  input: z.infer<typeof settleCreateSchema>,
): Promise<IntercoResult<{ id: string }>> {
  const p = settleCreateSchema.safeParse(input);
  if (!p.success) return { ok: false, error: vi.interco.invalidInput };
  const d = p.data;
  const res = await rpc("interco_settle_create", {
    p_property: d.propertyId,
    p_counterparty: d.counterpartyId,
    p_amount: num(d.amount),
    p_paid_date: d.paidDate,
    p_reference: d.reference,
    p_note: d.note || null,
  });
  if (!res.ok) return res;
  revalidatePath(`/${d.propertyId}/interco/report`);
  return { ok: true, data: { id: String(res.data.id) } };
}

const settleStepSchema = z.object({ propertyId: uuid, id: uuid, reason: z.string().trim().max(300).optional() });

export async function confirmIntercoSettlementAction(i: z.infer<typeof settleStepSchema>): Promise<IntercoResult<{ status: string }>> {
  const p = settleStepSchema.safeParse(i);
  if (!p.success) return { ok: false, error: vi.interco.invalidInput };
  const res = await rpc("interco_settle_confirm", { p_property: p.data.propertyId, p_id: p.data.id });
  if (!res.ok) return res;
  revalidatePath(`/${p.data.propertyId}/interco/report`);
  return { ok: true, data: { status: String(res.data.status ?? "") } };
}

export async function rejectIntercoSettlementAction(i: z.infer<typeof settleStepSchema>): Promise<IntercoResult<{ status: string }>> {
  const p = settleStepSchema.safeParse(i);
  if (!p.success) return { ok: false, error: vi.interco.invalidInput };
  const res = await rpc("interco_settle_reject", { p_property: p.data.propertyId, p_id: p.data.id, p_reason: p.data.reason ?? "" });
  if (!res.ok) return res;
  revalidatePath(`/${p.data.propertyId}/interco/report`);
  return { ok: true, data: { status: String(res.data.status ?? "") } };
}
