/** FEFO + hàng sắp hết hạn (Q326): kiểu dùng chung server/client. */

export type ExpiryRow = {
  warehouse_id: string;
  warehouse_name: string;
  item_id: string;
  item_code: string;
  item_name: string;
  uom: string;
  lot_id: string;
  lot_no: string;
  expiry_date: string;
  days_left: number;
  qty: number;
  status: "expired" | "near";
  is_next: boolean;
};

export type ExpiryReport = {
  days: number;
  today: string;
  expired_count: number;
  near_count: number;
  rows: ExpiryRow[];
};

export type FefoLine = {
  lot_id: string;
  lot_no: string;
  expiry_date: string | null;
  days_left: number | null;
  qty_available: number;
  qty_take: number;
};

export type FefoSuggestion = {
  requested: number;
  suggested: number;
  shortage: number;
  expired_qty: number;
  unlotted_qty: number;
  lines: FefoLine[];
};

export type ExpiryResult<T> = { ok: true; data: T } | { ok: false; error: string };

export const EXPIRY_DAY_OPTIONS = [7, 14, 30, 60, 90] as const;
