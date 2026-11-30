"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/common/error-state";
import { vi } from "@/i18n/vi";

/** Lỗi trang điện – nước; production che `error.message` nên luôn hiện chuỗi tiếng Việt cố định. */
export default function MetersError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Meters failed to render.", error);
  }, [error]);
  return <ErrorState description={vi.meters.error} onRetry={reset} />;
}
