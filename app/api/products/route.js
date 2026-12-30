import { NextResponse } from "next/server";
import { listProducts, saveProducts, logAudit } from "@/lib/db";
import { requireAdmin } from "@/lib/token";
import { bad, noStore, sameOrigin, weakHash } from "@/lib/http";
import { vStr, vPrice, vUrl, slugify } from "@/lib/validate";

export const dynamic = "force-dynamic";

/* Catalogue GET — ETag + a short CDN cache window keep repeat reads
   instant (s-maxage 60s + stale-while-revalidate). Anonymous callers
   receive only VISIBLE products; an authenticated admin session receives
   the full list (including hidden ones, so they can be re-shown). */
export async function GET(request) {
  const session = await requireAdmin(request);
  const products = await listProducts();
  const result = session ? products : products.filter(p => p.active !== false);
  const body = JSON.stringify({ products: result, count: result.length });
  const etag = 'W/"' + weakHash(body) + '"';
  if (request.headers.get("if-none-match") === etag) {
    return new NextResponse(null, { status: 304, headers: { ETag: etag } });
  }
  const res = new NextResponse(body, {
    status: 200,
    headers: {
      "content-type": "application/json",
      ETag: etag,
      // admin responses must never be cached at the edge
      "Cache-Control": session
        ? "no-store"
        : "public, max-age=0, s-maxage=60, stale-while-revalidate=300",
    },
  });
  return res;
}

/* ADMIN: create a product. */
export async function POST(request) {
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

  const name = vStr(body.name, { min: 2, max: 80 });
  const note = vStr(body.note, { min: 2, max: 200 });
  const category = vStr(body.category, { min: 2, max: 40 });
  const price = vPrice(body.price);
  const image = vUrl(body.image);
  if (!name || !note || !category || price === null || !image) {
    return bad("name, note, category, price and image (http/https URL) are required");
  }
  const tag = vStr(body.tag, { max: 24 }) || "New";

  const galleryInput = Array.isArray(body.gallery) ? body.gallery : [];
  const gallery = [image]
    .concat(galleryInput.map(g => vUrl(g)))
    .filter(Boolean)
    .filter((u, i, a) => a.indexOf(u) === i)
    .slice(0, 6);

  let id = slugify(body.id || name);
  const products = await listProducts();
  if (products.some(p => p.id === id)) {
    id = id + "-" + Math.random().toString(36).slice(2, 6);
  }

  const product = {
    id,
    name,
    category,
    note,
    tag,
    price,
    image,
    gallery,
    active: body.active === false ? false : true,
  };
  products.push(product);
  await saveProducts(products);
  await logAudit("product.create", { user: session.sub, id, name });

  return noStore(NextResponse.json({ ok: true, product }, { status: 201 }));
}
