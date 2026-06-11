# Peripherals — an ecommerce store with a loyalty-discount system

A small but complete store: browse products, build a cart, check out, and earn a
discount code every Nth order that you redeem on a later checkout. Built with
Next.js (App Router) and TypeScript, with an in-memory store and unit-tested
business logic.

> Design rationale lives in [`DECISIONS.md`](./DECISIONS.md). The build was done
> ticket-by-ticket — see [`docs/todo.md`](./docs/todo.md).

---

## Tech stack

- **Next.js 16** (App Router, Route Handlers, Cache Components) + **React 19**
- **TypeScript** throughout
- **Tailwind CSS** + a few vendored shadcn/ui primitives
- **Vitest** for unit tests
- **In-memory store** — no database (per the assignment)

> Note: this repo pins a build of Next.js with breaking changes vs. stock 16
> (e.g. `middleware` → `proxy`). See [`AGENTS.md`](./AGENTS.md).

## Setup & run

Requires Node 20+.

```bash
npm install
npm run dev        # http://localhost:3000
```

For a production-like run (the in-memory store assumes a single long-lived
process — see Decision 2):

```bash
npm run build
npm start
```

## Tests

Business logic (`lib/`) is framework-agnostic and unit-tested:

```bash
npm test           # vitest run
npm run test:watch
```

Covered: cart math & quantity clamping, order/checkout totals, discount rounding,
coupon lifecycle (mint / idempotency / expiry), coupon validation (unknown / not
yours / used / expired), and admin-stats aggregation.

---

## How the discount system works

The assignment says *"every Nth order gets a coupon code for x% discount; codes
can be applied at checkout."* We read "gets a **code**" literally: completing the
Nth order **mints a code bound to that shopper**, redeemable on a **later**
checkout within a validity window — the way a food-delivery app gives you a code
for your *next* order. This makes "validate the code at checkout" meaningful: a
presented code can genuinely be wrong (unknown / not yours / used / expired). See
[Decision 5](./DECISIONS.md).

The knobs live in [`lib/config.ts`](./lib/config.ts): `NTH_ORDER = 2`,
`DISCOUNT_PERCENT = 10`, `COUPON_TTL_MS = 72h`.

### Demo walkthrough (with `NTH_ORDER = 2`)

1. **Order #1** — add items, check out. Nothing earned yet.
2. **Order #2** — check out again. This lands on the reward milestone, so a code
   (e.g. `SAVE10-AB12CD`) is **minted for you**. A banner appears site-wide and the
   order-confirmation page shows the earned code.
3. **Order #3** — at checkout, your held code is **pre-filled and applied**; you
   get 10% off. The code is now marked **used** and can't be reused.

Visit **`/admin`** at any point to watch orders, revenue, discounts, and every
code's status update live (it polls every 3s).

> Identity is an opaque `userId` cookie minted on first visit (no login) and held
> in a server-side session; cart, orders, and coupons all key off it. See
> [Decision 4](./DECISIONS.md).

---

## API reference

All money is integer **cents**. Errors share one shape:
`{ "error": { "code": string, "message": string } }`.

The assignment names **four** operations; those are real HTTP endpoints
(see [Decision 6](./DECISIONS.md)). The rest support the cart UI.

### Named operations

| # | Operation | Endpoint |
|---|-----------|----------|
| 1 | Add to cart | `POST /api/cart/items` |
| 2 | Checkout (validates discount code) | `POST /api/checkout` |
| 3 | Admin: generate discount code | `POST /api/discount-code` |
| 4 | Admin: store stats | `GET /api/admin/stats` |

#### `POST /api/cart/items` — add to cart
Body: `{ "productId": string, "quantity": number }` (quantity clamped to 1–10,
merged into an existing line). Returns `{ cart }`.

#### `POST /api/checkout` — place order
Body: `{ "customerName": string, "discountCode"?: string }`. Validates a non-empty
cart; if a code is supplied, validates it (exists / owned by you / unused /
unexpired) and applies the percentage to the subtotal. Records the order, clears
the cart, marks the code used, and — if this order hits the milestone — mints a
coupon for your *next* order. Returns `{ order, coupon }` (`coupon` is the
just-earned code or `null`).
Rejections: `empty_cart`, `invalid_name`, `unknown`, `not_yours`, `used`,
`expired`.

#### `POST /api/discount-code` — admin: generate code
Mints a code for the calling user **iff** the Nth-order condition currently holds
(idempotent — returns the held active code instead of minting a second). Returns
`{ coupon }`, or `400 not_eligible`. The same generator runs in-process at the end
of checkout (the normal path); this endpoint is the assignment's named admin
surface.

#### `GET /api/admin/stats` — admin: store stats
Returns items purchased, gross/net revenue, total discount given, the full coupon
ledger (each with `active` / `used` / `expired` status), and the order history.

### Supporting cart endpoints

| Endpoint | Purpose |
|----------|---------|
| `GET /api/products` | Product catalogue |
| `GET /api/cart` | Current cart + subtotal |
| `PATCH /api/cart/items/:productId` | Set a line's exact quantity (1–10) |
| `DELETE /api/cart/items/:productId` | Remove a line |
| `DELETE /api/cart` | Empty the cart |

> Admin endpoints are unauthenticated in this demo — see [Decision 7](./DECISIONS.md)
> for how they'd be gated in production.

---

## Project structure

```
app/
  api/                  Route Handlers (the HTTP API surface)
  page.tsx              Storefront (product grid)
  cart/ checkout/       Cart and checkout pages
  order/[orderId]/      Order confirmation
  admin/                Live stats dashboard
lib/
  config.ts             All the business-rule knobs
  store.ts              The in-memory store (single source of truth)
  products.ts           Static catalogue
  cart.ts checkout.ts   Pure cart/checkout logic  (+ .test.ts)
  discount.ts coupons.ts  Discount rules + minting (+ .test.ts)
  stats.ts              Admin aggregation        (+ .test.ts)
  money.ts              Price formatting + percentage math (+ .test.ts)
  *-api.ts              Thin browser-side fetch clients
components/             UI components (server + client)
proxy.ts                Mints the userId identity cookie on first visit
```

**Separation of concerns:** pure, framework-agnostic logic lives in `lib/*.ts`
and is unit-tested; Route Handlers stay thin and call into it; impure adapters
(store, sessions, cookies, clock) are isolated so the logic stays testable.
