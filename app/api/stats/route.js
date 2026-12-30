import { NextResponse } from "next/server";
import { listOrders, listEnquiries, listProducts, listAudit, dbMode } from "@/lib/db";
import { requireAdmin } from "@/lib/token";
import { bad, noStore } from "@/lib/http";

export const dynamic = "force-dynamic";

/* ADMIN: dashboard aggregates. */
export async function GET(request) {
  const session = await requireAdmin(request);
  if (!session) return bad("Admin session required", 401);

  const [orders, enquiries, products, audit] = await Promise.all([
    listOrders(),
    listEnquiries(),
    listProducts(),
    listAudit(),
  ]);

  const byStatus = status => orders.filter(o => o.status === status).length;
  const revenue = orders
    .filter(o => o.status === "confirmed" || o.status === "fulfilled")
    .reduce((sum, o) => sum + (o.total || 0), 0);

  return noStore(
    NextResponse.json({
      mode: dbMode(),
      orders: {
        total: orders.length,
        new: byStatus("new"),
        confirmed: byStatus("confirmed"),
        fulfilled: byStatus("fulfilled"),
        cancelled: byStatus("cancelled"),
      },
      enquiries: {
        total: enquiries.length,
        new: enquiries.filter(e => e.status === "new").length,
      },
      products: {
        total: products.length,
        active: products.filter(p => p.active !== false).length,
      },
      revenueEstimate: revenue,
      recentActivity: audit.slice(0, 12),
      generatedAt: new Date().toISOString(),
    })
  );
}
