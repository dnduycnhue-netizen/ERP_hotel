/**
 * Chính sách làm mới quyền phía client (R7-N2). Hàm thuần để test được.
 * Chu kỳ làm mới quyền là 5 phút; tab bị ẩn thì không làm mới (tiết kiệm
 * Server Action), nên khi tab hiện lại phải làm mới ngay nếu đã quá chu kỳ,
 * để menu không giữ bộ quyền cũ tới lần hẹn giờ kế tiếp.
 */
export const PERMISSIONS_REFRESH_INTERVAL_MS = 5 * 60 * 1000;

export function isPermissionsRefreshDue(
  lastRefreshMs: number,
  nowMs: number,
  intervalMs: number = PERMISSIONS_REFRESH_INTERVAL_MS,
): boolean {
  return nowMs - lastRefreshMs >= intervalMs;
}
