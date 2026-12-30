/* Route protection for /admin.

   Edge-runtime safe by design: this middleware only performs a cheap
   cookie PRESENCE check (fast UX redirect). The cryptographic session
   verification (HMAC-SHA256, Web Crypto) happens in the admin layout
   (server component) and in every /api route — so even if this layer
   were bypassed, no data is exposed without a valid signed session.

   Keep the cookie name in sync with SESSION_COOKIE in lib/token.js. */
import { NextResponse } from "next/server";

const SESSION_COOKIE = "bakery_admin";

export function middleware(request) {
  const { pathname } = request.nextUrl;

  // The login page itself must stay reachable.
  if (pathname === "/admin/login") return NextResponse.next();

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*"] };
