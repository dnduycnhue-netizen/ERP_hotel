/**
 * Hợp đồng dữ liệu của báo giá hằng ngày (Q293) — đặc tả: docs/modules/M03c-daily-quotes.md.
 * Khớp jsonb của RPC `quote_compare` / `quote_form_options` (camelCase do queries.ts chuyển từ
 * snake_case). Giá/phần trăm đã tính trong Postgres; phía JS chỉ hiển thị (AGENTS.md quy tắc 7).
 * Không đổi tên trường khi chưa báo bên còn lại (DB ↔ giao diện làm song song).
 */

export type QuoteStatus = "open" | "selected" | "withdrawn";

/** Số NCC khác nhau tối thiểu để chọn báo giá mà không cần lý do ngoại lệ. */
export const QUOTE_MIN_SUPPLIERS = 3;
/** Độ dài tối thiểu của lý do chọn ngoại lệ / lý do rút báo giá (ký tự). */
export const QUOTE_SELECT_REASON_MIN = 10;
export const QUOTE_WITHDRAW_REASON_MIN = 5;
export const QUOTE_NOTE_MAX = 500;

/** Một báo giá của một NCC cho một mặt hàng trong ngày. */
export type QuoteEntry = {
  quoteId: string;
  supplierId: string;
  supplierCode: string;
  supplierName: string;
  /** Giá theo đơn vị tồn kho của mặt hàng (`uom` ở khối mặt hàng). */
  unitPrice: number;
  status: QuoteStatus;
  note: string | null;
  enteredByName: string | null;
  /** Do người đang xem nhập (UI ẩn nút Chọn: tách biệt nhiệm vụ SOD_QUOTE_SELECT). */
  isMine: boolean;
  /** Giá thấp nhất trong các báo giá còn hiệu lực của mặt hàng. */
  isLowest: boolean;
  selectedByName: string | null;
  /** Lý do chọn ngoại lệ (khi chọn lúc chưa đủ 3 NCC). */
  selectReason: string | null;
};

/** Khối so sánh của một mặt hàng (chỉ tính báo giá `open`/`selected`). */
export type QuoteItemCompare = {
  itemId: string;
  itemCode: string;
  itemName: string;
  uom: string;
  /** Số NCC khác nhau có báo giá còn hiệu lực. */
  distinctSuppliers: number;
  minPrice: number | null;
  maxPrice: number | null;
  avgPrice: number | null;
  /** (cao − thấp) / thấp × 100; `null` khi chưa có hoặc chỉ một giá. */
  spreadPct: number | null;
  /** `distinctSuppliers >= QUOTE_MIN_SUPPLIERS`. */
  canSelectWithoutReason: boolean;
  hasSelected: boolean;
  /** Gồm cả báo giá đã rút (status `withdrawn`) để xem lịch sử trong ngày. */
  quotes: QuoteEntry[];
};

export type QuoteCompare = {
  propertyId: string;
  /** `yyyy-mm-dd` (giờ VN). */
  date: string;
  /** Chỉ hôm nay mới nhập/chọn/rút được; ngày cũ chỉ xem. */
  isToday: boolean;
  items: QuoteItemCompare[];
};

export type QuoteSupplierOption = { id: string; code: string; name: string };
export type QuoteItemOption = {
  id: string;
  code: string;
  name: string;
  uom: string;
};
export type QuoteFormOptions = {
  suppliers: QuoteSupplierOption[];
  items: QuoteItemOption[];
};

/** Kết quả đọc: `error` đã là câu tiếng Việt. */
export type QuoteResult<T> =
  { ok: true; data: T } | { ok: false; error: string };

/** Kết quả ghi (Server Action): `error` đã là câu tiếng Việt. */
export type QuoteActionResult =
  | { ok: true; id: string; message: string }
  | { ok: false; error: string };
