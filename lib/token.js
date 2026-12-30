/* Stateless signed session tokens — HMAC-SHA256 through the Web Crypto
   API, so the SAME code verifies sessions in the Edge middleware, in
   Node route handlers and in server components.

   Token format:  base64url(JSON payload) "." base64url(HMAC-SHA256)
   Nothing is stored server-side; tampering with either part, an expired
   payload, or an unknown secret makes verification fail. */

const encoder = new TextEncoder();

const DEFAULT_SECRET = "maison-creme-dev-secret-change-in-production";

export const SESSION_COOKIE = "bakery_admin";
export const SESSION_TTL_S = 8 * 60 * 60; // 8 hours

const secret = () => process.env.ADMIN_SESSION_SECRET || DEFAULT_SECRET;
export const isDefaultSecret = () => !process.env.ADMIN_SESSION_SECRET;

/* base64url helpers (no Buffer — must work on the Edge runtime too) */
function b64urlFromBytes(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function bytesFromB64url(str) {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/");
  const b64 = padded + "=".repeat((4 - (padded.length % 4)) % 4);
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function hmacKey() {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

/* Create a signed token for a payload like { sub: "admin@…", role: "admin" }. */
export async function signSession(payload) {
  const now = Math.floor(Date.now() / 1000);
  const body = { iat: now, exp: now + SESSION_TTL_S, ...payload };
  const data = b64urlFromBytes(encoder.encode(JSON.stringify(body)));
  const key = await hmacKey();
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(data));
  return data + "." + b64urlFromBytes(new Uint8Array(sig));
}

/* Verify a token → payload object, or null when invalid/expired. */
export async function verifySessionToken(token) {
  try {
    const parts = String(token || "").split(".");
    if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
    const key = await hmacKey();
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      bytesFromB64url(parts[1]),
      encoder.encode(parts[0])
    );
    if (!valid) return null;
    const payload = JSON.parse(new TextDecoder().decode(bytesFromB64url(parts[0])));
    if (typeof payload.exp !== "number" || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

/* Route-handler guard: read the session cookie and verify the signature. */
export async function requireAdmin(request) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  return token ? await verifySessionToken(token) : null;
}

/* Cookie serialization — HttpOnly (no JS access), SameSite=Strict (CSRF
   shield), Secure in production, 8-hour lifetime. */
export function sessionCookieHeader(value, maxAge = SESSION_TTL_S) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return SESSION_COOKIE + "=" + value + "; Path=/; HttpOnly; SameSite=Strict; Max-Age=" + maxAge + secure;
}

export function clearSessionCookieHeader() {
  return SESSION_COOKIE + "=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0";
}
