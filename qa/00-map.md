# Bản đồ kiểm thử (P1, rút gọn) — 2026-12-13

- Stack: Next.js 16 (App Router, `proxy.ts` giữ phiên), Supabase Postgres (RLS + RPC SECURITY DEFINER), Edge Functions (4), Vitest 382 test, pgTAP.
- Điểm vào: 4 route `/api/export/*` (đều tự kiểm đăng nhập), 4 Edge Function, 371 RPC SECURITY DEFINER mà `authenticated` gọi được, Server Actions (gọi RPC), 2 bucket Storage riêng tư.
- Phân quyền: động theo mã quyền (`has_perm`/`require_perm`); `authenticated` KHÔNG có quyền INSERT/UPDATE/DELETE trực tiếp trên bảng nào (đã kiểm catalog).
- Phạm vi lần này: đọc code + đọc catalog production bằng `--read-only`. KHÔNG gửi payload, KHÔNG ghi dữ liệu.
