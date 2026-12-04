# Nitro Fire BD — Free Fire Diamond Top-Up Platform (Bangladesh)

A production-oriented, full-stack Free Fire top-up store for the Bangladesh market:
premium dark-neon storefront, BDT pricing, customer accounts, manual **bKash Send Money**
payments verified by a human, order tracking, transactional email and a complete admin
dashboard with analytics, pricing control and delivery workflow.

**No fake payments.** Every order moves through a real, auditable workflow; nothing is
auto-approved and no payment data is simulated.

---

## 1. Stack

| Layer | Choice |
| --- | --- |
| Frontend | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Framer Motion, Lucide |
| Backend | Next.js Route Handlers (Node runtime) |
| Database | PostgreSQL (production) **or** embedded SQLite (zero-setup local dev) |
| Auth | First-party secure auth: scrypt hashes + opaque server-side sessions in HttpOnly cookies |
| Email | Resend HTTP API (no SDK); falls back to a logged outbox without a key |
| Payments | Manual bKash Send Money only (Nagad/Rocket/gateways intentionally disabled) |

The database layer (`db/index.ts`) speaks one portable SQL dialect: PostgreSQL `$n`
placeholders rewritten to `?` for SQLite, TEXT ids/timestamps, integer BDT money, and
0/1 booleans. The same `db/schema.sql` runs on both.

---

## 2. Quick start (local)

```bash
# 1. Install dependencies
npm install

# 2. Configure environment (already created as .env.local in this workspace)
cp .env.example .env.local
#    → set AUTH_SECRET (generate with the command in the file)

# 3. Create the schema + seed catalogue, settings, promotions, FAQs
npm run db:setup

# 4. Create the first administrator (uses ADMIN_BOOTSTRAP_* from the env file)
npm run admin:create

# 5. Run
npm run dev        # http://127.0.0.1:3000
```

Local demo administrator created in this workspace:

```
Email:    admin@nitrofirebd.com
Password: NitroAdmin2026
```

> Change this immediately (Account → Security, or `npm run admin:create` with a new
> `ADMIN_BOOTSTRAP_PASSWORD`) and delete `ADMIN_BOOTSTRAP_*` from the env file afterwards.

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Dev server on 127.0.0.1:3000 |
| `npm run build` / `npm start` | Production build / server |
| `npm run typecheck` | TypeScript |
| `npm run db:migrate` | Apply `db/schema.sql` (idempotent) |
| `npm run db:seed` | Seed products, settings, promotions, FAQs (idempotent) |
| `npm run db:setup` | migrate + seed |
| `npm run admin:create` | Create/promote an administrator from env |

---

## 3. Environment variables

See `.env.example` for the annotated list. Required in production:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string (`sslmode=require` supported). Empty = local SQLite |
| `AUTH_SECRET` | Reserved for signing/rotation of session-related secrets |
| `NEXT_PUBLIC_SITE_URL` / `APP_URL` | Public origin used in emails, links and CSRF checks |
| `RESEND_API_KEY` | Enables real email delivery |
| `EMAIL_FROM` | Verified sender, e.g. `Store <no-reply@domain.com>` |
| `ADMIN_EMAIL` | Fallback admin notification inbox (DB setting overrides it) |
| `ADMIN_BOOTSTRAP_*` | Used only by `npm run admin:create`; remove after use |
| `SQLITE_PATH` | Optional path for the local SQLite file |

Secrets are only read server-side. No key is ever imported into a client component.

---

## 4. What is implemented

### Storefront
- Animated hero with generated brand artwork, live-order floating cards, neon grid/orbs.
- Trust strip, popular diamond packages, custom-amount calculator, promotion banners,
  membership & Booyah Pass showcase, "most popular" highlight, reviews, FAQ, support CTA.
- Pages: `/` , `/diamonds`, `/membership`, `/booyah-pass`, `/products`, `/faq`,
  `/contact`, `/track-order`, `/checkout`, `/login`, `/register`, `/forgot-password`,
  `/reset-password`, `/verify-email`.
- Fully responsive (mobile drawer nav, 2-column product grid on phones, sticky sidebars).
- Glassmorphism, glow buttons, motion reveals, `prefers-reduced-motion` support,
  focus-visible rings, skip link, semantic headings, accessible labels.

### Catalogue & pricing
- 13 diamond packages (25 → 5,600), Weekly + Monthly Membership, Booyah Pass — all DB-driven.
- Pricing engine (`lib/pricing.ts`): `selling = round(reference × (1 − discount%))`,
  per-product discount override, absolute price override, whole-BDT rounding, and a hard
  **supplier cost floor** so a product can never be sold at a loss.
- Custom diamond amount with live client preview, instant server quote endpoint,
  min/max validation, per-diamond reference rate, and cost-floor clamping.
- Every price, cost, discount and quantity limit is editable in the admin dashboard.

### Accounts
- Register, login, logout, email verification (single-use 24h token), password reset
  (single-use 60min token), profile update, password change (signs other devices out).
