/** Đồ vải: mức par và kiểm đếm tồn (Q331): kiểu dùng chung server/client. */

export type LinenStockRow = {
  item_id: string;
  code: string;
  name: string;
  uom: string;
  par_qty: number | null;
  last_qty: number | null;
  last_date: string | null;
  prev_qty: number | null;
  prev_date: string | null;
  shortfall: number | null;
  change: number | null;
  reported_missing: number | null;
  reported_damaged: number | null;
  unexplained: number | null;
  status: "ok" | "below_par" | "no_par" | "no_count";
};

export type LinenStockReport = {
  last_count_date: string | null;
  last_count_id: string | null;
  last_count_by: string | null;
  /** Ghi chú của lần đếm gần nhất (Q344); null khi không có. */
  last_count_note: string | null;
  can_void: boolean;
  items: LinenStockRow[];
};

export type LinenParItem = {
  item_id: string;
  code: string;
  name: string;
  uom: string;
  par_qty: number | null;
};

export type LinenParList = { editable: boolean; items: LinenParItem[] };

export type LinenCountForm = {
  done_today: boolean;
  items: { item_id: string; code: string; name: string; uom: string }[];
};

export type LinenStockResult<T> = { ok: true; data: T } | { ok: false; error: string };
