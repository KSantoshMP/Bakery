import { NextResponse } from "next/server";
import { clearSessionCookieHeader, verifySessionToken, SESSION_COOKIE } from "@/lib/token";
import { logAudit } from "@/lib/db";
import { noStore } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(request) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySessionToken(token) : null;
  if (session) await logAudit("admin.logout", { user: session.sub });

  const res = NextResponse.json({ ok: true });
  res.headers.set("Set-Cookie", clearSessionCookieHeader());
  return noStore(res);
}
