import { vi } from "@/i18n/vi";

/**
 * Màn chờ của khu Kho (R7-N1). `/inventory` đợi server tính quyền rồi mới
 * chuyển hướng tới màn con đầu tiên người dùng được xem; trong lúc đó
 * layout đã hiện thanh tab, nên vùng nội dung cần một trạng thái "đang tải"
 * thay vì để trống.
 */
export default function InventoryLoading() {
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className="flex min-h-48 items-center justify-center"
    >
      <p className="text-sm text-muted-foreground">{vi.common.loading}</p>
    </div>
  );
}
