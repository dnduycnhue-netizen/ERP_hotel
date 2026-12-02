"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/common/error-state";
import { vi } from "@/i18n/vi";

/** Lỗi màn kiểm kê Key Items; production che `error.message` nên luôn hiện chuỗi tiếng Việt cố định. */
export default function MobileKeyCountError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Key count failed to render.", error);
  }, [error]);
  return <ErrorState description={vi.keyCount.error} onRetry={reset} />;
}
