"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { vi } from "@/i18n/vi";

/** Nút in phiếu BEO (mở hộp thoại in của trình duyệt). */
export function PrintButton() {
  return (
    <Button type="button" onClick={() => window.print()}>
      <Printer className="size-4" aria-hidden />
      {vi.beo.print}
    </Button>
  );
}
