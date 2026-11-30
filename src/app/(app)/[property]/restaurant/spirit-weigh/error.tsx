"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/common/error-state";
import { vi } from "@/i18n/vi";

/** Lỗi trang cân rượu; production che `error.message` nên luôn hiện chuỗi tiếng Việt cố định. */
export default function SpiritWeighError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Spirit weigh failed to render.", error);
  }, [error]);
  return <ErrorState description={vi.spiritWeigh.error} onRetry={reset} />;
}
