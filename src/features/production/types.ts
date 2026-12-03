/** Sản xuất lô bán thành phẩm (Q341): kiểu dùng chung server/client. */

export type ProductionResult<T> = { ok: true; data: T } | { ok: false; error: string };

export type ProductionItem = { item_id: string; code: string; name: string; uom: string };

export type ProductionStatus = "submitted" | "posted" | "rejected" | "reversed";

export type ProductionListRow = {
  id: string;
  doc_no: string;
  business_date: string;
  status: ProductionStatus;
  output_item_id: string;
  output_name: string;
  uom: string;
  output_qty: number;
  input_value: number | null;
  output_unit_cost: number | null;
  warehouse_name: string;
  created_by_name: string | null;
};

export type ProductionList = {
  can_see_all: boolean;
  can_approve: boolean;
  can_record: boolean;
  docs: ProductionListRow[];
};

export type ProductionDetail = {
  can_approve: boolean;
  can_see_std: boolean;
  doc: {
    id: string;
    doc_no: string;
    business_date: string;
    status: ProductionStatus;
    output_name: string;
    uom: string;
    output_qty: number;
    input_value: number | null;
    output_unit_cost: number | null;
    expected_value: number | null;
    tolerance_pct: number | null;
    note: string | null;
    decision_note: string | null;
    created_by_name: string | null;
    warehouse_name: string;
  };
  lines: {
    item_id: string;
    name: string;
    uom: string;
    qty: number;
    unit_cost: number | null;
    std_qty_per_unit: number | null;
    expected_qty: number | null;
    variance_qty: number | null;
  }[];
};

export type ProductionStandardOutput = {
  output_item_id: string;
  output_code: string;
  output_name: string;
  uom: string;
  tolerance_pct: number;
  inputs: { input_item_id: string; code: string; name: string; uom: string; qty_per_unit: number }[];
};

export type ProductionReportRow = {
  output_item_id: string;
  output_name: string;
  uom: string;
  docs: number;
  output_qty: number;
  input_value: number;
  actual_unit_cost: number;
  std_unit_cost: number | null;
  gap_pct: number | null;
};
