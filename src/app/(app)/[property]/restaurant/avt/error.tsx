"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/common/error-state";
import { vi } from "@/i18n/vi";

/** Lỗi trang AvT; production che `error.message` nên luôn hiện chuỗi tiếng Việt cố định. */
export default function AvtError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("AvT failed to render.", error);
  }, [error]);
  return <ErrorState description={vi.avt.error} onRetry={reset} />;
}
