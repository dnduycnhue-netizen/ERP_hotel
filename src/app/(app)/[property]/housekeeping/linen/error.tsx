"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/common/error-state";
import { vi } from "@/i18n/vi";

/** Lỗi trang đồ vải giặt; production che `error.message` nên luôn hiện chuỗi tiếng Việt cố định. */
export default function LinenError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Linen failed to render.", error);
  }, [error]);
  return <ErrorState description={vi.linen.error} onRetry={reset} />;
}
