"use client";

import { useState, type ReactNode } from "react";

/**
 * Giữ thông báo thành công ("Đã nộp kết quả kiểm kê.") qua lần dựng lại màn đếm khi trạng thái phiếu đổi
 * (màn đếm được dựng lại theo trạng thái nên thông báo nằm trong nó bị mất — Muse O-3).
 */
export function KeyCountShell({
  children,
}: {
  children: (onNotice: (message: string | null) => void) => ReactNode;
}) {
  const [notice, setNotice] = useState<string | null>(null);
  return (
    <div className="space-y-4">
      {notice ? (
        <p role="status" className="rounded-lg border bg-card p-3 text-base">
          {notice}
        </p>
      ) : null}
      {children(setNotice)}
    </div>
  );
}
