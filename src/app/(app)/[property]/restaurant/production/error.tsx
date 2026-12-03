"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/common/error-state";
import { vi } from "@/i18n/vi";

export default function ProductionError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Production failed to render.", error);
  }, [error]);
  return <ErrorState description={vi.production.error} onRetry={reset} />;
}
