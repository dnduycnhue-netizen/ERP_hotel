/**
 * Hợp đồng dữ liệu tặng món (comp, Q314) — đặc tả docs/modules/M06c-comps.md.
 * Khớp jsonb của RPC `comp_list`; giá trị tiền do Postgres tính, JS chỉ hiển thị.
 */

export const COMP_REASONS = [
  "guest_complaint",
  "vip",
  "tasting",
  "staff_meal",
  "marketing",
  "other",
] as const;
export type CompReason = (typeof COMP_REASONS)[number];

export type CompStatus = "pending" | "approved" | "rejected" | "cancelled";

export const COMP_NOTE_MIN_OTHER = 5;
export const COMP_REJECT_NOTE_MIN = 5;

export type CompRow = {
  id: string;
  businessDate: string;
  recipeName: string;
  qty: number;
  reasonCode: CompReason;
  note: string | null;
  status: CompStatus;
  valueAmount: number;
  requestedByName: string | null;
  decidedByName: string | null;
  decisionNote: string | null;
  /** Do chính người đang xem ghi (hiện nút Hủy khi còn chờ duyệt). */
  mine: boolean;
};

export type CompTotals = {
  pending: number;
  approved: number;
  rejected: number;
  cancelled: number;
  approvedValue: number;
};

export type CompList = { totals: CompTotals; comps: CompRow[] };

export type CompRecipeOption = { id: string; name: string };

export type CompResult<T> = { ok: true; data: T } | { ok: false; error: string };
