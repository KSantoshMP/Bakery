import { NextResponse } from "next/server";
import { listEnquiries, saveEnquiries, newId } from "@/lib/db";
import { requireAdmin } from "@/lib/token";
import { bad, noStore, clientIp } from "@/lib/http";
import { rateLimit } from "@/lib/ratelimit";
import { vStr, vPrice, vPhone } from "@/lib/validate";

export const dynamic = "force-dynamic";

/* ADMIN: the custom-cake enquiry inbox. */
export async function GET(request) {
  const session = await requireAdmin(request);
  if (!session) return bad("Admin session required", 401);
  const enquiries = await listEnquiries();
  return noStore(NextResponse.json({ count: enquiries.length, enquiries }));
}

/* PUBLIC: the booking form mirrors every custom-cake enquiry here. */
export async function POST(request) {
  const limit = rateLimit("enquiries:" + clientIp(request), 8, 60 * 1000);
  if (!limit.ok) return bad("Too many submissions — please try again shortly.", 429);

  let body = null;
  try {
    body = await request.json();
  } catch {
    /* handled below */
  }
  if (!body || typeof body !== "object") return bad("Invalid JSON body");

  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(body.date || "")) ? String(body.date) : "";
  const enquiry = {
    id: newId("ENQ"),
    createdAt: new Date().toISOString(),
    status: "new",
    source: "booking-form",
    cake: {
      shape: vStr(body.shape, { max: 24 }) || "Round",
      flavour: vStr(body.flavour, { max: 40 }) || "Chocolate",
      weight: vStr(body.weight, { max: 24 }) || "1 kg",
      design: vStr(body.design, { max: 24 }) || "Classic",
      message: vStr(body.message, { max: 120 }) || "",
      date,
    },
    estimate: vPrice(body.estimate) ?? 0,
    customer: {
      name: vStr(body.customer && body.customer.name, { max: 80 }) || "Anonymous",
      phone: vPhone(body.customer && body.customer.phone) || "",
    },
  };

  const enquiries = await listEnquiries();
  enquiries.unshift(enquiry);
  await saveEnquiries(enquiries.slice(0, 500));

  return noStore(NextResponse.json({ ok: true, enquiryId: enquiry.id }, { status: 201 }));
}
