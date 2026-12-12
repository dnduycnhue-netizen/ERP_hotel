/** So sánh chéo các khách sạn (Q342): kiểu dùng chung server/client. Hợp đồng với RPC `chain_compare`. */

export type ChainCompareRow = {
  property_id: string;
  code: string;
  name: string;
  rooms_available: number;
  rooms_sold: number;
  occupancy_pct: number | null;
  fnb_revenue: number;
  fnb_cost: number;
  fnb_cost_pct: number | null;
  fnb_est_actual_pct: number | null;
  avt_net: number;
  fnb_unknown_lines: number;
  purchase: number;
  waste: number;
  waste_pct_of_fnb: number | null;
  purchase_per_room_sold: number | null;
  red_alerts_unacked: number;
};

export type ChainCompareTotals = Omit<
  ChainCompareRow,
  "property_id" | "code" | "name" | "avt_net" | "fnb_unknown_lines"
> & { properties: number };

export type ChainCompareReport = {
  from: string;
  to: string;
  rows: ChainCompareRow[];
  totals: ChainCompareTotals;
};

export type ChainCompareResult<T> = { ok: true; data: T } | { ok: false; error: string };

/** Đối chiếu giá nhập giữa các khách sạn (Q375): hợp đồng với RPC `price_compare`. */
export type PriceCompareReport = {
  from: string;
  to: string;
  properties: Array<{ id: string; code: string; name: string }>;
  rows: Array<{
    item_id: string;
    code: string;
    name: string;
    uom: string;
    n_properties: number;
    min_price: number;
    max_price: number;
    spread_pct: number | null;
    cheapest_property_id: string;
    cells: Array<{ property_id: string; avg_price: number; qty_total: number; receipts: number }>;
  }>;
};
