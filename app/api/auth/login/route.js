import { NextResponse } from "next/server";
import { checkCredentials, adminEmail } from "@/lib/credentials";
import { signSession, sessionCookieHeader, SESSION_TTL_S, isDefaultSecret } from "@/lib/token";
import { rateLimit } from "@/lib/ratelimit";
import { bad, noStore, sameOrigin, clientIp } from "@/lib/http";
import { logAudit } from "@/lib/db";

export const dynamic = "force-dynamic";

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 10 * 60 * 1000; // 5 attempts / 10 minutes / IP

export async function POST(request) {
  if (!sameOrigin(request)) return bad("Cross-origin request blocked", 403);

  const limit = rateLimit("login:" + clientIp(request), MAX_ATTEMPTS, WINDOW_MS);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many attempts. Please try again in a few minutes." },
      {
        status: 429,
        headers: {
          "Cache-Control": "no-store",
          "Retry-After": String(Math.ceil(limit.retryAfterMs / 1000)),
        },
      }
    );
  }

  let body = null;
  try {
    body = await request.json();
  } catch {
    /* handled by the credential check below */
  }

  const email = body && body.email;
  const password = body && body.password;

  if (!checkCredentials(email, password)) {
    // Constant-ish delay blunts timing probes.
    await new Promise(resolve => setTimeout(resolve, 400 + Math.random() * 200));
    return bad("Invalid email or password", 401);
  }

  const token = await signSession({ sub: adminEmail(), role: "admin" });
  await logAudit("admin.login", { user: adminEmail(), ip: clientIp(request) });

  const res = NextResponse.json({
    ok: true,
    user: { email: adminEmail() },
    warning: isDefaultSecret()
      ? "Using the default session secret — set ADMIN_SESSION_SECRET before going live."
      : undefined,
  });
  res.headers.set("Set-Cookie", sessionCookieHeader(token, SESSION_TTL_S));
  return noStore(res);
}
