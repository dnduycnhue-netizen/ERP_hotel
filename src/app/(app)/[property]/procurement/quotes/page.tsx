import {
  getQuoteCompare,
  getQuoteFormOptions,
} from "@/features/daily-quote/queries";
import { DailyQuoteList } from "@/components/procurement/daily-quote-list";

/** `yyyy-mm-dd`; sai định dạng → `undefined` (hôm nay). */
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseDate(value: string | string[] | undefined): string | undefined {
  if (typeof value !== "string") return undefined;
  const m = DATE_RE.exec(value);
  if (!m) return undefined;
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return undefined;
  return value;
}

/**
 * Trang so sánh báo giá hằng ngày (Q293). `getQuoteFormOptions` cần
 * `quote.enter` nên người chỉ có `quote.view` sẽ nhận lỗi ở đó — trang vẫn
 * hiển thị bảng so sánh, form nhập tự ẩn theo `useCan` (không ném lỗi).
 */
export default async function DailyQuotesPage({
  params,
  searchParams,
}: {
  params: Promise<{ property: string }>;
  searchParams: Promise<{ date?: string | string[] }>;
}) {
  const { property: propertyId } = await params;
  const sp = await searchParams;
  const date = parseDate(sp.date);

  const [compareRes, optionsRes] = await Promise.all([
    getQuoteCompare(propertyId, date),
    getQuoteFormOptions(propertyId),
  ]);
  if (!compareRes.ok) {
    throw new Error(compareRes.error);
  }

  return (
    <DailyQuoteList
      propertyId={propertyId}
      compare={compareRes.data}
      options={optionsRes.ok ? optionsRes.data : null}
      optionsError={optionsRes.ok ? null : optionsRes.error}
    />
  );
}
