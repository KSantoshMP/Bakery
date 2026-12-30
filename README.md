# Maison Crème — Bakery Luxe

A premium bakery storefront **with a protected serverless backend and an admin console**.
Next.js 14 (App Router) · React 18 · Lucide icons · **zero backend npm dependencies**.

## Pages
Storefront: Home (auto-playing hero carousel), Cake Collection, Product Detail (manual gallery + lightbox + sticky purchase bar), Custom Cake Booking, Other Treats, About, Gallery, Contact, Cart and the `/wireframes` overview.
Admin console: `/admin` (Dashboard), `/admin/products`, `/admin/orders`, `/admin/enquiries` — sign in at `/admin/login`.

## Run locally
```bash
npm install
npm run dev
```
- Storefront: http://localhost:3000
- Admin console: http://localhost:3000/admin — default credentials `admin@maisoncreme.test` / `Cream-Admin-2026!` — full setup and every configuration detail in **docs/ADMIN_GUIDE.md**.

## Architecture — protected, superfast, scalable
```
Browser ──► Next.js 14 App Router (Vercel)
             ├─ Storefront pages (static, from lib/products.js)
             ├─ Edge middleware (/admin/* presence check → login)
             ├─ /admin panel (server-verified HMAC session + client views)
             └─ /api/* route handlers (Node runtime)
                  ├─ auth: login/logout/me — scrypt + timing-safe, rate-limited
                  ├─ products/orders/enquiries/stats — validated, audit-logged
                  └─ storage adapter
                        ├─ Upstash Redis REST (durable, multi-instance)  ← env vars
                        └─ in-memory, seeded from the catalogue (zero config)
```

- **Protected** — HMAC-SHA256 signed HttpOnly/SameSite=Strict cookies (Web Crypto, verified in middleware + layout + every route), scrypt password hashing, per-IP rate limits, same-origin CSRF checks, full input validation, security headers (CSP/HSTS/nosniff/DENY) and an audit trail.
- **Superfast** — static storefront, ETag + CDN-cached catalogue API, dependency-free handlers (instant serverless cold starts).
- **Scalable** — stateless signed sessions + the Upstash Redis REST driver share one durable store across every instance; swap drivers with two env vars, no code changes.

## Environment variables (all optional)
| Variable | Purpose |
| --- | --- |
| `ADMIN_EMAIL` | Admin login email (default `admin@maisoncreme.test`) |
| `ADMIN_PASSWORD_HASH` | scrypt hash `salt:hash` — replaces the demo password (guide shows the generator command) |
| `ADMIN_SESSION_SECRET` | HMAC signing key for session cookies (32+ random chars) |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Durable, multi-instance storage |

Details, login flow, API reference and troubleshooting: **docs/ADMIN_GUIDE.md**.

## Deployment (Vercel)
The project deploys from this repository; set the env vars above in Project → Settings → Environment Variables and redeploy. Data persists only with the Upstash variables set — otherwise the store is in-memory per instance (fine for demos).

## Replace before launch
Replace Maison Crème branding, demo products/photos/prices, the placeholder WhatsApp number `91XXXXXXXXXX` in `lib/config.js` and the cart/booking/footer links, bakery address/phone/hours. Set the admin credentials env vars (see the production checklist in docs/ADMIN_GUIDE.md). Verify ingredients, allergens, lead times, delivery zones and prices. Hero slide 3's photograph is "Three-tier white cake with pink flowers and gold brushstrokes" by @dalspictures on Unsplash — replace it with your own custom-cake photography before launch.

## Order flow (unchanged honesty)
Cart and booking still hand off to WhatsApp enquiries — but each submission is also mirrored into the backend, so orders and custom-cake leads appear instantly in the admin panel. No payment gateway is claimed.
