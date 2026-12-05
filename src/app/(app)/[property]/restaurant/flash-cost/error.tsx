"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/common/error-state";
import { vi } from "@/i18n/vi";

/** Lỗi trang Flash cost; production che `error.message` nên luôn hiện chuỗi tiếng Việt cố định. */
export default function FlashCostError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Flash cost failed to render.", error);
  }, [error]);
  return <ErrorState description={vi.fnbFlash.error} onRetry={reset} />;
}
