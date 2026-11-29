import "server-only";

import { createClient } from "@/lib/supabase/server";

export type PhotoWaiver = { reason: string; createdAt: string };

/**
 * Lý do miễn ảnh (Q299) của một chứng từ, mới nhất trước. RLS chỉ cho người có
 * quyền duyệt/xem trả hàng/hủy hàng; lỗi đọc trả mảng rỗng (không chặn trang).
 */
export async function listPhotoWaivers(
  docType: "supplier_return" | "waste",
  docId: string,
): Promise<PhotoWaiver[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("doc_photo_waivers")
    .select("reason, created_at")
    .eq("doc_type", docType)
    .eq("doc_id", docId)
    .order("created_at", { ascending: false });
  return (data ?? []).map((row) => ({
    reason: row.reason,
    createdAt: row.created_at,
  }));
}
