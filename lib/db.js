/* Storage adapter — one small API, two interchangeable drivers:

   • redis  (production, durable):  set UPSTASH_REDIS_REST_URL and
     UPSTASH_REDIS_REST_TOKEN. Plain HTTPS + fetch (zero npm
     dependencies), multi-instance, horizontally scalable — every
     serverless instance shares the same durable store.
   • memory (default, zero-config): seeded from the static catalogue.
     Perfect for local development and demos. On serverless hosting the
     store resets when an instance recycles — configure Redis for
     persistence.

   Keys: bakery:products · bakery:orders · bakery:enquiries · bakery:audit */

import { products as seedProducts } from "@/lib/products";

const KEYS = {
  products: "bakery:products",
  orders: "bakery:orders",
  enquiries: "bakery:enquiries",
  audit: "bakery:audit",
};

export const ORDER_STATUSES = ["new", "confirmed", "fulfilled", "cancelled"];
export const ENQUIRY_STATUSES = ["new", "in-touch", "booked", "closed"];

export const dbMode = () => (upstash() ? "redis" : "memory");
export const dbPersisted = () => dbMode() === "redis";

function upstash() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ""), token };
}

/* One Redis command via the Upstash REST API (JSON-body form — avoids
   URL length limits for larger lists). */
async function redis(args) {
  const u = upstash();
  const res = await fetch(u.url, {
    method: "POST",
    headers: { Authorization: "Bearer " + u.token, "content-type": "application/json" },
    body: JSON.stringify(args),
    cache: "no-store",
  });
  if (!res.ok) throw new Error("upstash http " + res.status);
  const body = await res.json();
  return body.result;
}

/* Memory driver (also serves as the graceful-degradation cache when
   Redis is configured but temporarily unreachable). */
const memory = { products: null, orders: [], enquiries: [], audit: [] };

async function readList(key) {
  if (!upstash()) return null;
  try {
    const raw = await redis(["GET", key]);
    if (typeof raw !== "string" || raw === "null") return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

async function writeList(key, list) {
  if (!upstash()) return false;
  try {
    await redis(["SET", key, JSON.stringify(list)]);
    return true;
  } catch {
    return false;
  }
}

/* ── products ─────────────────────────────────────────────────── */

export async function listProducts() {
  const stored = await readList(KEYS.products);
  if (stored) {
    memory.products = stored;
    return stored;
  }
  if (!memory.products) {
    memory.products = seedProducts.map(p => ({ ...p, active: true }));
  }
  return memory.products;
}

export async function saveProducts(list) {
  memory.products = list;
  await writeList(KEYS.products, list);
}

export async function getProduct(id) {
  const all = await listProducts();
  return all.find(p => p.id === id) || null;
}

/* ── orders ───────────────────────────────────────────────────── */

export async function listOrders() {
  const stored = await readList(KEYS.orders);
  if (stored) {
    memory.orders = stored;
    return stored;
  }
  return memory.orders;
}

export async function saveOrders(list) {
  memory.orders = list;
  await writeList(KEYS.orders, list);
}

/* ── enquiries (custom cake leads) ────────────────────────────── */

export async function listEnquiries() {
  const stored = await readList(KEYS.enquiries);
  if (stored) {
    memory.enquiries = stored;
    return stored;
  }
  return memory.enquiries;
}

export async function saveEnquiries(list) {
  memory.enquiries = list;
  await writeList(KEYS.enquiries, list);
}

/* ── audit trail (last 200 admin actions) ──────────────────────── */

export async function logAudit(action, detail = {}) {
  const entry = { at: new Date().toISOString(), action, ...detail };
  const stored = await readList(KEYS.audit);
  const list = stored || memory.audit;
  list.unshift(entry);
  const trimmed = list.slice(0, 200);
  memory.audit = trimmed;
  await writeList(KEYS.audit, trimmed);
  return trimmed;
}

export async function listAudit() {
  const stored = await readList(KEYS.audit);
  if (stored) {
    memory.audit = stored;
    return stored;
  }
  return memory.audit;
}

/* ── id helper ────────────────────────────────────────────────── */

export function newId(prefix) {
  return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
}
