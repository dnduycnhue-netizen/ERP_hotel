"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/common/error-state";
import { vi } from "@/i18n/vi";

export default function BreakdownError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Breakdown failed to render.", error);
  }, [error]);
  return <ErrorState description={vi.breakdown.error} onRetry={reset} />;
}
