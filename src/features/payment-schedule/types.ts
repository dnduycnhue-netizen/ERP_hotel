/**
 * Hợp đồng dữ liệu lịch thanh toán (Q318) — đặc tả docs/modules/M09b-payment-schedule.md.
 * Khớp jsonb của RPC `payment_schedule`; số tiền đã tính trong Postgres, JS chỉ hiển thị.
 */

export type ScheduleSupplierLine = {
  supplierId: string;
  code: string;
  name: string;
  amount: number;
  earliestDue: string;
};

export type ScheduleBucket = {
  /** `overdue`, `w1`…`wN`, `later`. */
  key: string;
  from: string | null;
  to: string | null;
  total: number;
  suppliers: ScheduleSupplierLine[];
};

export type ScheduleSummary = {
  totalOpen: number;
  overdue: number;
  due7d: number;
  due30d: number;
  requested: number;
  unrequested: number;
  serviceForecast: number;
};

export type ScheduleRequest = {
  supplierId: string;
  code: string;
  name: string;
  status: "submitted" | "approved";
  total: number;
  dueDate: string | null;
  docNo: string;
};

export type ScheduleServiceItem = {
  dueDate: string;
  title: string;
  supplierName: string;
  amount: number;
  status: string;
};

export type PaymentSchedule = {
  asOf: string;
  weeks: number;
  summary: ScheduleSummary;
  buckets: ScheduleBucket[];
  requests: ScheduleRequest[];
  service: ScheduleServiceItem[];
};

export type ScheduleResult<T> = { ok: true; data: T } | { ok: false; error: string };
