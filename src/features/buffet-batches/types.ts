/** Buffet theo mẻ (Q325): kiểu dữ liệu dùng chung cho server và client. */

export type BuffetBatchLine = {
  recipe_id: string;
  recipe_name: string;
  planned_qty: number;
  cooked_portions: number;
  batch_count: number;
  leftover_portions: number | null;
  eaten_portions: number | null;
  unit_cost: number | null;
  cost_cooked: number | null;
  cost_waste: number | null;
  has_unknown_cost: boolean;
};

export type BuffetBatchEntry = {
  id: string;
  recipe_id: string;
  recipe_name: string;
  portions: number;
  note: string | null;
  status: "active" | "voided";
  void_reason: string | null;
  made_at: string;
};

export type BuffetBatchesSummary = {
  session_id: string;
  status: "planned" | "open" | "closed" | "cancelled";
  guest_count: number;
  lines: BuffetBatchLine[];
  batches: BuffetBatchEntry[];
  total_cooked_portions: number;
  total_leftover_portions: number;
  cost_cooked: number | null;
  cost_waste: number | null;
  has_unknown_cost: boolean;
  leftover_complete: boolean;
  waste_pct: number | null;
  cost_per_guest: number | null;
  revenue: number;
  foodcost_pct: number | null;
};

export type BuffetBatchResult<T> =
  { ok: true; data: T } | { ok: false; error: string };

export const BUFFET_VOID_REASON_MIN = 3;
