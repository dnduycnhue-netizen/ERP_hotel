"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/shell/page-header";
import { vi } from "@/i18n/vi";
import { useCan } from "@/lib/permissions/permissions-provider";
import type {
  QuoteCompare,
  QuoteFormOptions,
} from "@/features/daily-quote/types";
import { DailyQuoteForm } from "./daily-quote-form";
import { DailyQuoteItem } from "./daily-quote-item";

/**
 * `yyyy-mm-dd` → `dd/mm/yyyy` bằng cắt chuỗi (không qua `new Date()` —
 * bài học Q291: ngày qua `Date` lệch múi giờ trên production).
 */
export function formatDisplayDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

/**
 * Trang so sánh báo giá hằng ngày — Client Component (chứa ô chọn ngày, nút
 * nhập, hộp thoại lý do). Dữ liệu chỉ hiển thị, không tính lại (quy tắc 7).
 */
export function DailyQuoteList({
  propertyId,
  today,
  compare,
  options,
  optionsError,
}: {
  propertyId: string;
  /** Hôm nay (yyyy-mm-dd, giờ VN): ô chọn ngày không cho chọn ngày tương lai (N-02). */
  today: string;
  compare: QuoteCompare;
  options: QuoteFormOptions | null;
  optionsError: string | null;
}) {
  const router = useRouter();
  const canEnter = useCan("quote.enter");
  const canSelect = useCan("quote.select");
  const [showForm, setShowForm] = useState(false);

  // Cặp (NCC, mặt hàng) đã có báo giá còn hiệu lực hôm nay → form hiện
  // `updateHint` (lưu = cập nhật giá).
  const existingPairs = new Set<string>();
  for (const item of compare.items) {
    for (const q of item.quotes) {
      if (q.status !== "withdrawn") {
        existingPairs.add(`${q.supplierId}:${item.itemId}`);
      }
    }
  }

  const goToDate = (value: string) => {
    router.push(
      value
        ? `/${propertyId}/procurement/quotes?date=${value}`
        : `/${propertyId}/procurement/quotes`,
    );
  };

  return (
    <div>
      <PageHeader
        title={vi.dailyQuote.title}
        description={vi.dailyQuote.description}
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label htmlFor="quote-date" className="text-sm font-medium">
          {vi.dailyQuote.dateLabel}
        </label>
        <input
          id="quote-date"
          type="date"
          value={compare.date}
          max={today}
          onChange={(e) => goToDate(e.target.value)}
          className="rounded-md border px-2 py-1.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        />
        <span className="text-sm text-muted-foreground">
          {formatDisplayDate(compare.date)}
        </span>
        {compare.isToday ? (
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">
            {vi.dailyQuote.todayBadge}
          </span>
        ) : (
          <>
            <span className="text-sm text-muted-foreground">
              {vi.dailyQuote.pastDayNote}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => goToDate("")}
            >
              {vi.dailyQuote.todayBadge}
            </Button>
          </>
        )}
        {canEnter && compare.isToday && (
          <Button
            type="button"
            size="sm"
            className="ml-auto"
            onClick={() => setShowForm((v) => !v)}
          >
            {vi.dailyQuote.add}
          </Button>
        )}
      </div>

      {showForm && canEnter && compare.isToday && (
        <DailyQuoteForm
          propertyId={propertyId}
          options={options}
          optionsError={optionsError}
          existingPairs={existingPairs}
          onClose={() => setShowForm(false)}
        />
      )}

      {compare.items.length === 0 ? (
        <EmptyState title={vi.dailyQuote.empty} />
      ) : (
        <div className="space-y-6">
          {compare.items.map((item) => (
            <DailyQuoteItem
              key={item.itemId}
              propertyId={propertyId}
              item={item}
              isToday={compare.isToday}
              canEnter={canEnter}
              canSelect={canSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
}
