import "server-only";

import { z } from "zod";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import {
  SUPPLIER_SCORE_DEFAULT_PERIOD,
  type SupplierScoreDetail,
  type SupplierScoreList,
  type SupplierScoreResult,
  type SupplierScoreRow,
} from "./types";

/**
 * Đọc điểm NCC (Q290) qua RPC `supplier_scorecard_list` / `supplier_scorecard_detail`
 * (đặc tả docs/modules/M03b-supplier-scorecard.md). Mọi con số đã tính trong Postgres;
 * file này chỉ gọi RPC, kiểm tra hình dạng dữ liệu trả về bằng Zod và đổi snake_case
 * sang camelCase theo hợp đồng `types.ts`. Quyền do RPC tự kiểm (`supplier.score.view`).
 */

const pct = z.number().nullable();

const rowSchema = z.object({
  supplier_id: z.string(),
  supplier_code: z.string(),
  supplier_name: z.string(),
  deliveries: z.number(),
  on_time_pct: pct,
  full_qty_pct: pct,
  quality_pct: pct,
  price_pct: pct,
  score: pct,
  grade: z.enum(["A", "B", "C", "D"]).nullable(),
});

const orderSchema = z.object({
  po_id: z.string(),
  po_doc_no: z.string(),
  order_date: z.string(),
  expected_date: z.string().nullable(),
  last_received_date: z.string().nullable(),
  on_time: z.boolean().nullable(),
  full_qty_pct: pct,
  loss_pct: pct,
  over_ceiling_lines: z.number(),
  ceiling_lines: z.number(),
});

const listSchema = z.object({
  ok: z.literal(true),
  days: z.number(),
  rows: z.array(rowSchema),
});

const detailSchema = z.object({
  ok: z.literal(true),
  days: z.number(),
  summary: rowSchema,
  orders: z.array(orderSchema),
});

type RawRow = z.infer<typeof rowSchema>;

function toRow(raw: RawRow): SupplierScoreRow {
  return {
    supplierId: raw.supplier_id,
    supplierCode: raw.supplier_code,
    supplierName: raw.supplier_name,
    deliveries: raw.deliveries,
    onTimePct: raw.on_time_pct,
    fullQtyPct: raw.full_qty_pct,
    qualityPct: raw.quality_pct,
    pricePct: raw.price_pct,
    score: raw.score,
    grade: raw.grade,
  };
}

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

function failure(message: string): { ok: false; error: string } {
  return { ok: false, error: message };
}

export async function listSupplierScores(
  propertyId: string,
  days: number = SUPPLIER_SCORE_DEFAULT_PERIOD,
): Promise<SupplierScoreResult<SupplierScoreList>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("supplier_scorecard_list", {
    p_property: propertyId,
    p_days: days,
  });
  if (error) {
    return failure(getRpcErrorMessage(extractRpcCode(error.message)));
  }
  const parsed = listSchema.safeParse(data);
  if (!parsed.success) {
    return failure(vi.supplierScore.error);
  }
  return {
    ok: true,
    data: {
      propertyId,
      days: parsed.data.days,
      rows: parsed.data.rows.map(toRow),
    },
  };
}

export async function getSupplierScoreDetail(
  propertyId: string,
  supplierId: string,
  days: number = SUPPLIER_SCORE_DEFAULT_PERIOD,
): Promise<SupplierScoreResult<SupplierScoreDetail>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("supplier_scorecard_detail", {
    p_property: propertyId,
    p_supplier: supplierId,
    p_days: days,
  });
  if (error) {
    return failure(getRpcErrorMessage(extractRpcCode(error.message)));
  }
  const parsed = detailSchema.safeParse(data);
  if (!parsed.success) {
    return failure(vi.supplierScore.error);
  }
  return {
    ok: true,
    data: {
      propertyId,
      days: parsed.data.days,
      summary: toRow(parsed.data.summary),
      orders: parsed.data.orders.map((order) => ({
        poId: order.po_id,
        poDocNo: order.po_doc_no,
        orderDate: order.order_date,
        expectedDate: order.expected_date,
        lastReceivedDate: order.last_received_date,
        onTime: order.on_time,
        fullQtyPct: order.full_qty_pct,
        lossPct: order.loss_pct,
        overCeilingLines: order.over_ceiling_lines,
        ceilingLines: order.ceiling_lines,
      })),
    },
  };
}
