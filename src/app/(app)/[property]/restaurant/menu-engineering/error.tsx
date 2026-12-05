"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/common/error-state";
import { vi } from "@/i18n/vi";

/** Lỗi trang Menu Engineering; production che `error.message` nên luôn hiện chuỗi tiếng Việt cố định. */
export default function MenuEngineeringError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Menu Engineering failed to render.", error);
  }, [error]);
  return <ErrorState description={vi.menuEng.error} onRetry={reset} />;
}
