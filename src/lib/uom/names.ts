/**
 * Tên đơn vị tính (W1-C): hiển thị tên tiếng Việt trong danh mục `uoms`
 * (`name_vi`: "Cái", "Kg", "Chai"…) thay cho mã không dấu ("cai", "kg").
 *
 * File này CHỈ chứa hàm thuần (không gọi Supabase) nên dùng được cả ở
 * Server Component lẫn Client Component. Hàm đọc từ DB nằm ở `./server`.
 */

/** Bản đồ mã đơn vị → tên tiếng Việt, đọc một lần cho mỗi trang. */
export type UomNames = Record<string, string>;

/**
 * Trả tên tiếng Việt của mã đơn vị; mã không có trong danh mục thì giữ
 * nguyên mã (không để trống). So khớp chính xác theo mã trong DB
 * (mã lưu dạng chữ thường, vd "cai").
 */
export function resolveUomName(names: UomNames, code: string): string {
  return names[code] ?? code;
}
