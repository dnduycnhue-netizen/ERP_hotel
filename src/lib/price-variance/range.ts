/**
 * Biến động giá nhập (Q335/W2-A): hàm thuần chọn khoảng ngày xem báo cáo.
 * Không gọi Supabase, không đọc giờ hệ thống — ngày hiện tại do trang
 * truyền vào (giờ Asia/Ho_Chi_Minh) để test được.
 */

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_SPAN_DAYS = 365;

/** Ngày YYYY-MM-DD hợp lệ theo lịch (không tin Date tự cuộn, vd 2026-02-30). */
export function isValidIsoDate(value: string | undefined): boolean {
  if (!value || !DATE_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function spanDays(from: string, to: string): number {
  const start = new Date(`${from}T00:00:00Z`).getTime();
  const end = new Date(`${to}T00:00:00Z`).getTime();
  return Math.round((end - start) / 86400000);
}

/**
 * Khoảng ngày xem báo cáo từ tham số URL.
 * Hợp lệ: cả hai ngày đúng lịch, Từ <= Đến, độ dài <= 365 ngày — dùng
 * đúng tham số. Ngược lại dùng mặc định 30 ngày gần nhất (từ `today` lùi
 * 29 ngày tới `today`).
 */
export function resolvePriceVarianceRange(
  fromParam: string | undefined,
  toParam: string | undefined,
  today: string,
): { from: string; to: string } {
  const fallback = { from: addDays(today, -29), to: today };
  if (!isValidIsoDate(fromParam) || !isValidIsoDate(toParam)) return fallback;
  const from = fromParam as string;
  const to = toParam as string;
  if (from > to) return fallback;
  if (spanDays(from, to) > MAX_SPAN_DAYS) return fallback;
  return { from, to };
}
