"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MessageCircle, Minus, Plus } from "lucide-react";
import { formatPrice } from "@/lib/products";
import { WHATSAPP_NUMBER, ORDER_ENQUIRY_NOTE } from "@/lib/config";

const MAX_QTY = 9;

/* Detail-page purchase panel — the companion to ProductCard.

   It writes the SAME "bakery-cart" localStorage the cart page reads
   (items keep the {…product, quantity} shape), so the existing bag
   architecture is untouched. Added here: a quantity selector, an
   optional cake message and a fulfilment preference that ride along in
   the WhatsApp enquiry. No checkout or payment is claimed — the order
   flow stays the honest enquiry pattern used across the site. */
export default function AddToBag({ product }) {
  const [qty, setQty] = useState(1);
  const [message, setMessage] = useState("");
  const [fulfilment, setFulfilment] = useState("Pickup");
  const [added, setAdded] = useState(false);
  const timer = useRef(null);

  /* Size selection is data-driven: only products that carry REAL size
     pricing render selectable chips (and the item total then uses the
     chosen size's price). No size data → sizes are clearly shown as
     confirmed on enquiry, never a made-up price. */
  const sizes = product.sizes || null;
  const [size, setSize] = useState(sizes ? sizes[0].label : "");
  const unit = sizes
    ? (sizes.find(s => s.label === size)?.price ?? product.price)
    : product.price;

  /* One toast timeout at a time; cleared on unmount (no stray timers). */
  useEffect(() => () => clearTimeout(timer.current), []);

  function add() {
    const c = JSON.parse(localStorage.getItem("bakery-cart") || "[]");
    const found = c.find(x => x.id === product.id);
    if (found) found.quantity += qty;
    else c.push({ ...product, quantity: qty });
    localStorage.setItem("bakery-cart", JSON.stringify(c));
    clearTimeout(timer.current);
    setAdded(true);
    timer.current = setTimeout(() => setAdded(false), 3600);
  }

  function orderWhatsApp() {
    const lines = [
      "Hello! I'd like to order:",
      product.name + " × " + qty + " — " + formatPrice(unit * qty),
    ];
    if (message.trim()) lines.push('Cake message: "' + message.trim() + '"');
    lines.push("Prefer: " + fulfilment.toLowerCase());
    window.open(
      "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(lines.join("\n")),
      "_blank"
    );
  }

  const step = d => setQty(q => Math.min(MAX_QTY, Math.max(1, q + d)));
  const total = unit * qty;

  return (
    <div className="pd-purchase pd-rise" style={{ "--d": ".26s" }}>
      {sizes ? (
        <div className="pd-sizes" role="radiogroup" aria-label="Size">
          {sizes.map(s => (
            <button
              key={s.label}
              type="button"
              role="radio"
              aria-checked={size === s.label}
              className={"chip" + (size === s.label ? " selected" : "")}
              onClick={() => setSize(s.label)}
            >
              {s.label} · {formatPrice(s.price)}
            </button>
          ))}
        </div>
      ) : (
        <p className="pd-sizes-note">
          Weights &amp; servings for this bake are confirmed on enquiry —{" "}
          <Link className="text-link" href="/booking">
            tell us what you need ↗
          </Link>
        </p>
      )}

      <div className="choices two pd-fulfil" role="radiogroup" aria-label="Fulfilment">
        {["Pickup", "Delivery"].map(f => (
          <button
            key={f}
            type="button"
            role="radio"
            aria-checked={fulfilment === f}
            className={fulfilment === f ? "selected" : ""}
            onClick={() => setFulfilment(f)}
          >
            {f}
          </button>
        ))}
      </div>

      <label className="pd-field">
        CAKE MESSAGE — OPTIONAL
        <input
          maxLength={45}
          value={message}
          onChange={e => setMessage(e.target.value)}
          placeholder="Happy birthday, Anya!"
        />
      </label>

      <div className="pd-buy">
        <div className="pd-qty" aria-label="Quantity">
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="Decrease quantity"
            disabled={qty <= 1}
          >
            <Minus size={14} />
          </button>
          <b aria-live="polite">{qty}</b>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label="Increase quantity"
            disabled={qty >= MAX_QTY}
          >
            <Plus size={14} />
          </button>
        </div>
        <button className="button dark pd-add" onClick={add}>
          Add to bag — {formatPrice(total)}
        </button>
      </div>

      <div className="pd-total">
        <span>
          Item total ({qty} × {formatPrice(unit)})
        </span>
        <b>{formatPrice(total)}</b>
      </div>

      <button className="button pd-wa" onClick={orderWhatsApp}>
        <MessageCircle size={15} /> Order on WhatsApp
      </button>
      <p className="pd-enquiry muted">{ORDER_ENQUIRY_NOTE}</p>

      {/* Mobile sticky purchase bar — same add() source of truth.
          Hidden on desktop via CSS (display:none above 760px). */}
      <div className="pd-sticky" aria-label="Quick purchase">
        <div>
          <b>{product.name}</b>
          <span>{formatPrice(total)}</span>
        </div>
        <button className="button dark" onClick={add}>
          Add to bag
        </button>
      </div>

      {/* Inline toast feedback (replaces the old alert) */}
      {added && (
        <p className="pd-toast" role="status">
          Added to your bag ✓ <Link href="/cart">View bag ↗</Link>
        </p>
      )}
    </div>
  );
}
