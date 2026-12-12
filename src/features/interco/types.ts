/** Điều chuyển hàng giữa khách sạn / pháp nhân (Q359): kiểu dùng chung server/client. Hợp đồng với RPC `interco_*`. */

export type IntercoStatus =
  | "draft"
  | "pending_approval"
  | "approved"
  | "in_transit"
  | "received"
  | "short_pending"
  | "closed_short"
  | "cancelled";

export type IntercoListRow = {
  id: string;
  doc_no: string;
  status: IntercoStatus;
  business_date: string;
  from_property: string;
  to_property: string;
  lines: number;
  created_by_name: string | null;
};

export type IntercoList = { direction: "out" | "in"; rows: IntercoListRow[] };

export type IntercoLine = {
  id: string;
  item_id: string;
  code: string;
  name: string;
  uom: string;
  lot_no: string | null;
  expiry_date: string | null;
  qty_stock: number | null;
  sent_qty: number | null;
  unit_cost: number | null;
  unit_price: number | null;
  received_qty: number | null;
};

export type IntercoDetail = {
  transfer: {
    id: string;
    doc_no: string;
    status: IntercoStatus;
    business_date: string;
    from_property_id: string;
    to_property_id: string;
    from_property: string;
    to_property: string;
    from_warehouse: string;
    to_warehouse: string;
    /** Phụ trội (%) đã chốt lúc gửi duyệt; null với phía nhận chưa nhận xong. */
    markup_pct?: number | null;
    note: string | null;
    reject_reason: string | null;
    cancel_reason: string | null;
    close_reason: string | null;
    created_by: string;
    created_by_name: string | null;
  };
  can_send: boolean;
  can_approve: boolean;
  can_close: boolean;
  can_receive: boolean;
  /** Phía nhận thuần: không thấy số lượng gửi, giá vốn, giá chuyển cho đến khi nhận xong. */
  blind: boolean;
  lines: IntercoLine[];
};

export type IntercoDestination = {
  property_id: string;
  name: string;
  code: string;
  warehouses: Array<{ id: string; name: string }>;
};

export type IntercoStockItem = {
  item_id: string;
  code: string;
  name: string;
  uom: string;
  track_lot: boolean;
  qty: number;
  lots: Array<{ lot_id: string; lot_no: string; expiry_date: string | null; qty: number }>;
};

export type IntercoMarginReport = {
  from: string;
  to: string;
  pairs: Array<{
    counterparty_entity_id: string;
    counterparty: string;
    revenue: number;
    cost: number;
    margin: number;
    margin_pct: number | null;
  }>;
  docs: Array<{
    transfer_id: string;
    doc_no: string;
    received_date: string;
    counterparty: string;
    markup_pct: number;
    revenue: number;
    cost: number;
    margin: number;
  }>;
};

export type IntercoLedgerReport = {
  from: string;
  to: string;
  pairs: Array<{
    counterparty_entity_id: string;
    counterparty: string;
    receivable: number;
    payable: number;
    collected: number;
    paid: number;
    outstanding_receivable: number;
    outstanding_payable: number;
    net: number;
  }>;
  docs: Array<{
    transfer_id: string;
    doc_no: string;
    direction: "receivable" | "payable" | "paid" | "collected";
    amount: number;
    entry_date: string;
    due_date: string;
    counterparty: string;
  }>;
};

export type IntercoSettleList = {
  can_settle: boolean;
  me: string | null;
  outstanding_payable: Array<{ counterparty_entity_id: string; counterparty: string; amount: number }>;
  rows: Array<{
    id: string;
    amount: number;
    paid_date: string;
    reference: string;
    note: string | null;
    status: "pending" | "confirmed" | "rejected";
    reject_reason: string | null;
    role: "payer" | "payee";
    counterparty: string;
    created_by: string;
    created_by_name: string | null;
  }>;
};

export type IntercoResult<T> = { ok: true; data: T } | { ok: false; error: string };
