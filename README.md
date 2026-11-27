# ShopVerse — Full-stack e-commerce platform

ShopVerse is an Indian-market online store built with **Next.js 14 (App Router)**, **TypeScript**, **Prisma + PostgreSQL** and **Tailwind CSS**. It includes a full storefront, cart and checkout, customer accounts, an admin dashboard, and 39 back-office modules.

## Features

**Storefront**
- Home page with hero, categories, deals and featured products
- Product listing with search, brand / price / rating / stock filters, sorting and pagination
- Product pages with image gallery, variants (size, storage, colour…), specs, reviews, JSON-LD for SEO
- Live search suggestions, category trees, "You may also like"
- Wishlist

**Cart & checkout**
- Server-side cart with stock checks and a 10-per-item limit
- Coupons: percent (with cap), fixed amount, free shipping; start/end dates, usage limits, minimum order
- GST and shipping calculated by a pure, unit-tested pricing engine
- Saved addresses with Indian PIN code and mobile validation
- UPI / card / net banking / COD via a pluggable payment provider (mock provider included)
- Atomic stock reservation in a database transaction; signed payment webhooks

**Accounts**
- Register / login with bcrypt-hashed passwords and HTTP-only JWT session cookies
- Order history, order tracking timeline, self-service cancellation (stock is restored)
- Profile and password management

**Admin** (`/admin`, staff and admin roles)
- Dashboard: revenue, orders, average order value, new customers, 14-day revenue chart, top sellers, low stock
- Products (create / edit / archive), orders (status workflow with refunds), customers, coupons
- 39 generated back-office modules (brands, collections, banners, promotions, warehouses, suppliers, purchase orders, shipments, returns, tax rules, support tickets, CMS pages, blog, FAQs, settings, audit log and more), each with list / search / sort / create / edit / delete

**Security & quality**
- Route protection in middleware plus server-side role checks on every API
- Rate limiting on auth, search and checkout
- Zod validation on every input; consistent JSON error format
- Open-redirect protection on login, security headers
- 1,100+ automated tests (Vitest)

## Getting started

Requirements: Node.js 18.18+ and PostgreSQL 14+.

```bash
npm install
cp .env.example .env          # then edit DATABASE_URL and AUTH_SECRET
npx prisma db push            # create tables
npm run db:seed               # load 6,000 products + demo data (SEED_LIMIT=20 for a quick seed)
npm run dev                   # http://localhost:3000
```

Demo logins created by the seed:

| Role     | Email                 | Password       |
|----------|-----------------------|----------------|
| Admin    | admin@shopverse.dev   | Admin@12345    |
| Staff    | staff@shopverse.dev   | Admin@12345    |
| Customer | priya@example.com     | Customer@123   |

Try coupon codes `WELCOME10`, `FLAT200`, `FREESHIP` and `DIWALI25` in the cart.

## Scripts

| Command               | What it does                                         |
|-----------------------|------------------------------------------------------|
| `npm run dev`         | Start the dev server                                 |
| `npm run build`       | Production build                                     |
| `npm test`            | Run all tests                                        |
| `npm run typecheck`   | TypeScript check                                     |
| `npm run generate`    | Regenerate catalog data and back-office modules      |
| `npm run count-lines` | Show lines of code, hand-written vs generated        |
| `npm run db:seed`     | Seed the database                                    |
| `npm run db:studio`   | Open Prisma Studio                                   |

## Project structure

```
prisma/
  schema.prisma            core models + generated back-office models
  seed.ts                  seeds categories, catalog, users, coupons
scripts/
  generate.mjs             the code generator
  generator/               catalog + resource specifications
  count-lines.mjs          line counter
src/
  app/                     pages and API routes (App Router)
    admin/                 admin dashboard + generated module pages
    api/                   REST endpoints
  components/              UI, product, cart, checkout, admin components
  data/catalog/            catalog types + generated seed data (6,000 products)
  generated/               generated back-office definitions and services
  lib/                     auth, pricing, payments, validation, http helpers
  services/                business logic (products, cart, orders, users…)
  middleware.ts            route protection
tests/
  unit/                    hand-written unit tests
  catalog/                 generated catalog data tests
  generated/               generated back-office schema tests
```

## About the code size

The project is about 2 lakh lines. Run `npm run count-lines` to see the exact split. Roughly:

- **Hand-written (~8,500 lines):** the storefront, cart, checkout, auth, admin, services, pricing engine, payment handling, generic admin components, the generator and the unit tests.
- **Generated (~1.95 lakh lines):** produced by `scripts/generate.mjs` from short specifications:
  - ~1.78 lakh lines of seed catalog data (6,000 products with variants, specs and images)
  - 39 back-office modules (Prisma model, Zod schema, service, two API routes, two admin pages and a test file each)
  - ~80 test files

Generated files start with an `AUTO-GENERATED` header. Change a spec in `scripts/generator/` and run `npm run generate` to rebuild them; don't edit generated files by hand.

Product images use placeholder photos from picsum.photos, and all brand names are fictional.

## Going to production

- Set a long random `AUTH_SECRET` and use a managed PostgreSQL database.
- Implement a real `PaymentProvider` in `src/lib/payments.ts` (e.g. Razorpay) and point its webhooks at `/api/webhooks/payment`.
- Replace the in-memory rate limiter with Redis if you run more than one instance.
- Use `prisma migrate` instead of `db push` once your schema is stable.
