# Maison Crème — Admin Panel Guide

Everything you need to open, sign in to, configure and operate the Maison Crème admin console — plus every detail about the backend that powers it.

---

## 1. How to open the admin panel

| Environment | Address |
| --- | --- |
| Local development | `http://localhost:3000/admin` |
| Production (Vercel) | `https://YOUR-DEPLOYMENT.vercel.app/admin` (use your real deployment URL) |

Open either address in any browser. The full flow:

1. Visit **`/admin`** (or any admin page such as `/admin/orders`).
2. If you are not signed in, you are automatically redirected to **`/admin/login`**.
3. Enter your **email** and **password** on the split-screen sign-in page and press **Sign in**.
4. You land on the **Dashboard** ("The morning briefing").

Sign out at any time with the **Sign out** button at the bottom of the left sidebar.

Handy pages:

- `/admin` — Dashboard (counts, revenue, recent activity)
- `/admin/products` — Catalogue manager (create / edit / hide / delete products)
- `/admin/orders` — Order book (New → Confirmed → Fulfilled / Cancelled)
- `/admin/enquiries` — Custom cake enquiry inbox (New → In touch → Booked / Closed)
- `/admin/login` — Sign-in page

The storefront header/footer are hidden on all `/admin/*` pages so the console has its own full-screen shell.

---

## 2. Default credentials (change before launch!)

The site ships with demo credentials that work **immediately, with zero configuration**:

```
Email:    admin@maisoncreme.test
Password: Cream-Admin-2026!
```

These defaults exist so you can log in straight away. **Change them before the site goes live**, using the environment variables in section 3.

> The password is never stored in plain text server-side: the login route compares it in constant time (SHA-256 digests + `timingSafeEqual`) so an attacker cannot measure response times to guess it.

---

## 3. Environment variables — every required detail

All configuration is done through environment variables. **None are required to run** — the panel works with the defaults above. Every one you set makes the deployment more yours.

### Where to set them

**Local development** — create a file named `.env.local` in the project root (it is git-ignored):

```
ADMIN_EMAIL=you@yourdomain.com
ADMIN_PASSWORD_HASH=278f6c...:a1b2c3...
ADMIN_SESSION_SECRET=long-random-string-here
UPSTASH_REDIS_REST_URL=https://your-db.upstash.io
UPSTASH_REDIS_REST_TOKEN=AX...your-token...
```

Then `npm run dev` picks them up automatically.

**Production (Vercel)** — Vercel dashboard → your **Bakery** project → **Settings → Environment Variables** → add each variable → **Redeploy** so the running functions pick them up.

### The variables

| Variable | Required? | What it does | Default |
| --- | --- | --- | --- |
| `ADMIN_EMAIL` | recommended | The login email address. | `admin@maisoncreme.test` |
| `ADMIN_PASSWORD_HASH` | recommended | A scrypt hash of the password you want. When set, it **replaces** the demo password. | (demo password active) |
| `ADMIN_SESSION_SECRET` | recommended | The HMAC signing key for session cookies. Any long random string (32+ chars). | a built-in dev secret — the login response shows a warning while it is in use |
| `UPSTASH_REDIS_REST_URL` | optional | Enables durable, multi-instance data storage (see section 5). | unset = in-memory mode |
| `UPSTASH_REDIS_REST_TOKEN` | optional | The Upstash access token matching the URL above. | unset = in-memory mode |

### Generating a new password hash

To set your own password, generate its hash and copy the output:

**Windows (PowerShell):**

```powershell
node -e "const{randomBytes,scryptSync}=require('node:crypto');const s=randomBytes(16),h=scryptSync(process.argv[1],s,64,{N:16384,r:8,p:1});console.log(s.toString('hex')+':'+h.toString('hex'))" "YourNewPasswordHere"
```

**macOS / Linux:**

```bash
node -e 'const{randomBytes,scryptSync}=require("node:crypto");const s=randomBytes(16),h=scryptSync(process.argv[1],s,64,{N:16384,r:8,p:1});console.log(s.toString("hex")+":"+h.toString("hex"))' "YourNewPasswordHere"
```

Put the printed `salt:hash` value into `ADMIN_PASSWORD_HASH`. The hash format is `<salt-hex>:<hash-hex>` with scrypt parameters N=16384, r=8, p=1, key length 64 — the same parameters the backend uses to verify.

