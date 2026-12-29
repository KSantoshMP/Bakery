"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { heroSlides } from "@/lib/heroSlides";

/* AUTOPLAY_MS must match --hero-auto in app/globals.css (dot progress fill). */
const AUTOPLAY_MS = 5000;
const FADE_MS = 900;

/* Promotional content (copy, CTAs, imagery) is configured in lib/heroSlides.js. */
const slides = heroSlides;

export default function HeroCarousel() {
  const [index, setIndex] = useState(0);
  const [ghost, setGhost] = useState(null); // outgoing slide, cross-fades away
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);

  const remaining = useRef(AUTOPLAY_MS); // ms left on the current slide timer
  const manual = useRef(false); // navigation was user-triggered → reset timer
  const touch = useRef(null); // swipe gesture tracking

  const total = slides.length;

  /* Pause continuous motion when the visitor prefers reduced motion. */
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    if (mq.addEventListener) mq.addEventListener("change", sync);
    else mq.addListener(sync); // older Safari
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", sync);
      else mq.removeListener(sync);
    };
  }, []);

  /* Remove the outgoing photo once its fade has finished. */
  useEffect(() => {
    if (ghost === null) return;
    const t = setTimeout(() => setGhost(null), FADE_MS);
    return () => clearTimeout(t);
  }, [ghost]);

  /* Autoplay: pause/resume keeps the remaining time; manual nav resets it. */
  useEffect(() => {
    if (paused || reduced) return;
    const budget = remaining.current;
    const started = Date.now();
    let fired = false;
    const timer = setTimeout(() => {
      fired = true;
      advance(1);
    }, budget);
    return () => {
      clearTimeout(timer);
      if (manual.current) {
        manual.current = false;
        remaining.current = AUTOPLAY_MS;
      } else if (fired) {
        remaining.current = AUTOPLAY_MS;
      } else {
        remaining.current = Math.max(0, budget - (Date.now() - started));
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, paused, reduced]);

  function advance(dir) {
    remaining.current = AUTOPLAY_MS;
    manual.current = true;
    setGhost(index);
    setIndex((i) => (i + dir + total) % total);
  }

  function jumpTo(i) {
    if (i === index) return;
    remaining.current = AUTOPLAY_MS;
    manual.current = true;
    setGhost(index);
    setIndex(i);
  }

  /* Only pause on hover for devices that can actually hover. */
  const hoverCapable = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(hover: hover)").matches;

  function onTouchStart(e) {
    const t = e.touches[0];
    touch.current = { x: t.clientX, y: t.clientY };
  }

  function onTouchEnd(e) {
    if (!touch.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touch.current.x;
    const dy = t.clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      advance(dx < 0 ? 1 : -1);
    }
  }

  const s = slides[index];
  const prev = ghost !== null ? slides[ghost] : null;
  /* Alternate the pan direction so each slide moves differently. */
  const ken = index % 2 === 0 ? "ken-right" : "ken-left";

  return (
    <section
      className={"hero-stage" + (paused ? " paused" : "")}
      aria-label="Featured bakery promotions"
      onMouseEnter={() => hoverCapable() && setPaused(true)}
      onMouseLeave={() => hoverCapable() && setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div className="hero container">
        {/* Left: copy. key={index} remounts the block so the staggered
            entrance animations replay on every slide change. */}
        <div className="hero-copy" key={index}>
          <span className="eyebrow hero-eyebrow">{s.eyebrow}</span>
          <h1>
            {s.title}
            <br />
            <em>{s.accent}</em>
          </h1>
          <p>{s.copy}</p>
          <div className="actions">
            <Link className="button dark hero-cta" href={s.cta.primary.href}>
              {s.cta.primary.label} <ArrowUpRight size={15} />
            </Link>
            <Link className="text-link" href={s.cta.secondary.href}>
              {s.cta.secondary.label} ↗
            </Link>
          </div>
          <div className="hero-meta">
            <span>✳ LOVED LOCALLY. BAKED DAILY.</span>
            <span>
              0{index + 1} <i>/ 0{total}</i>
            </span>
          </div>
        </div>

        {/* Right: asymmetric multi-image composition. Stable keys keep these
            nodes mounted across slide changes so animations never restart. */}
        <div className="hero-visual" key="visual">
          <div className="hero-photo-frame" key="frame">
            {prev && (
              <img
                key={"ghost-" + ghost}
                className="hero-photo hero-photo-ghost"
                src={prev.image}
                alt=""
                aria-hidden="true"
              />
            )}
            <img
              key={index}
              className={"hero-photo " + ken}
              src={s.image}
              alt={s.alt}
              fetchPriority="high"
            />
            <span className="photo-caption" key="caption">{s.tag}</span>
          </div>

          {/* Stable nodes: src swaps in place so the photos never blank out
              mid-carousel and the floating motion never restarts. */}
          <figure className="hero-float hero-float-a" key="float-a">
            <img src={s.side[0].src} alt={s.side[0].alt} loading="lazy" />
            <figcaption>{s.side[0].label}</figcaption>
          </figure>
          <figure className="hero-float hero-float-b" key="float-b">
            <img src={s.side[1].src} alt={s.side[1].alt} loading="lazy" />
            <figcaption>{s.side[1].label}</figcaption>
          </figure>

          <div className="hero-orbit" key="orbit">
            BAKED<br />WITH<br />
            <b>♡</b>
            <br />CARE
          </div>
          <div className="hero-side-note" key="note">A LITTLE MAGIC IN EVERY BITE</div>
        </div>

        <div className="hero-controls" key="controls">
          <div className="hero-dots" key="dots">
            {slides.map((x, i) => (
              <button
                key={x.tag}
                aria-label={"Show slide " + (i + 1)}
                aria-current={index === i}
                className={index === i ? "active" : ""}
                onClick={() => jumpTo(i)}
              >
                {i === index && <i />}
              </button>
            ))}
          </div>
          <div className="hero-arrows" key="arrows">
            <button aria-label="Previous slide" onClick={() => advance(-1)}>
              <ArrowLeft size={17} />
            </button>
            <button aria-label="Next slide" onClick={() => advance(1)}>
              <ArrowRight size={17} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
