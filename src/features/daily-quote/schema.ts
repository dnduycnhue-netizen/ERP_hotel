import { z } from "zod";
import {
  QUOTE_NOTE_MAX,
  QUOTE_SELECT_REASON_MIN,
  QUOTE_WITHDRAW_REASON_MIN,
} from "./types";

/**
 * Schema Zod dùng chung client/server cho báo giá (Q293). Thông báo lỗi là mã
 * khóa của `vi.dailyQuote.validation` để UI tra chuỗi (không hard-code tiếng Việt).
 */
export const saveQuoteSchema = z.object({
  propertyId: z.string().uuid(),
  supplierId: z.string().uuid("supplier"),
  itemId: z.string().uuid("item"),
  /** Đơn giá theo đơn vị tồn kho, > 0 và ≤ 1.000.000.000 (RPC kiểm lại). */
  unitPrice: z
    .number({ message: "price" })
    .positive("price")
    .max(1_000_000_000, "price"),
  note: z.string().max(QUOTE_NOTE_MAX, "note").optional(),
});
export type SaveQuoteInput = z.infer<typeof saveQuoteSchema>;

export const selectQuoteSchema = z.object({
  propertyId: z.string().uuid(),
  quoteId: z.string().uuid(),
  /** Bắt buộc khi chưa đủ 3 NCC (RPC kiểm lại theo dữ liệu thật). */
  reason: z.string().trim().min(QUOTE_SELECT_REASON_MIN, "reason").optional(),
});
export type SelectQuoteInput = z.infer<typeof selectQuoteSchema>;

export const withdrawQuoteSchema = z.object({
  propertyId: z.string().uuid(),
  quoteId: z.string().uuid(),
  reason: z.string().trim().min(QUOTE_WITHDRAW_REASON_MIN, "reason"),
});
export type WithdrawQuoteInput = z.infer<typeof withdrawQuoteSchema>;
