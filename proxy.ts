import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE } from "@/lib/auth";
import { adminSessionToken } from "@/lib/admin-session";

// Next.js 16: the old `middleware.ts` convention is now `proxy.ts`.
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const expected = await adminSessionToken();
  const valid = !!expected && request.cookies.get(AUTH_COOKIE)?.value === expected;

  // Admin API: trả 401 thay vì chuyển hướng (các route vẫn tự kiểm tra lần nữa).
  if (pathname.startsWith("/api/admin")) {
    if (!valid) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    return NextResponse.next();
  }

  // Protect every /admin route except the login page itself.
  if (pathname.startsWith("/admin") && pathname !== "/admin/login" && !valid) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
