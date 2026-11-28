"use server";

import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import {
  saveQuoteSchema,
  selectQuoteSchema,
  withdrawQuoteSchema,
  type SaveQuoteInput,
  type SelectQuoteInput,
  type WithdrawQuoteInput,
} from "./schema";
import type { QuoteActionResult } from "./types";

/**
 * Ghi báo giá (Q293) qua RPC `quote_save` / `quote_select` / `quote_withdraw`; mọi quy tắc
 * (quyền, SoD, đủ 3 NCC, khóa báo giá) nằm trong Postgres — Server Action chỉ kiểm hình dạng
 * dữ liệu bằng Zod và đổi mã lỗi `ERR_*` sang câu tiếng Việt. Giao diện tự `router.refresh()`
 * sau khi thành công.
 */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

function firstValidationMessage(
  issues: ReadonlyArray<{ message: string }>,
): string {
  const key = issues[0]?.message as
    keyof typeof vi.dailyQuote.validation | undefined;
  return (key && vi.dailyQuote.validation[key]) || vi.dailyQuote.error;
}

function readId(data: unknown): string | null {
  if (typeof data === "object" && data !== null && "id" in data) {
    const id = (data as { id: unknown }).id;
    return typeof id === "string" ? id : null;
  }
  return null;
}

function readFlag(data: unknown, key: "updated" | "exception"): boolean {
  return (
    typeof data === "object" &&
    data !== null &&
    key in data &&
    (data as Record<string, unknown>)[key] === true
  );
}

export async function saveQuoteAction(
  input: SaveQuoteInput,
): Promise<QuoteActionResult> {
  const parsed = saveQuoteSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: firstValidationMessage(parsed.error.issues) };
  }
  const { propertyId, supplierId, itemId, unitPrice, note } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("quote_save", {
    p_property: propertyId,
    p_supplier: supplierId,
    p_item: itemId,
    p_unit_price: unitPrice,
    ...(note ? { p_note: note } : {}),
  });
  if (error) {
    return {
      ok: false,
      error: getRpcErrorMessage(extractRpcCode(error.message)),
    };
  }
  const id = readId(data);
  if (!id) {
    return { ok: false, error: vi.dailyQuote.error };
  }
  return {
    ok: true,
    id,
    message: readFlag(data, "updated")
      ? vi.dailyQuote.messages.updated
      : vi.dailyQuote.messages.saved,
  };
}

export async function selectQuoteAction(
  input: SelectQuoteInput,
): Promise<QuoteActionResult> {
  const parsed = selectQuoteSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: firstValidationMessage(parsed.error.issues) };
  }
  const { quoteId, reason } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("quote_select", {
    p_quote_id: quoteId,
    ...(reason ? { p_reason: reason } : {}),
  });
  if (error) {
    return {
      ok: false,
      error: getRpcErrorMessage(extractRpcCode(error.message)),
    };
  }
  const id = readId(data);
  if (!id) {
    return { ok: false, error: vi.dailyQuote.error };
  }
  return {
    ok: true,
    id,
    message: readFlag(data, "exception")
      ? vi.dailyQuote.messages.selectedException
      : vi.dailyQuote.messages.selected,
  };
}

export async function withdrawQuoteAction(
  input: WithdrawQuoteInput,
): Promise<QuoteActionResult> {
  const parsed = withdrawQuoteSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: firstValidationMessage(parsed.error.issues) };
  }
  const { quoteId, reason } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("quote_withdraw", {
    p_quote_id: quoteId,
    p_reason: reason,
  });
  if (error) {
    return {
      ok: false,
      error: getRpcErrorMessage(extractRpcCode(error.message)),
    };
  }
  const id = readId(data);
  if (!id) {
    return { ok: false, error: vi.dailyQuote.error };
  }
  return { ok: true, id, message: vi.dailyQuote.messages.withdrawn };
}