### Generating a session secret

Any of these works:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

---

## 4. What the admin panel does — a tour

### Dashboard (`/admin`)
- **New / Confirmed / Fulfilled orders** and **new enquiries** count cards.
- **Confirmed revenue** — the sum of `confirmed + fulfilled` order totals.
- **Products** — active vs total, plus the storage mode (`memory` or `redis`).
- **Recent activity** — the last 200 admin actions (logins, logouts, product edits, status changes) with timestamps.

### Products (`/admin/products`)
- Full catalogue table with photo, category, price, tag and visibility.
- **New product** — modal form: name, category, price (₹), tag, short note, main image URL, extra gallery URLs (one per line), visible/hidden. The product ID is generated automatically from the name.
- **Edit** — the same modal pre-filled.
- **Shown / Hidden** — one click toggles whether the product appears in the public catalogue API.
- **Delete** — with a confirmation prompt.

> Note: edits are stored through `/api/products`, the managed (headless) catalogue. The static storefront pages still build from `lib/products.js` — see section 7.

### Orders (`/admin/orders`)
- Every bag a customer sends from the cart page is mirrored here the moment they click **Continue on WhatsApp** (items, quantities, total, time, source).
- Filter tabs: All / New / Confirmed / Fulfilled / Cancelled.
- **Confirm** → **Fulfilled** workflow buttons, **Cancel**, and **Delete**.

### Enquiries (`/admin/enquiries`)
- Every custom-cake booking form submission (shape, flavour, weight, design, cake message, preferred date, customer name/phone, estimated price).
- Filter tabs: All / New / In touch / Booked / Closed.
- **In touch → Booked → Closed** workflow, and **Delete**.

---

## 5. Data persistence — memory vs Redis (important)

The backend ships with a **storage adapter with two drivers**:

| Mode | When active | Behaviour |
| --- | --- | --- |
| **Memory** (default) | No Upstash env vars set | Works instantly, zero config. Data lives per serverless instance — on Vercel, additions/edits can reset when an instance recycles (cold start / redeploy). |
| **Redis** (production) | `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` set | Durable — data survives restarts and is shared by every instance. |

The sidebar badge always shows which mode is running: **REDIS · PERSISTED** or **MEMORY · VOLATILE**.

### Enabling durable Redis (free tier, ~5 minutes)

1. Create a free account at **upstash.com** → **Redis** → **Create database** (name it e.g. `bakery`).
2. In the database page, scroll to **REST API** and select it. Copy:
   - the REST URL → your `UPSTASH_REDIS_REST_URL`
   - the token → your `UPSTASH_REDIS_REST_TOKEN`
3. Add both to Vercel → Settings → Environment Variables, and to `.env.local` for dev.
4. Redeploy. The badge in the admin sidebar flips to **REDIS · PERSISTED**.

No database migration, no SQL, no extra npm dependency — the adapter talks to Redis over plain HTTPS.

---

## 6. How orders and enquiries reach the panel

Nothing about the customer-facing experience changed — the storefront still uses the honest WhatsApp-enquiry pattern:

1. **Cart page** — when the customer clicks **Continue on WhatsApp**, the bag is silently mirrored to `POST /api/orders` (fire-and-forget with `keepalive`, so the WhatsApp handoff completes normally even if the API is unreachable).
2. **Booking form** — when the customer clicks **Send enquiry on WhatsApp**, the full cake specification is mirrored to `POST /api/enquiries`.
3. The admin panel reads them from the session-protected `GET /api/orders` and `GET /api/enquiries`.

Both public endpoints are rate-limited (12 orders/min and 8 enquiries/min per IP) and fully input-validated.

---

## 7. The storefront vs the managed catalogue

Two catalogues exist side by side, deliberately:

- **Storefront pages** (`/`, `/cakes`, `/cakes/[id]`, …) are statically built from `lib/products.js` — fast, cacheable, and untouched by this work.
- **The managed catalogue** (`/api/products`) is served from the storage adapter and editable in the admin panel (with ETag + CDN caching for readers).

To make the storefront render the managed catalogue later, replace the `import { products } from "@/lib/products"` in `app/cakes/page.jsx` etc. with a fetch from `/api/products` — the JSON shape is identical.

---

## 8. API reference

