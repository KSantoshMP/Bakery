/* Admin credential checks — scrypt password hashing (node:crypto).

   Imported ONLY by the login route handler (Node runtime). Never import
   this module from Edge middleware or client components.

   Configure via env vars (see docs/ADMIN_GUIDE.md):
     ADMIN_EMAIL            — login email (default admin@maisoncreme.test)
     ADMIN_PASSWORD_HASH    — scrypt hash (default: the demo password below)

   Hash format: "<salt-hex>:<hash-hex>" generated with the same scrypt
   parameters (N=16384, r=8, p=1, keylen=64). */

import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export const DEFAULT_ADMIN_EMAIL = "admin@maisoncreme.test";
export const DEFAULT_ADMIN_PASSWORD = "Cream-Admin-2026!";

export function adminEmail() {
  return (process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).toLowerCase();
}

/* Generate a storable hash for a password. */
export function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = scryptSync(String(password), salt, 64, { N: 16384, r: 8, p: 1 });
  return salt.toString("hex") + ":" + hash.toString("hex");
}

/* Constant-time comparison of a candidate password against a stored hash. */
export function verifyPasswordHash(password, stored) {
  try {
    const parts = String(stored || "").split(":");
    if (parts.length !== 2) return false;
    const expected = Buffer.from(parts[1], "hex");
    const actual = scryptSync(String(password), Buffer.from(parts[0], "hex"), expected.length, {
      N: 16384,
      r: 8,
      p: 1,
    });
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

/* Timing-safe comparison that does not leak either value's length:
   compare SHA-256 digests instead of the raw strings. */
function safeEqual(a, b) {
  const ha = createHash("sha256").update(String(a)).digest();
  const hb = createHash("sha256").update(String(b)).digest();
  return timingSafeEqual(ha, hb);
}

/* Full credential check for the login route. */
export function checkCredentials(email, password) {
  const wantEmail = adminEmail();
  const emailOk = safeEqual(String(email || "").toLowerCase(), wantEmail);

  let passOk;
  const wantHash = process.env.ADMIN_PASSWORD_HASH || "";
  if (wantHash) {
    passOk = verifyPasswordHash(String(password || ""), wantHash);
  } else {
    passOk = safeEqual(String(password || ""), DEFAULT_ADMIN_PASSWORD);
  }
  return emailOk && passOk;
}