- Customer dashboard: order counts, verified spend, pending actions, recent orders.
- Orders list, order detail with payment instructions, payment history, activity timeline,
  refund request, download-free receipts (email) and order tracking by code + email.
- Suspended accounts are blocked at login and all their sessions are revoked.

### Checkout & bKash workflow
1. Product or custom amount → `/checkout` (login required).
2. Free Fire Player UID (6–15 digits) + server region; email is taken from the account.
3. Server recomputes the price, creates a unique Order ID (`FFYYMMDD-XXXXX`), sends emails.
4. Payment page shows the bKash number `01618779710` (configurable), exact BDT amount,
   copy buttons and step-by-step Send Money instructions.
5. Customer submits TrxID + sender number + amount → order becomes
   `payment_submitted` / `verification_pending`; admin is emailed.
6. Admin compares against the bKash statement and **verifies** or **rejects** (reason
   required, emailed to the customer, order returns to pending payment).
7. Verified → admin marks processing → completed with a delivery note; customer is emailed.

Payment statuses: `awaiting_payment`, `verification_pending`, `verified`, `rejected`,
`refunded`. Order statuses: `pending_payment`, `payment_submitted`, `payment_verified`,
`processing`, `completed`, `cancelled`, `refunded`.

Safeguards: TrxID is globally unique (DB constraint + pre-check), amount must match the
order total exactly, a second pending submission per order is refused, completion requires
a delivery note, and only admins can review payments.

### Admin dashboard (`/admin`)
Overview KPIs (revenue, today/month, orders, customers, pending/verified payments,
processing, open tickets) + 14-day revenue chart + top products + payment queue + activity.
Orders (search by code/email/UID/product, status & payment filters, full detail, delivery
management), Payments (verification queue, history, refunds), Products (CRUD, image upload,
live margin preview), Pricing (global rates, per-product margins, custom amount simulation),
Customers (search, profile, spend, suspend/reactivate), Promotions, FAQs, Support inbox with
email replies, Settings (content, pricing, bKash, support contacts, toggles), Email log and
an immutable admin activity log.

### Email notifications
New customer → admin; order created → admin + customer; payment submitted → admin +
customer; payment verified; payment rejected (with reason); order completed; refund
requested → admin; refund processed; support reply. Templates never contain passwords,
PINs or OTPs. Without `RESEND_API_KEY` every message is rendered, recorded in
`notifications` (visible in Admin → Email log) and printed to the server log.

### Database (`db/schema.sql`)
`users`, `admins`, `sessions`, `email_tokens`, `products`, `settings`, `orders`, `payments`,
`order_events`, `promotions`, `faqs`, `support_requests`, `notifications`, `admin_activity`
— with foreign keys, unique constraints (order code, TrxID, email, token hashes) and
indexes on user/status/created-at paths.

---

## 5. Security model

- **Passwords**: scrypt (N=16384, r=8, p=1) with a random per-user salt; verified in
  constant time. Nothing reversible is stored.
- **Sessions**: 32-byte random tokens; only their SHA-256 hash is stored. Cookie is
  `HttpOnly`, `SameSite=Lax`, `Secure` in production, 30-day expiry; deleted on logout,
  password change and suspension.
- **Authorization**: admin role lives in the `admins` table. API routes call
  `requireAdmin()`; every admin page calls `requireAdminPage()`.
  *Note:* layouts alone are not a security boundary — Next streams child pages after the
  shell flushes, so a redirect thrown in a layout can still emit page HTML. Guards run in
  the page before any data is read, and the admin layout renders an access gate instead of
  its children. This was verified with a live leak test (see §8).
- **CSRF**: state-changing requests require a same-origin `Origin` header; cross-origin
  mutations return 403. Session cookie is `SameSite=Lax`.
- **Input validation**: zod schemas on every mutating endpoint; server-side price, UID,
  quantity and discount validation; whole-BDT integer money only.
- **SQL injection**: parameterised queries only — no string interpolation of user input.
- **XSS**: React escaping everywhere; outbound email values HTML-escaped.
- **Rate limiting**: per-IP and per-account limits on register (5/h), login (20/15min per
  IP, 10/15min per account), forgot/reset, payment submission (8/30min), orders, support,
  tracking and quotes. In-memory by default — see limitations for multi-instance notes.
- **Payment integrity**: no auto-verification, unique TrxID, exact-amount rule, admin
  review note, full audit trail in `admin_activity` with IP and timestamp.
- **No sensitive collection**: the UI and API never ask for Free Fire/Gmail passwords,
  bKash PINs or OTPs; validation rejects nothing beyond UID/TrxID/sender number.

---

## 6. Deployment

### Option A — Vercel + PostgreSQL (recommended)
1. Create a Postgres database (Neon, Supabase, Railway, RDS…). Copy the connection string.
2. Import this repository into Vercel.
3. Set environment variables: `DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_SITE_URL`,
   `APP_URL`, `RESEND_API_KEY`, `EMAIL_FROM`, `ADMIN_EMAIL`.
