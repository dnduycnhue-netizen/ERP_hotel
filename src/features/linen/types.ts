/**
 * Hợp đồng dữ liệu đồ vải / giặt là (Q322) — đặc tả docs/modules/M07c-linen-laundry.md.
 * Khớp jsonb của RPC `linen_*`.
 */

export type LinenStatus = "sent" | "received" | "cancelled";
export const LINEN_STATUSES: readonly LinenStatus[] = ["sent", "received", "cancelled"];
export const LINEN_REASON_MIN = 5;

export type LinenItemOption = { id: string; code: string; name: string; uom: string };

export type LinenBatch = {
  id: string;
  docNo: string;
  businessDate: string;
  laundryName: string;
  status: LinenStatus;
  sentAt: string;
  receivedAt: string | null;
  sentByName: string | null;
  receivedByName: string | null;
  lineCount: number;
  /** Null khi người xem là người nhận mù và phiếu chưa nhận xong. */
  totalSent: number | null;
  totalMissing: number | null;
  totalDamaged: number | null;
  lossPct: number | null;
  mineSent: boolean;
};

export type LinenLine = {
  itemId: string;
  code: string;
  name: string;
  uom: string;
  qtySent: number | null;
  qtyGood: number | null;
  qtyDamaged: number | null;
  qtyMissing: number | null;
};

export type LinenDetail = {
  id: string;
  propertyId: string;
  docNo: string;
  businessDate: string;
  laundryName: string;
  note: string | null;
  status: LinenStatus;
  sentAt: string;
  sentByName: string | null;
  receivedAt: string | null;
  receivedByName: string | null;
  lossPct: number | null;
  cancelReason: string | null;
  mineSent: boolean;
  lines: LinenLine[];
};

export type LinenSummaryRow = {
  itemId: string;
  code: string;
  name: string;
  uom: string;
  sent: number;
  good: number;
  damaged: number;
  missing: number;
  lossPct: number | null;
};

export type LinenResult<T> = { ok: true; data: T } | { ok: false; error: string };
