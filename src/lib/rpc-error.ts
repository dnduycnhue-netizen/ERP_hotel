import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";

/**
 * Thông báo lỗi RPC cho người dùng. Mã nghiệp vụ `ERR_*` → câu tiếng Việt. Lỗi KHÔNG có mã nghiệp vụ (lỗi hệ thống,
 * không map được) → câu chung kèm mã kỹ thuật ngắn để báo cho quản trị viên, thay vì chỉ "đã xảy ra lỗi" (Q356).
 */
export function describeRpcError(error: { message: string; code?: string | null }): string {
  const match = error.message.match(/ERR_[A-Z0-9_]+(?::[A-Za-z0-9._-]+)?/);
  if (match) return getRpcErrorMessage(match[0]);
  const detail = `${error.code ? `${error.code}: ` : ""}${error.message}`.replace(/\s+/g, " ").slice(0, 160);
  return `${getRpcErrorMessage(null)} ${vi.common.technicalDetail.replace("{detail}", detail)}`;
}
