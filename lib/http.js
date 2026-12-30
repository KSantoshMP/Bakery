/* Shared HTTP helpers for the API layer (Node-runtime route handlers). */

import { NextResponse } from "next/server";

/* Best-effort client IP behind Vercel/edge proxies. */
export function clientIp(request) {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "unknown";
}

/* CSRF defence-in-depth: if a browser sent an Origin header it must match
   the host the request was served on. Non-browser clients (curl, tests)
   send no Origin and pass through — the signed-session check still applies
   on admin routes. */
export function sameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

export function noStore(res) {
  res.headers.set("Cache-Control", "no-store");
  return res;
}

export function bad(message, status = 400) {
  return noStore(NextResponse.json({ error: message }, { status }));
}

/* Deterministic, dependency-free hash (FNV-1a) for ETag generation. */
export function weakHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}
