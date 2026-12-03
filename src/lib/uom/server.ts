import { cache } from "react";
import type { UomNames } from "./names";
import { createClient } from "@/lib/supabase/server";

/**
 * Đọc bản đồ mã đơn vị → tên tiếng Việt từ bảng `uoms` (W1-C).
 *
 * Server-only (dùng Supabase client phía server). Cache theo request
 * (`React.cache`) nên một trang gọi nhiều lần cũng chỉ đọc DB một lần.
 * RLS bảng `uoms` cho mọi tài khoản đã đăng nhập SELECT (policy
 * `uoms_select`: `auth.uid() is not null`), nên tài khoản thường đọc được.
 *
 * Đọc lỗi thì trả bản đồ rỗng — trang vẫn hiện mã đơn vị như cũ thay vì
 * sập 500 vì một tra cứu chỉ để hiển thị.
 */
export const getUomNames = cache(async (): Promise<UomNames> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("uoms").select("code, name_vi").order("code", { ascending: true });
  if (error || !data) return {};
  const names: UomNames = {};
  for (const row of data) {
    names[row.code] = row.name_vi;
  }
  return names;
});
