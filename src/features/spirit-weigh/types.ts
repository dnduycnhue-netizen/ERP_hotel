/**
 * Hợp đồng dữ liệu cân rượu quầy bar (Q310) — đặc tả docs/modules/M06b-bar-spirit-weighing.md.
 * Khớp jsonb của các RPC `spirit_weigh_*`. Số ml/phần trăm đã tính trong Postgres; JS chỉ hiển thị.
 */

export type SpiritSessionStatus = "open" | "recount" | "submitted" | "voided";

export type SpiritItem = {
  id: string;
  code: string;
  name: string;
  bottleMl: number;
  tareG: number;
  densityGMl: number;
  sealedCount: number;
  openWeightsG: number[];
  hasLine: boolean;
  needsRecount: boolean;
};

export type SpiritToday = {
  session: { id: string; status: SpiritSessionStatus } | null;
  items: SpiritItem[];
};

export type SpiritWarehouse = { id: string; name: string };

export type SpiritReviewSession = {
  id: string;
  businessDate: string;
  status: SpiritSessionStatus;
  isBaseline: boolean;
  warehouseName: string;
  recountUsed: boolean;
  lines: number;
  overCount: number;
  submittedByName: string | null;
  submittedAt: string | null;
};

export type SpiritReviewLine = {
  itemId: string;
  itemCode: string;
  itemName: string;
  sealedCount: number;
  openWeightsG: number[];
  countedMl: number;
  firstCountedMl: number | null;
  openingMl: number | null;
  inMl: number | null;
  actualMl: number | null;
  theoreticalMl: number | null;
  varianceMl: number | null;
  variancePct: number | null;
  overThreshold: boolean;
  unconvertedLines: number;
};

export type SpiritReviewDetail = {
  session: {
    id: string;
    businessDate: string;
    status: SpiritSessionStatus;
    isBaseline: boolean;
    recountUsed: boolean;
    warehouseName: string;
    voidReason: string | null;
  };
  lines: SpiritReviewLine[];
};

export type SpiritResult<T> = { ok: true; data: T } | { ok: false; error: string };

/** Lý do hủy phiên tối thiểu (ký tự). */
export const SPIRIT_VOID_REASON_MIN = 5;
