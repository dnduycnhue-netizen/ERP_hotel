"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/common/error-state";
import { vi } from "@/i18n/vi";

/** Lỗi trang tồn đồ vải; production che `error.message` nên luôn hiện chuỗi tiếng Việt cố định. */
export default function LinenCountError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Linen stock failed to render.", error);
  }, [error]);
  return <ErrorState description={vi.linenStock.error} onRetry={reset} />;
}
