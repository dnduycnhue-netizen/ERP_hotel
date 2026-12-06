/** Đề xuất nhu cầu vật tư (Q351): kiểu dùng chung server/client. Hợp đồng với RPC `mrp_plan`. */

export type MrpItem = {
  item_id: string;
  code: string;
  name: string;
  uom: string;
  need: number;
  safety: number;
  on_hand: number;
  expired: number;
  incoming: number;
  shortfall: number;
  price: number | null;
  est_value: number | null;
};

export type MrpPlan = {
  from: string;
  to: string;
  days: number;
  safety_pct: number;
  history_days: number;
  items: MrpItem[];
  recipes: Array<{ recipe_code: string; recipe_name: string; banquet: number; buffet: number; sales: number; total: number }>;
  recipes_without_version: Array<{ recipe_code: string; recipe_name: string; portions: number }>;
  unconvertible: Array<{ item_code: string; item_name: string; uom: string }>;
  tentative_banquets: number;
  est_shortfall_value: number;
  unpriced_short_items: number;
};

export type MrpResult<T> = { ok: true; data: T } | { ok: false; error: string };
