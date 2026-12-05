"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/common/error-state";
import { vi } from "@/i18n/vi";

/** Lỗi trang Biến động giá; production che `error.message` nên luôn hiện chuỗi tiếng Việt cố định. */
export default function PriceVarianceError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Price variance failed to render.", error);
  }, [error]);
  return <ErrorState description={vi.priceVariance.error} onRetry={reset} />;
}
