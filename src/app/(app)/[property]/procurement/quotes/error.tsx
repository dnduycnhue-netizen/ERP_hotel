"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/common/error-state";
import { vi } from "@/i18n/vi";

/**
 * Lỗi trang báo giá (Q293). Production che `error.message` bằng câu tiếng Anh
 * chung nên LUÔN hiện chuỗi `vi.dailyQuote.error` (bài học Q291).
 */
export default function DailyQuotesError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Daily quotes failed to render.", error);
  }, [error]);

  return <ErrorState description={vi.dailyQuote.error} onRetry={reset} />;
}
