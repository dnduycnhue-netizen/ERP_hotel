"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/common/error-state";
import { vi } from "@/i18n/vi";

export default function SupplierScoreDetailError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Supplier score detail failed to render.", error);
  }, [error]);

  return (
    <ErrorState
      description={error.message || vi.supplierScore.error}
      onRetry={reset}
    />
  );
}
