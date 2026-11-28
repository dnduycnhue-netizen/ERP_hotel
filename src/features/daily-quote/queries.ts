import "server-only";

import { z } from "zod";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import type {
  QuoteCompare,
  QuoteFormOptions,
  QuoteResult,
} from "./types";

/**
 * Đọc báo giá hằng ngày (Q293) qua RPC `quote_compare` / `quote_form_options`
 * (đặc tả docs/modules/M03c-daily-quotes.md). Mọi con số đã tính trong Postgres; file này
 * chỉ gọi RPC, kiểm tra hình dạng dữ liệu bằng Zod và đổi snake_case sang camelCase theo
 * hợp đồng `types.ts`. Quyền do RPC tự kiểm (`quote.view` / `quote.enter`).
 */

const price = z.number().nullable();
const text = z.string().nullable();

const entrySchema = z.object({
  quote_id: z.string(),
  supplier_id: z.string(),
  supplier_code: z.string(),
  supplier_name: z.string(),
  unit_price: z.number(),
  status: z.enum(["open", "selected", "withdrawn"]),
  note: text,
  entered_by_name: text,
  is_mine: z.boolean(),
  is_lowest: z.boolean(),
  selected_by_name: text,
  select_reason: text,
});

const itemSchema = z.object({
  item_id: z.string(),
  item_code: z.string(),
  item_name: z.string(),
  uom: z.string(),
  distinct_suppliers: z.number(),
  min_price: price,
  max_price: price,
  avg_price: price,
  spread_pct: price,
  can_select_without_reason: z.boolean(),
  has_selected: z.boolean(),
  quotes: z.array(entrySchema),
});

const compareSchema = z.object({
  ok: z.literal(true),
  date: z.string(),
  is_today: z.boolean(),
  items: z.array(itemSchema),
});

const optionsSchema = z.object({
  ok: z.literal(true),
  suppliers: z.array(
    z.object({ id: z.string(), code: z.string(), name: z.string() }),
  ),
  items: z.array(
    z.object({
      id: z.string(),
      code: z.string(),
      name: z.string(),
      uom: z.string(),
    }),
  ),
});

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

function failure(message: string): { ok: false; error: string } {
  return { ok: false, error: message };
}

/** Bảng so sánh báo giá theo mặt hàng của một ngày (`date` = `yyyy-mm-dd`; bỏ trống = hôm nay). */
export async function getQuoteCompare(
  propertyId: string,
  date?: string,
): Promise<QuoteResult<QuoteCompare>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("quote_compare", {
    p_property: propertyId,
    ...(date === undefined ? {} : { p_date: date }),
  });
  if (error) {
    return failure(getRpcErrorMessage(extractRpcCode(error.message)));
  }
  const parsed = compareSchema.safeParse(data);
  if (!parsed.success) {
    return failure(vi.dailyQuote.error);
  }
  return {
    ok: true,
    data: {
      propertyId,
      date: parsed.data.date,
      isToday: parsed.data.is_today,
      items: parsed.data.items.map((item) => ({
        itemId: item.item_id,
        itemCode: item.item_code,
        itemName: item.item_name,
        uom: item.uom,
        distinctSuppliers: item.distinct_suppliers,
        minPrice: item.min_price,
        maxPrice: item.max_price,
        avgPrice: item.avg_price,
        spreadPct: item.spread_pct,
        canSelectWithoutReason: item.can_select_without_reason,
        hasSelected: item.has_selected,
        quotes: item.quotes.map((quote) => ({
          quoteId: quote.quote_id,
          supplierId: quote.supplier_id,
          supplierCode: quote.supplier_code,
          supplierName: quote.supplier_name,
          unitPrice: quote.unit_price,
          status: quote.status,
          note: quote.note,
          enteredByName: quote.entered_by_name,
          isMine: quote.is_mine,
          isLowest: quote.is_lowest,
          selectedByName: quote.selected_by_name,
          selectReason: quote.select_reason,
        })),
      })),
    },
  };
}

/** NCC và mặt hàng đang hoạt động cho ô chọn của form nhập báo giá. */
export async function getQuoteFormOptions(
  propertyId: string,
): Promise<QuoteResult<QuoteFormOptions>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("quote_form_options", {
    p_property: propertyId,
  });
  if (error) {
    return failure(getRpcErrorMessage(extractRpcCode(error.message)));
  }
  const parsed = optionsSchema.safeParse(data);
  if (!parsed.success) {
    return failure(vi.dailyQuote.error);
  }
  return {
    ok: true,
    data: { suppliers: parsed.data.suppliers, items: parsed.data.items },
  };
}
