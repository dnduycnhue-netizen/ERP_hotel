"use server";

import { vi } from "@/i18n/vi";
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
 * Q293-DB — HÀM TẠM: kiểm tra dữ liệu bằng Zod rồi trả thành công giả để giao diện
 * (Muse) dựng song song. Chữ ký là hợp đồng và KHÔNG đổi; Claude Code thay thân hàm
 * bằng lời gọi RPC `quote_save` / `quote_select` / `quote_withdraw`. Giao diện gọi các
 * action này, không tự gọi Supabase; sau mỗi lần thành công tự `router.refresh()`.
 */

const STUB_ID = "00000000-0000-4000-8000-000000000999";

function firstValidationMessage(
  issues: ReadonlyArray<{ message: string }>,
): string {
  const key = issues[0]?.message as
    keyof typeof vi.dailyQuote.validation | undefined;
  return (key && vi.dailyQuote.validation[key]) || vi.dailyQuote.error;
}

export async function saveQuoteAction(
  input: SaveQuoteInput,
): Promise<QuoteActionResult> {
  const parsed = saveQuoteSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: firstValidationMessage(parsed.error.issues) };
  }
  return { ok: true, id: STUB_ID, message: vi.dailyQuote.messages.saved };
}

export async function selectQuoteAction(
  input: SelectQuoteInput,
): Promise<QuoteActionResult> {
  const parsed = selectQuoteSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: firstValidationMessage(parsed.error.issues) };
  }
  return { ok: true, id: STUB_ID, message: vi.dailyQuote.messages.selected };
}

export async function withdrawQuoteAction(
  input: WithdrawQuoteInput,
): Promise<QuoteActionResult> {
  const parsed = withdrawQuoteSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: firstValidationMessage(parsed.error.issues) };
  }
  return { ok: true, id: STUB_ID, message: vi.dailyQuote.messages.withdrawn };
}
