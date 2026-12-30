import { NextResponse } from "next/server";
import { listOrders, saveOrders, logAudit, ORDER_STATUSES } from "@/lib/db";
import { requireAdmin } from "@/lib/token";
import { bad, noStore, sameOrigin } from "@/lib/http";
import { oneOf } from "@/lib/validate";

export const dynamic = "force-dynamic";

/* ADMIN: move an order through its workflow. */
export async function PATCH(request, { params }) {
  const session = await requireAdmin(request);
  if (!session) return bad("Admin session required", 401);
  if (!sameOrigin(request)) return bad("Cross-origin request blocked", 403);

  let body = null;
  try {
    body = await request.json();
  } catch {
    /* handled below */
  }
  if (!body || typeof body !== "object") return bad("Invalid JSON body");

  const status = oneOf(body.status, ORDER_STATUSES);
  if (!status) return bad("status must be one of: " + ORDER_STATUSES.join(", "));

  const orders = await listOrders();
  const idx = orders.findIndex(o => o.id === params.id);
  if (idx < 0) return bad("Order not found", 404);

  orders[idx] = { ...orders[idx], status, updatedAt: new Date().toISOString() };
  await saveOrders(orders);
  await logAudit("order.status", { user: session.sub, id: params.id, status });

  return noStore(NextResponse.json({ ok: true, order: orders[idx] }));
}

/* ADMIN: delete an order. */
export async function DELETE(request, { params }) {
  const session = await requireAdmin(request);
  if (!session) return bad("Admin session required", 401);
  if (!sameOrigin(request)) return bad("Cross-origin request blocked", 403);

  const orders = await listOrders();
  const next = orders.filter(o => o.id !== params.id);
  if (next.length === orders.length) return bad("Order not found", 404);
  await saveOrders(next);
  await logAudit("order.delete", { user: session.sub, id: params.id });

  return noStore(NextResponse.json({ ok: true }));
}
