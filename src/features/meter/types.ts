/**
 * Hợp đồng dữ liệu chỉ số điện – nước (Q316) — đặc tả docs/modules/M10-utility-meters.md.
 * Khớp jsonb của RPC `meter_list` / `meter_usage`; tiêu thụ đã tính trong Postgres.
 */

export type MeterUtility = "electric" | "water" | "gas";
export type MeterSlot = "morning" | "evening";

export const METER_UTILITIES: readonly MeterUtility[] = ["electric", "water", "gas"];
export const METER_REASON_MIN = 5;

export type MeterRow = {
  id: string;
  code: string;
  name: string;
  utility: MeterUtility;
  unit: string;
  location: string | null;
  multiplier: number;
  active: boolean;
  last: {
    id: string;
    value: number;
    date: string;
    slot: MeterSlot;
    byName: string | null;
  } | null;
};

export type MeterUsageDay = {
  date: string;
  dayUsage: number | null;
  nightUsage: number | null;
  total: number | null;
  roomsSold: number | null;
  perRoom: number | null;
  nightAvg7: number | null;
  spike: boolean;
};

export type MeterUsage = {
  id: string;
  code: string;
  name: string;
  utility: MeterUtility;
  unit: string;
  days: MeterUsageDay[];
};

export type MeterResult<T> = { ok: true; data: T } | { ok: false; error: string };
