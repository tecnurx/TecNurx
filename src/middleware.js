// middleware.js
import { NextResponse } from "next/server";

const PROTECTED_DASHBOARDS = [
  "/dashboard", // Customer
  "/engineer-dashboard", // Engineer / Service Partner
  "/admin-dashboard", // Admin
];

export function middleware(request) {
  const { pathname } = request.nextUrl;

  // 1. Always allow Next.js internals, static assets and media files
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/static") ||
    pathname.startsWith("/api") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  // 2. Standard Site Middleware
  const token = request.cookies.get("token")?.value;
  const staffToken = request.cookies.get("staff_jwt")?.value;

  const isProtected = PROTECTED_DASHBOARDS.some((prefix) =>
    pathname.startsWith(prefix)
  );

  if (isProtected) {
    // Allow access if there's a ?token= query param (Google redirect flow)
    if (request.nextUrl.searchParams.has("token")) {
      return NextResponse.next();
    }

    // Admin dashboard protection: requires staff_jwt or token
    if (pathname.startsWith("/admin-dashboard")) {
      if (!staffToken && !token) {
        const loginUrl = new URL("/staff-login", request.url);
        loginUrl.searchParams.set("redirect", pathname);
        return NextResponse.redirect(loginUrl);
      }
      return NextResponse.next();
    }

    // Engineer dashboard protection
    if (pathname.startsWith("/engineer-dashboard")) {
      if (staffToken && !token) {
        return NextResponse.redirect(new URL("/admin-dashboard", request.url));
      }
      if (!token) {
        const loginUrl = new URL("/engineer-login", request.url);
        loginUrl.searchParams.set("redirect", pathname);
        return NextResponse.redirect(loginUrl);
      }
      return NextResponse.next();
    }

    // Customer dashboard protection
    if (pathname.startsWith("/dashboard")) {
      if (staffToken && !token) {
        return NextResponse.redirect(new URL("/admin-dashboard", request.url));
      }
      if (!token) {
        const loginUrl = new URL("/login", request.url);
        loginUrl.searchParams.set("redirect", pathname);
        return NextResponse.redirect(loginUrl);
      }
      return NextResponse.next();
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
