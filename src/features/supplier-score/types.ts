/**
 * Hợp đồng dữ liệu của scorecard NCC (Q290) — đặc tả: docs/modules/M03b-supplier-scorecard.md.
 * Kiểu này khớp jsonb trả về của RPC `supplier_scorecard_list` / `supplier_scorecard_detail`
 * (camelCase do tầng queries.ts chuyển từ snake_case của RPC). Mọi con số phần trăm đã
 * tính trong Postgres; phía JS chỉ hiển thị, không tính lại (AGENTS.md quy tắc 7).
 * Không đổi tên trường khi chưa báo bên còn lại (DB ↔ giao diện làm song song).
 */

export type SupplierScoreGrade = "A" | "B" | "C" | "D";

/** NCC cần tối thiểu bấy nhiêu lần giao trong kỳ mới có điểm tổng. */
export const SUPPLIER_SCORE_MIN_DELIVERIES = 3;

/** Kỳ chọn được trên giao diện (ngày). RPC chấp nhận 1–366. */
export const SUPPLIER_SCORE_PERIODS = [30, 60, 90, 180] as const;
export type SupplierScorePeriod = (typeof SUPPLIER_SCORE_PERIODS)[number];
export const SUPPLIER_SCORE_DEFAULT_PERIOD: SupplierScorePeriod = 90;

/** Trọng số hiển thị ở phần ghi chú cách tính (nguồn sự thật nằm trong RPC). */
export const SUPPLIER_SCORE_WEIGHTS = {
  onTime: 30,
  fullQty: 25,
  quality: 30,
  price: 15,
} as const;

/** Một dòng bảng điểm. Tỷ lệ 0–100 (1 chữ số thập phân); `null` = không có dữ liệu. */
export type SupplierScoreRow = {
  supplierId: string;
  supplierCode: string;
  supplierName: string;
  /** Số phiếu nhận hàng đã ghi sổ trong kỳ. */
  deliveries: number;
  onTimePct: number | null;
  fullQtyPct: number | null;
  qualityPct: number | null;
  pricePct: number | null;
  /** `null` khi `deliveries` < SUPPLIER_SCORE_MIN_DELIVERIES (chưa đủ dữ liệu). */
  score: number | null;
  grade: SupplierScoreGrade | null;
};

export type SupplierScoreList = {
  propertyId: string;
  days: number;
  rows: SupplierScoreRow[];
};

/** Một PO trong màn chi tiết NCC. Ngày dạng `yyyy-mm-dd` (giờ VN). */
export type SupplierScoreOrder = {
  poId: string;
  poDocNo: string;
  orderDate: string;
  expectedDate: string | null;
  /** Ngày nhận gần nhất (phiếu đã ghi sổ); `null` nếu chưa nhận. */
  lastReceivedDate: string | null;
  /** `null` khi PO không có expected_date hoặc chưa nhận. */
  onTime: boolean | null;
  fullQtyPct: number | null;
  /** Phần trăm giá trị hàng lỗi (từ chối + trả) trên giá trị nhận; `null` nếu chưa nhận. */
  lossPct: number | null;
  /** Số dòng vượt giá trần / số dòng có giá trần. */
  overCeilingLines: number;
  ceilingLines: number;
};

export type SupplierScoreDetail = {
  propertyId: string;
  days: number;
  summary: SupplierScoreRow;
  orders: SupplierScoreOrder[];
};

/** Kết quả đọc: UI phân nhánh theo `ok`; `error` đã là câu tiếng Việt. */
export type SupplierScoreResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };
