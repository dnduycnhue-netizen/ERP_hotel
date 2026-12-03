"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/common/error-state";
import { vi } from "@/i18n/vi";

/** Lỗi màn đếm tồn đồ vải trên điện thoại; production che `error.message` nên luôn hiện chuỗi tiếng Việt cố định. */
export default function MobileLinenCountError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Linen count failed to render.", error);
  }, [error]);
  return <ErrorState description={vi.linenStock.error} onRetry={reset} />;
}
