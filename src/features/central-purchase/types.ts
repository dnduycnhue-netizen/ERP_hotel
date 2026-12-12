/** Thu mua tập trung (Q361): kiểu dùng chung server/client. Hợp đồng với RPC `central_pending`, `central_po_create`. */

export type CentralLine = {
  pr_line_id: string;
  property_id: string;
  property_name: string;
  pr_id: string;
  pr_doc_no: string;
  need_date: string | null;
  item_id: string;
  code: string;
  name: string;
  uom: string;
  remaining: number;
  reason: string | null;
};

export type CentralOrder = { property_id: string; property_name: string; id: string; doc_no: string; lines: number; tier_lines?: number };

export type CentralResult<T> = { ok: true; data: T } | { ok: false; error: string };