4. Run the migration against the database from your machine:
   ```bash
   DATABASE_URL="postgresql://…" npm run db:migrate
   DATABASE_URL="postgresql://…" npm run db:seed
   DATABASE_URL="postgresql://…" ADMIN_BOOTSTRAP_EMAIL=… ADMIN_BOOTSTRAP_PASSWORD=… npm run admin:create
   ```
5. Deploy. Build command `npm run build`, output is managed by Vercel.
6. Sign in at `/login`, open **Admin → Settings**, and complete the go-live checklist below.

### Option B — any Node host (VPS, Docker, Railway, Render)
```bash
npm ci
npm run build
DATABASE_URL=… AUTH_SECRET=… NEXT_PUBLIC_SITE_URL=https://yourdomain.com npm start
```
Set `SQLITE_PATH` to a persistent volume if you intentionally run SQLite, and back up the
file. Run behind HTTPS so the `Secure` session cookie is accepted.

### Go-live checklist (important)
- [ ] Replace **every** placeholder reference price and supplier cost in Admin → Products
      and Admin → Pricing with verified numbers from your supplier.
- [ ] Confirm the discount (default 20%) keeps every product above cost.
- [ ] Set the real bKash number, account type and instructions in Admin → Settings.
- [ ] Set support WhatsApp, support email, phone, address and admin notification email.
- [ ] Verify `RESEND_API_KEY` + a verified `EMAIL_FROM` domain, then place a test order and
      confirm both customer and admin emails arrive (Admin → Email log shows `sent`).
- [ ] Tick **Prices verified** in Admin → Settings (removes the warning banner).
- [ ] Add real customer reviews (the three testimonials are sample copy in
      `components/home-sections.tsx`).
- [ ] Rotate the demo admin password and remove `ADMIN_BOOTSTRAP_*`.
- [ ] Replace the seed FAQ/promotion copy with your real policies.

---

## 7. Project map

```
app/                     routes (storefront, account, admin, API)
  api/auth/*             register, login, logout, verify, reset, resend
  api/orders/*           create order, submit payment
  api/admin/*            products, orders, payments, settings, customers, upload, …
components/              UI (hero, product card, checkout, payment form, admin kit…)
lib/                     pricing, orders, auth, email, settings, guards, validation, stats
db/schema.sql            portable schema
db/migrate.ts seed.ts    migration & seed scripts
db/create-admin.ts       admin bootstrap
data/app.db              local SQLite database (gitignored)
public/images            generated brand artwork; public/uploads for admin uploads
```

---

## 8. Verification performed

Automated end-to-end run against the running dev server (59 assertions, all passing):

- registration → session cookie → order creation with server-computed BDT total;
- unauthenticated order = 401, cross-origin mutation = 403, invalid UID = 422;
- mismatched payment amount rejected; valid submission stored as `verification_pending`
  and **not** auto-verified; second pending payment blocked; reused TrxID blocked;
- customer blocked from admin APIs (403) and from seeing any admin page content;
- admin login → payment verification → order `payment_verified` → completion refused
  without a delivery note → completed with note → delivered;
- customer order page renders completed state; public tracking requires code **and** email;
- notification log and admin audit log written; automatic gateway toggle rejected;
- custom quote returns ৳488 for 610 diamonds (20% of ৳610) and rejects out-of-range input;
- all 12 admin pages and 10 storefront pages return 200.

Also run: `npm run typecheck` (clean) and `npm run build` (production build succeeds).

**Not verified / not included:** no visual browser click-through was performed beyond
server-rendered responses; no real Resend delivery (no API key), no real bKash transaction,
and no PostgreSQL run in this environment (the SQLite path was exercised; the Postgres
driver is wired but untested here).

---

## 9. Known limitations (honest list)

1. **No automatic diamond delivery.** There is no public/official Free Fire top-up API, and
   using unofficial ones would violate Garena's terms. Delivery is admin-controlled: verify
   payment → processing → completed with a note + customer email. This is the supported
   workflow, not a stub.
2. **Email requires a provider key.** Without `RESEND_API_KEY` messages are logged, not sent.
3. **Image upload writes to local disk** (`public/uploads`). On read-only serverless hosts,
   use an object store (S3/R2/Supabase Storage) and paste the public URL in the product form.
4. **Rate limiting is in-memory** — correct for a single Node instance; for multi-instance
   serverless, back `lib/rate-limit.ts` with Redis or a DB table (call sites unchanged).
5. **Reference prices are placeholders.** The seed prices are illustrative and flagged
   unverified until an admin confirms them. Do not sell before verifying.
6. **Testimonials are sample content**, not real reviews.
7. **Nagad, Rocket and automatic gateways are disabled by design**; the API rejects attempts
   to enable them until a verified integration exists.
8. **No order CSV export / invoicing PDF** — emails act as receipts; order pages are the
   canonical record. (Not requested; easy to add.)
