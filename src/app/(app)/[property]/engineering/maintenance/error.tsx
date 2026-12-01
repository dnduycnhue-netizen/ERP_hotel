"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/common/error-state";
import { vi } from "@/i18n/vi";

/** Lỗi trang bảo trì; production che `error.message` nên luôn hiện chuỗi tiếng Việt cố định. */
export default function MaintenanceError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Maintenance failed to render.", error);
  }, [error]);
  return <ErrorState description={vi.maintenance.error} onRetry={reset} />;
}
