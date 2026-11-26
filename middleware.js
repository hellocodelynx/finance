import { NextResponse } from "next/server";
import { jwtVerify } from "jose/jwt/verify";

const COOKIE_NAME = "finance_access";
const secret = () => new TextEncoder().encode(process.env.JWT_SECRET || "missing-secret");
const protectedPage = ["/dashboard", "/transactions", "/budgets", "/reports", "/analytics", "/admin"];

export async function middleware(request) {
  const { pathname } = request.nextUrl;
  const needsAuth = pathname.startsWith("/api/") && !pathname.startsWith("/api/auth/login") && !pathname.startsWith("/api/auth/register")
    ? !pathname.startsWith("/api/auth/logout")
    : protectedPage.some((path) => pathname === path || pathname.startsWith(`${path}/`));
  if (!needsAuth) return NextResponse.next();

  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!token) {
    if (pathname.startsWith("/api/")) return NextResponse.json({ success: false, error: "Please sign in" }, { status: 401 });
    const login = new URL("/login", request.url);
    login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  }
  try {
    const { payload } = await jwtVerify(token, secret());
    if ((pathname.startsWith("/admin") || pathname.startsWith("/api/admin/")) && payload.role !== "admin") {
      if (pathname.startsWith("/api/")) return NextResponse.json({ success: false, error: "You do not have permission to access this resource" }, { status: 403 });
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    return NextResponse.next();
  } catch {
    if (pathname.startsWith("/api/")) return NextResponse.json({ success: false, error: "Session is invalid or expired" }, { status: 401 });
    const login = new URL("/login", request.url);
    login.searchParams.set("next", pathname);
    const response = NextResponse.redirect(login);
    response.cookies.delete(COOKIE_NAME);
    return response;
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"]
};
