/** Biến động giá nhập (Q335): kiểu dùng chung server/client. Hợp đồng với RPC `price_variance`. */

export type PriceVarianceRow = {
  item_id: string;
  code: string;
  name: string;
  uom: string;
  receipts: number;
  qty_total: number;
  first_price: number;
  last_price: number;
  last_date: string;
  avg_price: number;
  min_price: number;
  max_price: number;
  /** % thay đổi giá cuối so với giá đầu kỳ; null khi chỉ có 1 lần nhập. */
  change_pct: number | null;
  prev_avg_price: number | null;
  /** % giá bình quân kỳ này so với kỳ liền trước cùng độ dài; null khi kỳ trước không có nhập. */
  vs_prev_pct: number | null;
  ceiling_price: number | null;
  over_ceiling: boolean;
};

export type PriceVarianceReport = {
  from: string;
  to: string;
  prev_from: string;
  prev_to: string;
  rows: PriceVarianceRow[];
};

export type PriceVarianceResult<T> = { ok: true; data: T } | { ok: false; error: string };
