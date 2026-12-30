/* Tiny, dependency-free input validation. Every write to the store
   passes through these guards first — no unvalidated field ever
   reaches storage. */

export function vStr(value, { max = 200, min = 0 } = {}) {
  const s = String(value ?? "")
    .trim()
    .slice(0, max);
  return s.length >= min ? s : null;
}

export function vPrice(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0 || n > 10000000) return null;
  return Math.round(n);
}

export function vUrl(value) {
  const s = String(value ?? "")
    .trim()
    .slice(0, 500);
  if (!/^https?:\/\//i.test(s)) return null;
  try {
    return new URL(s).toString();
  } catch {
    return null;
  }
}

export function vPhone(value) {
  const s = String(value ?? "")
    .trim()
    .slice(0, 20)
    .replace(/[^\d+]/g, "");
  return /^[+]?\d{7,15}$/.test(s) ? s : null;
}

export function oneOf(value, list) {
  const s = String(value ?? "")
    .trim()
    .slice(0, 40)
    .toLowerCase();
  return list.includes(s) ? s : null;
}

export function slugify(value) {
  const s = String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return s || "item";
}
