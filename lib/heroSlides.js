/* Homepage hero slide configuration.

   All promotional text lives here — the HeroCarousel component only
   renders whatever this module exports, so copy, CTAs and imagery can be
   re-arranged without touching component code.

   Photographs reuse the site's existing Unsplash assets: the product
   catalogue in lib/products.js plus one editorial image already used on
   the homepage custom band. No new image sources are introduced. */

import { products } from "./products";

/* Larger render width for the main hero photograph. */
const heroSrc = (id, w = 1400) => {
  const p = products.find((x) => x.id === id);
  return p.image.replace("w=900", "w=" + w);
};

/* Editorial artisan-cake photograph already used by app/page.jsx. */
const artisanCake =
  "https://images.unsplash.com/photo-1535141192574-5d4897c12636?w=1400&q=82";

const orderNow = { label: "Order Now", href: "/cart" };

export const heroSlides = [
  {
    eyebrow: "SIGNATURE CAKES",
    title: "Every celebration",
    accent: "deserves something beautiful.",
    copy: "Hand-finished signature cakes, layered with care for the moments worth remembering.",
    cta: {
      primary: { label: "Explore Cakes", href: "/cakes" },
      secondary: orderNow,
    },
    image: heroSrc("truffle"),
    alt: "Signature chocolate truffle celebration cake",
    tag: "THE SIGNATURE EDIT",
    side: [
      {
        src: heroSrc("macarons", 420),
        alt: "Pastel macarons",
        label: "PASTEL MACARONS",
      },
      {
        src: heroSrc("berry", 420),
        alt: "Strawberry and cream cake",
        label: "STRAWBERRY SEASON",
      },
    ],
  },
  {
    eyebrow: "FRESHLY BAKED",
    title: "Freshness you can taste.",
    accent: "Love you can feel.",
    copy: "Baked at dawn in small batches — honest ingredients, a gentle hand, and nothing rushed.",
    cta: {
      primary: { label: "Discover Our Collection", href: "/cakes" },
      secondary: orderNow,
    },
    image: artisanCake,
    alt: "Artisan cake with delicate frosting",
    tag: "BAKED AT DAWN",
    side: [
      {
        src: heroSrc("velvet", 420),
        alt: "Red velvet cake",
        label: "RED VELVET",
      },
      {
        src: heroSrc("croissant", 420),
        alt: "Butter croissants",
        label: "BAKED AT DAWN",
      },
    ],
  },
  {
    eyebrow: "CUSTOM CREATIONS",
    title: "Your imagination,",
    accent: "our handmade creations.",
    copy: "Tell us the flavour and the feeling — we'll craft a one-of-a-kind cake that feels like yours.",
    cta: {
      primary: { label: "Create Your Cake", href: "/booking" },
      secondary: orderNow,
    },
    image: heroSrc("cupcakes"),
    alt: "Colourful bakery cupcakes",
    tag: "THE CUSTOM ATELIER",
    side: [
      {
        src: heroSrc("brownie", 420),
        alt: "Fudge brownie",
        label: "RICH & FUDGY",
      },
      {
        src: heroSrc("lemon", 420),
        alt: "Lemon tea cake",
        label: "CITRUS & LIGHT",
      },
    ],
  },
];
