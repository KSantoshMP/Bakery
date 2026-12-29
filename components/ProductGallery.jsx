"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";

/* Product detail image gallery.

   Deliberately MANUAL: visitors choose photographs with the thumbnails
   or the prev/next arrows, and tapping the main frame opens an accessible
   lightbox. It must never advance on a timer — the homepage
   HeroCarousel is the only automatic slider on this site. */
export default function ProductGallery({ product }) {
  const photos =
    product.gallery && product.gallery.length ? product.gallery : [product.image];
  const total = photos.length;

  const [active, setActive] = useState(0);
  const [box, setBox] = useState(false); // lightbox open?

  const closeRef = useRef(null);
  const openerRef = useRef(null);

  const next = () => setActive(a => (a + 1) % total);
  const prev = () => setActive(a => (a - 1 + total) % total);

  /* Lightbox lifecycle: ESC/arrow keys, scroll lock, focus in/out.
     key={active} on the img remounts it so the fade replays per photo. */
  useEffect(() => {
    if (!box) return;
    const onKey = e => {
      if (e.key === "Escape") setBox(false);
      else if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    if (closeRef.current) closeRef.current.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      if (openerRef.current) openerRef.current.focus();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [box]);

  const img = photos[active];
  const alt = `${product.name} — photograph ${active + 1} of ${total}`;

  return (
    <div className="pg pd-rise" style={{ "--d": ".05s" }}>
      <div className="pg-main">
        <button
          ref={openerRef}
          type="button"
          className="pg-zoom"
          onClick={() => setBox(true)}
          aria-label={`Open enlarged view of photograph ${active + 1} of ${total}`}
        >
          <img key={active} src={img} alt={alt} fetchPriority="high" />
        </button>

        {total > 1 && (
          <>
            <button
              type="button"
              className="pg-nav pg-prev"
              onClick={prev}
              aria-label="Previous photograph"
            >
              <ArrowLeft size={16} />
            </button>
            <button
              type="button"
              className="pg-nav pg-next"
              onClick={next}
              aria-label="Next photograph"
            >
              <ArrowRight size={16} />
            </button>
          </>
        )}

        <span className="pg-count" aria-hidden="true">
          PHOTO {active + 1} / {total}
        </span>
      </div>

      {total > 1 && (
        <div className="pg-thumb" role="group" aria-label={`${product.name} photographs`}>
          {photos.map((src, i) => (
            <button
              type="button"
              key={src + "-" + i}
              className={i === active ? "active" : ""}
              onClick={() => setActive(i)}
              aria-label={`Show photograph ${i + 1} of ${total}`}
              aria-current={i === active}
            >
              <img src={src} alt="" aria-hidden="true" loading="lazy" />
            </button>
          ))}
        </div>
      )}

      {/* Accessible enlarged lightbox */}
      {box && (
        <div
          className="pg-box"
          role="dialog"
          aria-modal="true"
          aria-label={`${product.name} — enlarged photograph`}
        >
          <button
            ref={closeRef}
            type="button"
            className="pg-box-close"
            onClick={() => setBox(false)}
            aria-label="Close enlarged view"
          >
            <X size={20} />
          </button>
          <button
            type="button"
            className="pg-box-nav pg-box-prev"
            onClick={prev}
            aria-label="Previous photograph"
          >
            <ArrowLeft size={20} />
          </button>
          <figure className="pg-box-frame">
            <img key={active} src={img} alt={alt} />
            <figcaption>
              {product.name} — {active + 1} of {total}
            </figcaption>
          </figure>
          <button
            type="button"
            className="pg-box-nav pg-box-next"
            onClick={next}
            aria-label="Next photograph"
          >
            <ArrowRight size={20} />
          </button>
        </div>
      )}
    </div>
  );
}
