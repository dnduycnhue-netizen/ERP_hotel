/** Giặt nội bộ (Q349): kiểu dùng chung server/client. Hợp đồng với RPC `laundry_*`. */

export type LaundryLoadType = "room_linen" | "fnb_linen" | "spa_pool" | "uniform" | "other";
export const LAUNDRY_LOAD_TYPES: LaundryLoadType[] = ["room_linen", "fnb_linen", "spa_pool", "uniform", "other"];

export type LaundryRow = {
  id: string;
  business_date: string;
  load_type: LaundryLoadType;
  weight_kg: number;
  cycles: number;
  chemical_cost: number;
  energy_cost: number;
  note: string | null;
  status: "active" | "voided";
  void_reason: string | null;
  created_by: string;
  created_by_name: string | null;
  created_at: string;
};

export type LaundryList = {
  can_record: boolean;
  can_see_all: boolean;
  can_void_any: boolean;
  me: string | null;
  rows: LaundryRow[];
};

export type LaundryReport = {
  from: string;
  to: string;
  by_type: Array<{
    load_type: LaundryLoadType;
    runs: number;
    weight_kg: number;
    cycles: number;
    cost: number;
    cost_per_kg: number | null;
    share_pct: number | null;
  }>;
  by_day: Array<{ business_date: string; weight_kg: number; cost: number }>;
  totals: {
    weight_kg: number;
    cycles: number;
    chemical_cost: number;
    energy_cost: number;
    cost: number;
    rooms_sold: number;
    cost_per_kg: number | null;
    kg_per_room_sold: number | null;
    cost_per_room_sold: number | null;
    prev_weight_kg: number;
    prev_cost: number;
    prev_cost_per_kg: number | null;
    external_price_per_kg: number | null;
    external_cost: number | null;
    saving_vs_external: number | null;
  };
};

export type LaundryResult<T> = { ok: true; data: T } | { ok: false; error: string };
