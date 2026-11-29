import { notFound } from "next/navigation";

/**
 * N-22 (Q295): bắt mọi đường dẫn không tồn tại dưới `/<khách sạn>/…` rồi gọi
 * `notFound()`, để trang "Không tìm thấy" hiển thị TRONG khung (sidebar + header) của
 * khách sạn (`[property]/not-found.tsx`) thay vì trang 404 trần của toàn ứng dụng.
 * Đường dẫn tĩnh có thật luôn được ưu tiên hơn route bắt-tất-cả này.
 */
export default function PropertyCatchAll() {
  notFound();
}
