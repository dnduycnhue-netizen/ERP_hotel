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
