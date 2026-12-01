"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/common/error-state";
import { vi } from "@/i18n/vi";

/** Lỗi trang lịch thanh toán; production che `error.message` nên luôn hiện chuỗi tiếng Việt cố định. */
export default function PaymentScheduleError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Payment schedule failed to render.", error);
  }, [error]);
  return <ErrorState description={vi.paymentSchedule.error} onRetry={reset} />;
}
