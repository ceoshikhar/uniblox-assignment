# Design Decisions

The load-bearing design decisions made while building the store, in the order
they were made.

---

## Decision 1: In-memory store as the single source of truth

**Context:** Carts, orders, and coupons need to persist across requests. The
assignment permits no database.

**Options Considered:**

- Option A: An embedded/external database (SQLite, Postgres) with schema + migrations.
- Option B: One in-memory module holding plain JS collections, shared by every request.

**Choice:** Option B — a single `store` object (`lib/store.ts`) with `sessions`,
`carts`, `orders`, and a `coupons` history.

**Why:** Keeps the focus on the cart/discount logic being evaluated, not setup.
Accepted trade-offs: state is lost on restart, and it assumes one long-lived
process (`next start` shares the instance; per-request serverless would not).
The instance lives on `globalThis` to survive dev hot-reloads. All state sits
behind one module, so swapping in a real DB later stays localized.

---

## Decision 2: Server-rendered cart; client refreshes instead of holding state

**Context:** The cart is shown in several places (header badge, /cart) and
mutated from the browser. Where should cart state live?

**Options Considered:**

- Option A: A client-side cart store (Context/Redux/localStorage) as the UI's
  source of truth, synced to the server.
- Option B: The server store is the only source of truth; the browser holds no
  cart state and re-reads it after each change.

**Choice:** Option B — mutations call the API, then `router.refresh()` re-renders
the Server Components from the updated store.

**Why:** One source of truth, so the UI can't drift from the server. No client
cache to invalidate; the header badge and /cart update from the same read. Cost
is a server round-trip per change, which is negligible here and buys correctness.

---

## Decision 3: Identity via a first-visit `userId` cookie + server-side session

**Context:** A discount is earned on one order and redeemed on a *later* one, so we
must recognise the same shopper across requests — but the assignment has no login.

**Options Considered:**

- Option A: Mint a cart id lazily on first add-to-cart — identifies a cart, and only once the shopper acts.
- Option B: Mint an opaque `userId` cookie on first visit, recorded in a server-side session store; cart, orders, and coupons all key off it.

**Choice:** Option B.

**Why:** A coupon belongs to a person, not a cart, and the "you earned a code" banner
must render on any page before the cart is touched — so identity has to exist from the
first request and outlive any single cart. The `httpOnly` cookie keeps the id opaque;
the server session keeps the user↔coupon link authoritative. Real auth is the
production replacement, out of scope here.

---

## Decision 4: Discounts are earned for a later order, not applied to the nth order

**Context:** "Every nth order gets a coupon code for x% discount; codes can be applied
at checkout." This fixes neither *when* the code appears nor *whether the customer
supplies it*.

**Options Considered:**

- Option A: Auto-discount the nth order itself at checkout — no code is ever typed.
- Option B: Completing the nth order mints a code for that user; they redeem it by entering it on a later checkout, within a validity window.

**Choice:** Option B (the "Swiggy" model — a code for your *next* order).

**Why:** The assignment says the nth order gets a *code* (a token), not a discount —
and "codes can be applied at checkout … validate if the code is valid" is only
meaningful if the customer supplies a code that can actually be wrong (unknown / used /
expired / not theirs). Option B makes that validation the real thing under test.
Trade-off: a shopper sees a discount only on their *next* qualifying order, which is
the intended loyalty mechanic.

---

## Decision 5: The four named operations are HTTP endpoints; internal calls stay in-process

**Context:** The deliverable is "implement APIs," and the assignment names four:
add-to-cart, checkout, generate-discount (admin), and stats (admin). Next.js could
serve all logic as in-process server functions with no HTTP at all.

**Options Considered:**

- Option A: Everything as server functions / direct calls — fewer moving parts, but no visible API surface.
- Option B: The four named operations are real HTTP endpoints called from the client; server-internal calls (checkout → discount service, pages → data) stay in-process function calls.

**Choice:** Option B.

**Why:** The API *is* the deliverable, so the named operations are observable endpoints
with a real request/response contract. But a server calling its own HTTP endpoint
(checkout → `/api/discount-code`) is a wasteful loopback (extra latency, absolute-URL
fragility) — so checkout calls the discount *service function* directly, while that same
function is exposed at `POST /api/discount-code` as the admin/external surface. The same
reasoning keeps server-rendered pages reading data directly instead of fetching their
own APIs.

---

## Decision 6: Admin endpoints are unauthenticated in the demo

**Context:** `/admin` and the admin APIs (`POST /api/discount-code`,
`GET /api/admin/stats`) expose store-wide data and code generation.

**Choice:** Leave them open in this demo.

**Why:** The assignment's goal is the `/admin` stats screen itself, not an auth system
(which it doesn't ask for). In production these would be gated behind admin
authentication/authorization — only signed-in admin users could see or call them — and
the `/admin` link would be hidden from regular shoppers. That gate is a thin middleware
check at the route boundary; it doesn't change any of the logic here.

---
