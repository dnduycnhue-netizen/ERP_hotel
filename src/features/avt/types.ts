/** AvT hằng ngày (Q334): kiểu dùng chung server/client. */

export type AvtRow = {
  source: "keyitem" | "spirit";
  session_id: string;
  warehouse_name: string;
  item_id: string;
  item_code: string;
  item_name: string;
  uom: string;
  variance: number;
  theoretical: number | null;
  actual: number | null;
  over_threshold: boolean;
  unit_cost: number | null;
  value: number | null;
  reason_code: string | null;
};

export type AvtDaily = {
  date: string;
  rows: AvtRow[];
  totals: {
    loss_value: number;
    gain_value: number;
    net_value: number;
    over_count: number;
    unknown_cost_count: number;
    lines: number;
  };
};

export type AvtTrendDay = {
  date: string;
  loss_value: number;
  gain_value: number;
  net_value: number;
  over_count: number;
  lines: number;
};

export type AvtResult<T> = { ok: true; data: T } | { ok: false; error: string };
