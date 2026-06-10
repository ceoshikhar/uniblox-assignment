# TODO — build plan (tickets)

Each ticket is a self-contained unit of work that ends in **one (or a few) focused
commits**. We build the **API and the UI together** per ticket, add **unit tests for
the core logic**, and capture any **design decisions** in `DECISIONS.md` as we make
them (not at the end).

Conventions:

- Commit messages: Conventional Commits (`feat:`, `fix:`, `chore:`, `test:`, `docs:`).
- Money is stored as **integer cents** everywhere. Never floats.
- Core business logic lives in `lib/` (framework-agnostic, unit-tested). Route
  handlers in `app/api/**` stay thin and just call into `lib/`.
- Before writing any Next.js route-handler / middleware code, read the bundled docs in
  `node_modules/next/dist/docs/` — this Next.js has breaking changes (see AGENTS.md).

Legend: `[ ]` todo · `[~]` in progress · `[x]` done

---

## T1 — Foundations

- [x] Set up Vitest + a sample passing test (`lib/money.test.ts`).
- [x] Domain types: `Product`, `CartItem`, `Cart`, `Order`, `Coupon` (`lib/types.ts`).
- [x] `money` util (cents ↔ display) + tests (`lib/money.ts`).
- [x] In-memory store singleton (`lib/store.ts`) — the single source of truth.
- [x] Config constants (`lib/config.ts`). Values retuned in T4/T5 (`NTH_ORDER = 2`,
      coupon TTL becomes a validity window).
- [ ] ~~Init shadcn~~ → moved to **T2** (first time we render UI).

**Decisions to capture:** money as integer cents; in-memory singleton + its
single-process caveat; Vitest; logic decoupled from Next for testability.

## T2 — Products

- [x] Static catalog: 3 gaming peripherals — **mouse, keyboard, monitor** (id, name,
      priceCents, description, image/emoji). (`lib/products.ts`)
- [x] `GET /api/products`.
- [x] Home `/` renders a grid of product cards.
- [x] shadcn set up (manual): `lib/utils.ts` (`cn`), `components.json`, vendored
      `Card` + `Button`.

## T3 — Cart

- [x] `cartId` cookie established on first cart interaction (`POST`, not `GET`).
      (`lib/session.ts`) — **superseded in T4** by a first-visit `userId`.
- [x] `POST /api/cart/items` — add product with qty (**clamp 1–10**), merges into
      existing line.
- [x] `GET /api/cart` — current cart + computed subtotal.
- [x] Update qty / remove line / clear cart — `PATCH`/`DELETE /api/cart/items/:id`
      (set qty, remove) + `DELETE /api/cart` (clear).
- [x] Cart UI — `/cart` page + header badge, qty selector (max 10), per-line qty
      stepper + remove, clear-cart, subtotal.
- [x] Tests: add new line, merge qty, clamp at 10, unknown product rejected,
      set-qty (reject out-of-range/not-in-cart), remove (idempotent), clear,
      no-mutation, subtotal/view math. (`lib/cart.test.ts`)

**Decisions to capture:** cart identity via cookie (name comes later at checkout);
qty cap = 10.

## T4 — Identity + Checkout

- [ ] `userId` cookie minted on **first visit** (before any cart interaction), backed
      by a server-side **session** store. Rekey the cart by `userId` and drop the
      `cartId` cookie; orders and coupons key off `userId` too. (Read the Next.js
      middleware docs first — minting a cookie on a GET needs middleware.)
- [ ] `POST /api/checkout` — place order: require a non-empty cart + **customer name**,
      snapshot line items + prices, append the order, **increment the global order
      count**, clear the cart. One synchronous, **await-free** critical section around
      `count++` and order append (the foundation for discount eligibility). No discount
      yet.
- [ ] Checkout UI — order summary + name input → **Place order** → "Thank you for
      shopping with us." + Continue shopping.
- [ ] Tests: empty cart rejected; order/subtotal math; order recorded; count increments
      only on a successful order.

**Decisions to capture:** identity via first-visit `userId` cookie + server session
(no auth); commit-time atomicity.

## T5 — Discount system (earn + redeem)

- [ ] Config: `NTH_ORDER = 2` (keeps the demo to 3 orders), `DISCOUNT_PERCENT = 10`,
      coupon **validity window** (e.g. 72h) — `COUPON_TTL_MS` repurposed from a
      slot-liveness timer to a plain expiry.
- [ ] Discount **service** — `rewardCouponIfEligible(userId, newOrderCount)`: mint iff
      `newOrderCount % NTH_ORDER === 0`; coupon = code + percent + `expiresAt`, **bound
      to `userId`**, appended to `coupons[]`. No single active slot — coupons
      accumulate. Invoked **in-process** by checkout inside the commit critical section.
- [ ] `POST /api/discount-code` (admin API #1) — exposes the same generator as an HTTP
      surface (idempotent for the current eligible milestone).
- [ ] Redeem at checkout — `POST /api/checkout` accepts optional `discountCode`:
      validate **exists / owned by this `userId` / unused / unexpired**, apply % to the
      subtotal, mark the coupon used. Reject with a clear reason otherwise.
- [ ] UI — held coupon shown as a **banner at the top of every page** ("🎉 10% off your
      next order — `CODE`"); checkout gets a discount-code input + **Apply** (client
      preview) and Place order applies it authoritatively.
- [ ] Tests: every nth commit mints (others don't); owner-mismatch / used / expired /
      unknown rejected; discount math; revenue recorded **net** of discount.

**Decisions to capture:** earn-for-later (Swiggy) model; eligibility at commit + no
single slot (race/starvation analysis); coupon bound to earner + validation;
discount generation as a service exposed via the admin endpoint; named operations are
real HTTP endpoints while internal calls stay in-process.

## T6 — Admin stats + dashboard

- [x] `GET /api/admin/stats` (admin API #2) — items purchased, gross/net revenue, all
      discount codes (with status), total discount given, plus order history.
      (`lib/stats.ts` pure aggregation + `app/api/admin/stats/route.ts`, `connection()`
      to force request-time.)
- [x] `/admin` UI — dashboard polling every 3s (`components/admin-dashboard.tsx`),
      plus an Admin link in the header.
- [x] Tests: stats aggregation correctness — sums, per-order summaries, coupon-status
      derivation, minted/redeemed counts, no input mutation. (`lib/stats.test.ts`)

**Decisions to capture:** "live" via polling (SSE noted as future); admin endpoints
unauthenticated in the demo (one line on how we'd gate them in prod).

## T7 — Polish & docs

- [x] `README.md` — setup, run, test, API reference, demo walkthrough (the 3-order
      discount demo: order 1 earns nothing → order 2 earns a code → order 3 redeems it).
- [x] `DECISIONS.md` — 6 decisions, well-formed (added admin-auth-skipped).
- [x] Consistent API error shape (`{ error: { code, message } }` via `lib/http.ts`) +
      status codes; comments on the non-obvious bits (eligibility, coupon lifecycle,
      the commit-time critical section, Cache Components clock constraints).
- [x] Final pass / cleanup.

---

## Parking lot (out of scope, mention in DECISIONS if useful)

- Real auth (we use opaque `userId` cookies + server sessions instead).
- Persistent DB (in-memory is per the assignment); a real DB would use a transaction /
  row lock where we rely on the single-threaded, await-free critical section.
- Product/inventory management, stock levels.
- SSE/websockets for the live dashboard.
- Eligibility uses a **global** order count; the coupon is then bound to the user who
  placed that nth order (no per-user order counters).
