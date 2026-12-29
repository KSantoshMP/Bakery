import Link from "next/link";
import { notFound } from "next/navigation";
import { products, formatPrice } from "@/lib/products";
import ProductGallery from "@/components/ProductGallery";
import AddToBag from "@/components/AddToBag";
import Accordion from "@/components/Accordion";
import ProductCard from "@/components/ProductCard";

export function generateStaticParams() {
  return products.map(p => ({ id: p.id }));
}

export function generateMetadata({ params }) {
  const p = products.find(x => x.id === params.id);
  return { title: p ? `${p.name} — Maison Crème` : "Maison Crème" };
}

export default function ProductDetail({ params }) {
  const p = products.find(x => x.id === params.id);
  if (!p) notFound();

  /* Highlights are derived from the catalogue copy itself (p.note), so no
     new claims are introduced. */
  const highlights = p.note
    .split("·")
    .map(s => s.trim())
    .filter(Boolean)
    .map(s => s.charAt(0).toUpperCase() + s.slice(1));

  /* Same category first, then a little of everything else. */
  const related = [
    ...products.filter(x => x.category === p.category && x.id !== p.id),
    ...products.filter(x => x.category !== p.category),
  ].slice(0, 4);

  return (
    <div className="pd-page">
      <nav className="container pd-breadcrumb pd-rise" aria-label="Breadcrumb">
        <ol>
          <li>
            <Link href="/">Home</Link>
          </li>
          <li>
            <Link href="/cakes">Cakes</Link>
          </li>
          <li>
            <span aria-current="page">{p.name}</span>
          </li>
        </ol>
      </nav>

      <section className="container pd-layout">
        {/* Left: manual image gallery (the only automatic slider on the
            site is the homepage hero). */}
        <ProductGallery product={p} />

        {/* Right: product information + purchase controls. */}
        <div className="pd-info">
          <div className="pd-rise" style={{ "--d": ".12s" }}>
            <span className="eyebrow">
              {p.category} · {p.tag}
            </span>
            <h1>{p.name}</h1>
            <div className="pd-price-row">
              <p className="pd-price">{formatPrice(p.price)}</p>
              <span className="pd-status">
                <i />
                {p.tag}
              </span>
            </div>
          </div>

          <div className="pd-rise" style={{ "--d": ".18s" }}>
            <p className="pd-desc">
              {p.note}. Prepared fresh for your table — contact the bakery to
              confirm sizes, ingredients and lead time.
            </p>
            <div className="pd-highlights">
              {highlights.map(h => (
                <span key={h}>{h}</span>
              ))}
            </div>
          </div>

          <AddToBag product={p} />
        </div>
      </section>

      {/* Elegant accordion details. Only claims the site already makes
          are repeated here — nothing is invented. */}
      <section
        className="container pd-details pd-rise"
        style={{ "--d": ".32s" }}
        aria-label="Product details"
      >
        <Accordion id="the-bake" title="The bake" defaultOpen>
          <p>
            {p.name} — {p.note.toLowerCase()}. Like everything at the counter,
            it is made fresh, finished by hand and meant for the day it is
            enjoyed. Contact the bakery to confirm sizes, ingredients and lead
            time.
          </p>
        </Accordion>
        <Accordion id="ingredients" title="Ingredients & allergens">
          <p>
            Please confirm allergen information with the bakery before
            ordering. Ingredient details for this bake are confirmed at the
            time of your order, so nothing is guessed — tell us about any
            allergies and we will check with the kitchen.
          </p>
        </Accordion>
        <Accordion id="storage" title="Storage & serving">
          <p>
            Serving and storage guidance for {p.name} is shared when your order
            is confirmed, so the bake is at its best at the moment you share
            it.
          </p>
        </Accordion>
        <Accordion id="ordering" title="Ordering & delivery">
          <p>
            Choose pickup or delivery when you order. Orders are placed as an
            enquiry on WhatsApp — final price and availability are confirmed
            by the bakery, and payment details are settled directly with them.
          </p>
          <p>
            We recommend booking at least 48 hours ahead for celebrations.
            The bakery is open every day, 10 AM – 9 PM.
          </p>
        </Accordion>
      </section>

      {/* Related cakes (reuses the existing ProductCard). */}
      <section className="container section">
        <div className="section-head pd-rise" style={{ "--d": ".4s" }}>
          <div>
            <span className="eyebrow">A LITTLE MORE TO LOVE</span>
            <h2>
              You may also <em>love.</em>
            </h2>
          </div>
          <Link className="text-link" href="/cakes">
            View all cakes ↗
          </Link>
        </div>
        <div className="product-grid">
          {related.map(x => (
            <ProductCard key={x.id} product={x} />
          ))}
        </div>
      </section>
    </div>
  );
}
