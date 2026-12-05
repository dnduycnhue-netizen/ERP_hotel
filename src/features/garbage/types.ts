/** Nhật ký rác thải (Q348): kiểu dùng chung server/client. Hợp đồng với RPC `garbage_*`. */

export type GarbageCategory = "food" | "recyclable" | "general" | "hazardous" | "other";
export const GARBAGE_CATEGORIES: GarbageCategory[] = ["food", "recyclable", "general", "hazardous", "other"];

export type GarbageRow = {
  id: string;
  business_date: string;
  category: GarbageCategory;
  weight_kg: number;
  fee_amount: number;
  collector: string | null;
  note: string | null;
  status: "active" | "voided";
  void_reason: string | null;
  created_by: string;
  created_by_name: string | null;
  created_at: string;
};

export type GarbageList = {
  can_record: boolean;
  can_see_all: boolean;
  can_void_any: boolean;
  me: string | null;
  rows: GarbageRow[];
};

export type GarbageReport = {
  from: string;
  to: string;
  prev_from: string;
  prev_to: string;
  by_category: Array<{ category: GarbageCategory; entries: number; weight_kg: number; fee_amount: number; share_pct: number | null }>;
  by_day: Array<{ business_date: string; weight_kg: number }>;
  totals: {
    weight_kg: number;
    fee_amount: number;
    rooms_sold: number;
    kg_per_room_sold: number | null;
    fee_per_room_sold: number | null;
    prev_weight_kg: number;
    prev_fee_amount: number;
    prev_rooms_sold: number;
    weight_change_pct: number | null;
    prev_kg_per_room_sold: number | null;
  };
};

export type GarbageResult<T> = { ok: true; data: T } | { ok: false; error: string };
