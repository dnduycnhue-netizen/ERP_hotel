"use client";

import { useState } from "react";
import {
  MobileKeyItemCount,
  type MobileKeyItemCountProps,
} from "@/components/restaurant/mobile-keyitem-count";

/**
 * Màn đếm Key Items trên điện thoại + thông báo thành công đặt NGOÀI phần được dựng lại theo trạng thái phiếu
 * (Muse O-3: thông báo "Đã nộp kết quả kiểm kê." bị mất khi phiếu đổi trạng thái).
 *
 * Nhận dữ liệu thuần từ Server Component. KHÔNG truyền hàm làm `children` từ Server Component sang
 * Client Component (React không cho phép; bản trước làm trang này lỗi "Không tải được dữ liệu" — Muse AVT-01).
 */
export function KeyCountScreen(props: Omit<MobileKeyItemCountProps, "onNotice">) {
  const [notice, setNotice] = useState<string | null>(null);
  return (
    <div className="space-y-4">
      {notice ? (
        <p role="status" className="rounded-lg border bg-card p-3 text-base">
          {notice}
        </p>
      ) : null}
      <MobileKeyItemCount
        key={`${props.warehouseId}-${props.today.session?.status ?? "none"}`}
        {...props}
        onNotice={setNotice}
      />
    </div>
  );
}
