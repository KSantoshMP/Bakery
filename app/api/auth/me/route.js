import { NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/token";
import { noStore } from "@/lib/http";

export const dynamic = "force-dynamic";

/* Session probe — useful for scripts and the admin shell health check. */
export async function GET(request) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySessionToken(token) : null;
  const res = NextResponse.json({
    authenticated: !!session,
    user: session ? { email: session.sub, role: session.role } : null,
  });
  return noStore(res);
}