| Method & path | Access | Purpose |
| --- | --- | --- |
| `POST /api/auth/login` | public, rate-limited 5/10min/IP | Sign in, sets HttpOnly session cookie |
| `POST /api/auth/logout` | session | Clears the session |
| `GET /api/auth/me` | any | Session probe |
| `GET /api/products` | public, ETag + CDN cached | Managed catalogue (visible items) |
| `POST /api/products` | admin | Create product |
| `PUT /api/products/:id` | admin | Update product / toggle visibility |
| `DELETE /api/products/:id` | admin | Delete product |
| `GET /api/orders` | admin | Order book |
| `POST /api/orders` | public, rate-limited 12/min/IP | Record a cart order |
| `PATCH /api/orders/:id` | admin | Change status |
| `DELETE /api/orders/:id` | admin | Delete order |
| `GET /api/enquiries` | admin | Enquiry inbox |
| `POST /api/enquiries` | public, rate-limited 8/min/IP | Record a booking enquiry |
| `PATCH /api/enquiries/:id` | admin | Change status |
| `DELETE /api/enquiries/:id` | admin | Delete enquiry |
| `GET /api/stats` | admin | Dashboard aggregates |

Scripted example (useful after deploying):

```bash
curl -X POST https://YOUR-DEPLOYMENT.vercel.app/api/auth/login \
  -H "content-type: application/json" \
  -c cookies.txt \
  -d '{"email":"admin@maisoncreme.test","password":"Cream-Admin-2026!"}'
curl -b cookies.txt https://YOUR-DEPLOYMENT.vercel.app/api/stats
```

---

## 9. Security architecture (what protects the panel)

- **Sessions**: HMAC-SHA256 signed tokens (Web Crypto), stored in an **HttpOnly** cookie — JavaScript on the page can never read it; **SameSite=Strict** blocks cross-site requests; **Secure** in production; **8-hour expiry**.
- **Verification in depth**: Edge middleware checks cookie presence for a fast redirect; the admin layout and *every* admin API route cryptographically verify the signature.
- **Passwords**: scrypt hashing with per-password salt; constant-time comparisons everywhere.
- **Rate limiting**: login is capped at 5 attempts / 10 minutes / IP, with a randomised delay on failure to blunt timing probes; public order/enquiry writes are capped per IP.
- **CSRF**: same-origin enforcement on every mutating admin route (plus SameSite cookies).
- **Input validation**: every field written to storage passes length/type/URL/enum guards first.
- **Security headers**: nosniff, DENY framing, strict referrer policy, permissions policy, HSTS and a CSP in production (`next.config.js`).
- **Audit trail**: the last 200 admin actions are recorded and shown on the dashboard.
- **Zero backend npm dependencies**: the whole API is plain Web APIs (`fetch`, Web Crypto) — nothing to exploit, nothing to update, fastest cold starts.

---

## 10. Production checklist

Before the site goes live:

- [ ] Set `ADMIN_EMAIL` to a real address.
- [ ] Generate and set `ADMIN_PASSWORD_HASH` (section 3) — the demo password stops working once this is set.
- [ ] Generate and set `ADMIN_SESSION_SECRET` (32+ random chars).
- [ ] Add the two `UPSTASH_*` variables so orders/enquiries/product edits persist (section 5).
- [ ] Replace the placeholder WhatsApp number `91XXXXXXXXXX` in `lib/config.js` and the cart/booking/footer links.
- [ ] Redeploy and verify the sidebar badge reads **REDIS · PERSISTED**.

---

## 11. Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| "Invalid email or password" | Wrong credentials, or you previously set `ADMIN_PASSWORD_HASH` — the demo password no longer applies. Regenerate the hash (section 3). |
| "Too many attempts…" | Login rate limit (5 per 10 min per IP). Wait 10 minutes or redeploy (resets in-memory limiter). |
| Orders/enquiries disappear after a while | You are in **MEMORY · VOLATILE** mode on serverless. Add the Upstash variables (section 5). |
| Signed out unexpectedly | Sessions last 8 hours by design; sign in again. |
| Locked out completely | Remove/blank `ADMIN_PASSWORD_HASH` (demo credentials return), set a new hash, redeploy. |
| Admin pages redirect in a loop | Ensure third-party cookies are allowed in the browser (the session cookie is first-party; extensions like aggressive privacy blockers can interfere). |

---

*Last updated with the backend + admin panel release. See README.md for the storefront architecture.*
