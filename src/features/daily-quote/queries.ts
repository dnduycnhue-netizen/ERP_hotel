import "server-only";

import { vi } from "@/i18n/vi";
import type {
  QuoteCompare,
  QuoteEntry,
  QuoteFormOptions,
  QuoteItemCompare,
  QuoteResult,
} from "./types";

/**
 * Q293-DB — HÀM TẠM: trả dữ liệu mẫu để giao diện (Muse) dựng song song với phần DB
 * (Claude Code). Chữ ký là hợp đồng và KHÔNG đổi; khi migration `quote_*` xong,
 * Claude Code thay thân hàm bằng lời gọi RPC. Giao diện chỉ import từ file này,
 * `actions.ts`, `schema.ts` và `types.ts`, không tự gọi Supabase.
 */

function entry(
  n: number,
  supplier: string,
  price: number,
  extra: Partial<QuoteEntry> = {},
): QuoteEntry {
  return {
    quoteId: `00000000-0000-4000-8000-0000000001${n.toString().padStart(2, "0")}`,
    supplierId: `00000000-0000-4000-8000-0000000002${n.toString().padStart(2, "0")}`,
    supplierCode: `NCC-MAU-${n}`,
    supplierName: supplier,
    unitPrice: price,
    status: "open",
    note: null,
    enteredByName: vi.dailyQuote.sample.person,
    isMine: false,
    isLowest: false,
    selectedByName: null,
    selectReason: null,
    ...extra,
  };
}

function sampleItems(): QuoteItemCompare[] {
  const rice: QuoteItemCompare = {
    itemId: "00000000-0000-4000-8000-000000000301",
    itemCode: "GAO-ST25",
    itemName: vi.dailyQuote.sample.itemRice,
    uom: "kg",
    distinctSuppliers: 3,
    minPrice: 19500,
    maxPrice: 21000,
    avgPrice: 20166.6667,
    spreadPct: 7.7,
    canSelectWithoutReason: true,
    hasSelected: false,
    quotes: [
      entry(1, vi.dailyQuote.sample.supplierA, 19500, { isLowest: true }),
      entry(2, vi.dailyQuote.sample.supplierB, 20000, { isMine: true }),
      entry(3, vi.dailyQuote.sample.supplierC, 21000),
    ],
  };
  const salt: QuoteItemCompare = {
    itemId: "00000000-0000-4000-8000-000000000302",
    itemCode: "MUOI-HAT",
    itemName: vi.dailyQuote.sample.itemSalt,
    uom: "kg",
    distinctSuppliers: 2,
    minPrice: 5000,
    maxPrice: 5500,
    avgPrice: 5250,
    spreadPct: 10,
    canSelectWithoutReason: false,
    hasSelected: false,
    quotes: [
      entry(4, vi.dailyQuote.sample.supplierA, 5000, { isLowest: true }),
      entry(5, vi.dailyQuote.sample.supplierB, 5500, {
        status: "selected",
        selectedByName: vi.dailyQuote.sample.person,
        selectReason: vi.dailyQuote.sample.selectReason,
      }),
      entry(6, vi.dailyQuote.sample.supplierC, 6000, { status: "withdrawn" }),
    ],
  };
  return [rice, salt];
}

/** Bảng so sánh báo giá theo mặt hàng của một ngày (`date` = `yyyy-mm-dd`; bỏ trống = hôm nay). */
export async function getQuoteCompare(
  propertyId: string,
  date?: string,
): Promise<QuoteResult<QuoteCompare>> {
  return {
    ok: true,
    data: {
      propertyId,
      date: date ?? "2026-11-28",
      isToday: date === undefined,
      items: sampleItems(),
    },
  };
}

/** NCC và mặt hàng đang hoạt động cho ô chọn của form nhập báo giá. */
export async function getQuoteFormOptions(
  propertyId: string,
): Promise<QuoteResult<QuoteFormOptions>> {
  void propertyId;
  return {
    ok: true,
    data: {
      suppliers: [
        {
          id: "00000000-0000-4000-8000-000000000201",
          code: "NCC-MAU-1",
          name: vi.dailyQuote.sample.supplierA,
        },
        {
          id: "00000000-0000-4000-8000-000000000202",
          code: "NCC-MAU-2",
          name: vi.dailyQuote.sample.supplierB,
        },
      ],
      items: [
        {
          id: "00000000-0000-4000-8000-000000000301",
          code: "GAO-ST25",
          name: vi.dailyQuote.sample.itemRice,
          uom: "kg",
        },
      ],
    },
  };
}
