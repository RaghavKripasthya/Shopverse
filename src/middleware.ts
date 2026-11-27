import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, isStaff, verifySession } from "@/lib/auth";

const CUSTOMER_PATHS = ["/account", "/orders", "/checkout", "/wishlist"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const needsLogin = CUSTOMER_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const needsStaff = pathname === "/admin" || pathname.startsWith("/admin/");

  if (!needsLogin && !needsStaff) return NextResponse.next();

  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!session) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  if (needsStaff && !isStaff(session.role)) {
    return NextResponse.redirect(new URL("/", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/account/:path*", "/orders/:path*", "/checkout/:path*", "/wishlist/:path*", "/admin/:path*"],
};
