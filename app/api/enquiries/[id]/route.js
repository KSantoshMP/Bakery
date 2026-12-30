import { NextResponse } from "next/server";
import { listEnquiries, saveEnquiries, logAudit, ENQUIRY_STATUSES } from "@/lib/db";
import { requireAdmin } from "@/lib/token";
import { bad, noStore, sameOrigin } from "@/lib/http";
import { oneOf } from "@/lib/validate";

export const dynamic = "force-dynamic";

/* ADMIN: move an enquiry through its workflow. */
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

  const status = oneOf(body.status, ENQUIRY_STATUSES);
  if (!status) return bad("status must be one of: " + ENQUIRY_STATUSES.join(", "));

  const enquiries = await listEnquiries();
  const idx = enquiries.findIndex(e => e.id === params.id);
  if (idx < 0) return bad("Enquiry not found", 404);

  enquiries[idx] = { ...enquiries[idx], status, updatedAt: new Date().toISOString() };
  await saveEnquiries(enquiries);
  await logAudit("enquiry.status", { user: session.sub, id: params.id, status });

  return noStore(NextResponse.json({ ok: true, enquiry: enquiries[idx] }));
}

/* ADMIN: delete an enquiry. */
export async function DELETE(request, { params }) {
  const session = await requireAdmin(request);
  if (!session) return bad("Admin session required", 401);
  if (!sameOrigin(request)) return bad("Cross-origin request blocked", 403);

  const enquiries = await listEnquiries();
  const next = enquiries.filter(e => e.id !== params.id);
  if (next.length === enquiries.length) return bad("Enquiry not found", 404);
  await saveEnquiries(next);
  await logAudit("enquiry.delete", { user: session.sub, id: params.id });

  return noStore(NextResponse.json({ ok: true }));
}
