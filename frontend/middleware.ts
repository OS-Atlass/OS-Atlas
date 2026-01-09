import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

// Target date: January 10, 2026, 12:00 PM
const LAUNCH_DATE = new Date("2026-01-12T12:00:00").getTime()

export function middleware(request: NextRequest) {
  const now = Date.now()
  const { pathname } = request.nextUrl

  // If we are past the launch date, don't lock anything
  if (now >= LAUNCH_DATE) {
    return NextResponse.next()
  }

  // Define allowed paths that are NOT locked
  const isAllowedPath =
    pathname === "/" ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/public") ||
    pathname === "/favicon.ico" ||
    pathname === "/Logo_Light.png" ||
    pathname === "/Logo_Dark.png"

  if (!isAllowedPath) {
    // Redirect all other routes to the landing page
    return NextResponse.redirect(new URL("/", request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
}
