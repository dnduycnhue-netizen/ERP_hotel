/** Biên bản pha lóc / chuẩn yield (Q339): kiểu dùng chung server/client. */

export type BreakdownResult<T> = { ok: true; data: T } | { ok: false; error: string };

export type BreakdownItem = { item_id: string; code: string; name: string; uom: string };

export type BreakdownStatus = "submitted" | "posted" | "rejected" | "reversed";

export type BreakdownListRow = {
  id: string;
  doc_no: string;
  business_date: string;
  status: BreakdownStatus;
  raw_item_id: string;
  raw_name: string;
  uom: string;
  raw_qty: number;
  output_qty: number;
  loss_qty: number;
  loss_pct: number;
  warehouse_name: string;
  created_by_name: string | null;
};

export type BreakdownList = {
  can_see_all: boolean;
  can_approve: boolean;
  can_record: boolean;
  docs: BreakdownListRow[];
};

export type BreakdownDetail = {
  can_approve: boolean;
  can_see_std: boolean;
  doc: {
    id: string;
    doc_no: string;
    business_date: string;
    status: BreakdownStatus;
    raw_name: string;
    uom: string;
    raw_qty: number;
    output_qty: number;
    loss_qty: number;
    actual_pct: number;
    std_pct: number | null;
    tolerance_pct: number | null;
    note: string | null;
    decision_note: string | null;
    created_by: string | null;
    created_by_name: string | null;
    warehouse_name: string;
  };
  lines: {
    item_id: string;
    name: string;
    qty: number;
    unit_cost: number | null;
    pct: number;
    std_pct: number | null;
    expected_qty: number | null;
    variance_qty: number | null;
  }[];
};

export type BreakdownStandardRaw = {
  raw_item_id: string;
  raw_code: string;
  raw_name: string;
  uom: string;
  tolerance_pct: number;
  total_yield_pct: number;
  outputs: { output_item_id: string; code: string; name: string; yield_pct: number }[];
};

export type BreakdownReportRow = {
  raw_item_id: string;
  raw_name: string;
  uom: string;
  docs: number;
  raw_qty: number;
  output_qty: number;
  loss_qty: number;
  actual_pct: number;
  std_pct: number | null;
  gap_pct: number | null;
  loss_value: number;
};
