import { NextResponse } from "next/server";
import { listOrders, saveOrders, logAudit, newId } from "@/lib/db";
import { requireAdmin } from "@/lib/token";
import { bad, noStore, clientIp } from "@/lib/http";
import { rateLimit } from "@/lib/ratelimit";
import { vStr, vPrice, vPhone, oneOf } from "@/lib/validate";

export const dynamic = "force-dynamic";

/* ADMIN: the order book. */
export async function GET(request) {
  const session = await requireAdmin(request);
  if (!session) return bad("Admin session required", 401);
  const orders = await listOrders();
  return noStore(NextResponse.json({ count: orders.length, orders }));
}

/* PUBLIC: the cart page mirrors each bag into the backend when the
   customer continues to WhatsApp, so the order appears in the panel. */
export async function POST(request) {
  const limit = rateLimit("orders:" + clientIp(request), 12, 60 * 1000);
  if (!limit.ok) return bad("Too many submissions — please try again shortly.", 429);

  let body = null;
  try {
    body = await request.json();
  } catch {
    /* handled below */
  }
  if (!body || typeof body !== "object") return bad("Invalid JSON body");

  const itemsInput = Array.isArray(body.items) ? body.items.slice(0, 20) : [];
  const items = [];
  for (const it of itemsInput) {
    if (!it || typeof it !== "object") continue;
    const name = vStr(it.name, { min: 1, max: 120 });
    if (!name) continue;
    const qty = Math.min(Math.max(1, Math.floor(Number(it.qty ?? it.quantity) || 1)), 9);
    items.push({
      id: vStr(it.id, { max: 60 }) || "",
      name,
      price: vPrice(it.price) ?? 0,
      qty,
    });
  }
  if (!items.length) return bad("Order must contain at least one valid item");

  const total = items.reduce((sum, it) => sum + it.price * it.qty, 0);
  const order = {
    id: newId("ORD"),
    createdAt: new Date().toISOString(),
    status: "new",
    source: vStr(body.source, { max: 20 }) || "web",
    fulfilment: oneOf(body.fulfilment, ["pickup", "delivery", "enquiry"]) || "enquiry",
    message: vStr(body.message, { max: 300 }) || "",
    customer: {
      name: vStr(body.customer && body.customer.name, { max: 80 }) || "WhatsApp customer",
      phone: vPhone(body.customer && body.customer.phone) || "",
    },
    items,
    total,
  };

  const orders = await listOrders();
  orders.unshift(order);
  await saveOrders(orders.slice(0, 500));

  return noStore(NextResponse.json({ ok: true, orderId: order.id }, { status: 201 }));
}
