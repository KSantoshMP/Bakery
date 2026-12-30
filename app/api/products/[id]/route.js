import { NextResponse } from "next/server";
import { listProducts, saveProducts, logAudit, getProduct } from "@/lib/db";
import { requireAdmin } from "@/lib/token";
import { bad, noStore, sameOrigin } from "@/lib/http";
import { vStr, vPrice, vUrl } from "@/lib/validate";

export const dynamic = "force-dynamic";

/* PUBLIC: single product. */
export async function GET(request, { params }) {
  const product = await getProduct(params.id);
  if (!product || product.active === false) return bad("Product not found", 404);
  return noStore(NextResponse.json({ product }));
}

function readDraft(body, existing) {
  const name = vStr(body.name, { min: 2, max: 80 });
  const note = vStr(body.note, { min: 2, max: 200 });
  const category = vStr(body.category, { min: 2, max: 40 });
  const price = vPrice(body.price);
  const image = vUrl(body.image);
  if (!name || !note || !category || price === null || !image) return null;
  const galleryInput = Array.isArray(body.gallery) ? body.gallery : [];
  const gallery = [image]
    .concat(galleryInput.map(g => vUrl(g)))
    .filter(Boolean)
    .filter((u, i, a) => a.indexOf(u) === i)
    .slice(0, 6);
  return {
    name,
    note,
    category,
    price,
    image,
    gallery,
    tag: vStr(body.tag, { max: 24 }) || existing.tag || "New",
    active: body.active === false ? false : true,
  };
}

/* ADMIN: update a product (also used to show/hide it). */
export async function PUT(request, { params }) {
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

  const products = await listProducts();
  const idx = products.findIndex(p => p.id === params.id);
  if (idx < 0) return bad("Product not found", 404);

  const draft = readDraft(body, products[idx]);
  if (!draft) return bad("name, note, category, price and image (http/https URL) are required");

  const updated = { ...products[idx], ...draft, id: products[idx].id };
  products[idx] = updated;
  await saveProducts(products);
  await logAudit("product.update", { user: session.sub, id: params.id });

  return noStore(NextResponse.json({ ok: true, product: updated }));
}

/* ADMIN: remove a product. */
export async function DELETE(request, { params }) {
  const session = await requireAdmin(request);
  if (!session) return bad("Admin session required", 401);
  if (!sameOrigin(request)) return bad("Cross-origin request blocked", 403);

  const products = await listProducts();
  const next = products.filter(p => p.id !== params.id);
  if (next.length === products.length) return bad("Product not found", 404);
  await saveProducts(next);
  await logAudit("product.delete", { user: session.sub, id: params.id });

  return noStore(NextResponse.json({ ok: true }));
}
