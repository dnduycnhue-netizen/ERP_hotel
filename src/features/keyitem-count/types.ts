/**
 * Hợp đồng dữ liệu kiểm kê cuối ngày Key Items (Q324) — đặc tả docs/modules/M06d-keyitem-count.md.
 * Khớp jsonb của các RPC `keyitem_count_*`. Mọi số đã tính trong Postgres; JS chỉ hiển thị.
 */

export type KeyCountStatus = "open" | "recount" | "need_reason" | "submitted" | "voided";
export const KEY_COUNT_REASONS = ["forgot_waste", "pos_wrong_item", "guest_return", "tasting", "unknown"] as const;
export type KeyCountReason = (typeof KEY_COUNT_REASONS)[number];
export const KEY_COUNT_VOID_REASON_MIN = 5;

export type KeyCountItem = {
  id: string;
  code: string;
  name: string;
  uom: string;
  countedQty: number | null;
  needsRecount: boolean;
  needsReason: boolean;
  reasonCode: KeyCountReason | null;
  reasonNote: string | null;
};

export type KeyCountToday = {
  session: { id: string; status: KeyCountStatus } | null;
  items: KeyCountItem[];
};

export type KeyCountWarehouse = { id: string; name: string };

export type KeyCountReviewSession = {
  id: string;
  businessDate: string;
  status: KeyCountStatus;
  isBaseline: boolean;
  warehouseName: string;
  recountUsed: boolean;
  lines: number;
  overCount: number;
  submittedByName: string | null;
  submittedAt: string | null;
};

export type KeyCountReviewLine = {
  itemId: string;
  itemCode: string;
  itemName: string;
  uom: string;
  isExtra: boolean;
  countedQty: number | null;
  firstCountedQty: number | null;
  openingQty: number | null;
  inQty: number | null;
  actualQty: number | null;
  theoreticalQty: number | null;
  varianceQty: number | null;
  variancePct: number | null;
  overThreshold: boolean;
  unconvertedLines: number;
  reasonCode: KeyCountReason | null;
  reasonNote: string | null;
};

export type KeyCountReviewDetail = {
  session: {
    id: string;
    businessDate: string;
    status: KeyCountStatus;
    isBaseline: boolean;
    recountUsed: boolean;
    warehouseName: string;
    voidReason: string | null;
  };
  lines: KeyCountReviewLine[];
};

export type KeyCountResult<T> = { ok: true; data: T } | { ok: false; error: string };
