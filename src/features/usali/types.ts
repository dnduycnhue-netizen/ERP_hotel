/** Chi phí theo bộ phận USALI (Q346): kiểu dùng chung server/client. Hợp đồng với RPC `usali_report`. */

export type UsaliCategory = { name: string; total_cost: number };

export type UsaliRow = {
  /** Bộ phận USALI của trung tâm chi phí; chuỗi rỗng = chưa gán bộ phận. */
  department: string;
  total_cost: number;
  share_pct: number | null;
  prev_cost: number;
  change_pct: number | null;
  cpor: number | null;
  allocated_out: number;
  allocated_in: number;
  after_cost: number;
  after_cpor: number | null;
  categories: UsaliCategory[];
};

export type UsaliReport = {
  month: string;
  prev_month: string;
  rooms_sold: number;
  prev_rooms_sold: number;
  has_allocation: boolean;
  rows: UsaliRow[];
  totals: { total_cost: number; prev_cost: number; change_pct: number | null; cpor: number | null };
};

export type UsaliResult<T> = { ok: true; data: T } | { ok: false; error: string };

export type UsaliAllocationSource = {
  source_department: string;
  targets: Array<{ target_department: string; pct: number }>;
};

export type UsaliAllocationList = {
  editable: boolean;
  departments: string[];
  sources: UsaliAllocationSource[];
};
