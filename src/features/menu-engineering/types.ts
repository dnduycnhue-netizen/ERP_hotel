/** Menu Engineering (Q336): kiểu dùng chung server/client. Hợp đồng với RPC `menu_engineering`. */

export type MenuClass = "star" | "plowhorse" | "puzzle" | "dog" | "unknown";

export type MenuEngRow = {
  recipe_id: string;
  code: string;
  name: string;
  group_name: string | null;
  qty: number;
  revenue: number;
  avg_price: number | null;
  /** Giá vốn/phần; null khi chưa có công thức hoặc giá. */
  unit_cost: number | null;
  /** Lãi gộp/phần = giá bán bình quân − giá vốn. */
  cm: number | null;
  margin_total: number | null;
  share_pct: number | null;
  class: MenuClass;
};

export type MenuEngReport = {
  from: string;
  to: string;
  dishes: number;
  qty_total: number;
  /** Ngưỡng phổ biến (%): món có tỷ lệ bán ≥ ngưỡng là "bán chạy". */
  pop_threshold_pct: number | null;
  /** Ngưỡng lãi/phần: món có lãi/phần ≥ ngưỡng là "lãi cao". */
  cm_threshold: number | null;
  rows: MenuEngRow[];
};

export type MenuEngResult<T> = { ok: true; data: T } | { ok: false; error: string };
