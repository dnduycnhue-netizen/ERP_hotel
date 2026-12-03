/** Flash cost F&B (Q337): kiểu dùng chung server/client. Hợp đồng với RPC `fnb_flash`. */

export type FlashBucket = {
  revenue: number;
  cost: number;
  unknown_lines: number;
  /** % giá vốn trên doanh thu của các dòng đã biết giá vốn; null khi chưa có dòng nào. */
  cost_pct: number | null;
};

export type FlashPeriod = FlashBucket & {
  /** Hao hụt/thừa ròng từ AvT (Key Items + cân rượu) quy ra tiền. */
  avt_net: number;
  /** Giá vốn ước tính thực tế = giá vốn lý thuyết + AvT ròng. */
  est_actual_cost: number;
  est_actual_pct: number | null;
  by_source: Partial<Record<"manual" | "buffet" | "banquet", FlashBucket>>;
  by_group: Array<FlashBucket & { group_name: string }>;
};

export type FlashReport = {
  date: string;
  month_from: string;
  day: FlashPeriod;
  mtd: FlashPeriod;
};

export type FlashResult<T> = { ok: true; data: T } | { ok: false; error: string };
