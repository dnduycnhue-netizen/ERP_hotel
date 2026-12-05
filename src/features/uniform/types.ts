/** Sổ cấp phát đồng phục (Q350): kiểu dùng chung server/client. Hợp đồng với RPC `uniform_*`. */

export type UniformStatus = "issued" | "returned" | "lost" | "voided";

export type UniformRow = {
  id: string;
  employee_code: string;
  employee_name: string;
  department: string | null;
  item_name: string;
  size: string | null;
  qty: number;
  unit_value: number;
  issued_date: string;
  status: UniformStatus;
  resolved_date: string | null;
  deduction_amount: number | null;
  resolve_note: string | null;
  note: string | null;
  created_by: string;
  created_by_name: string | null;
};

export type UniformList = {
  can_issue: boolean;
  can_see_all: boolean;
  can_manage: boolean;
  me: string | null;
  rows: UniformRow[];
};

export type UniformReport = {
  from: string;
  to: string;
  holding: Array<{
    employee_code: string;
    employee_name: string;
    department: string | null;
    qty: number;
    value: number;
    oldest_issued: string;
    days_held: number;
  }>;
  lost: Array<{
    employee_code: string;
    employee_name: string;
    item_name: string;
    qty: number;
    value: number;
    deduction_amount: number | null;
    resolved_date: string;
    resolve_note: string | null;
  }>;
  totals: {
    holding_qty: number;
    holding_value: number;
    holding_employees: number;
    lost_qty: number;
    lost_value: number;
    lost_deduction: number;
  };
};

export type UniformResult<T> = { ok: true; data: T } | { ok: false; error: string };
