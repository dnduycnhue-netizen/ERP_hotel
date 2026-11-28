import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/env";

export async function proxy(request: NextRequest) {
  const { url, publishableKey } = getSupabaseConfig();
  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });

        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
        Object.entries(headers).forEach(([name, value]) => {
          response.headers.set(name, value);
        });
      },
    },
  });

  // Lấy claims để biết đã đăng nhập chưa. Phiên hết hạn/hỏng (refresh
  // token không dùng được) làm getClaims() trả lỗi — coi như chưa đăng
  // nhập và để logic chuyển hướng bên dưới đưa về /login, thay vì ném
  // lỗi gây 500 toàn site (kể cả trang /login).
  const { data } = await supabase.auth.getClaims();

  const pathname = request.nextUrl.pathname;
  if (
    !data?.claims &&
    pathname !== "/login" &&
    pathname !== "/offline" &&
    pathname !== "/auth/callback" &&
    !pathname.startsWith("/api/")
  ) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return response;
}

export const config = {
  matcher: [
    // sw.js và manifest.webmanifest là file tĩnh trong public/: trình duyệt
    // tải lại mỗi lần kiểm tra cập nhật service worker, không cần chạy
    // proxy (mỗi lần chạy = một lần gọi Function tính CPU Fluid) và không
    // được phép bị chuyển hướng /login (service worker không theo redirect).
    "/((?!_next/static|_next/image|favicon.ico|sw\\.js$|manifest\\.webmanifest$|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
