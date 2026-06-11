# Design Decisions

The decisions that shaped this store, roughly in the order I made them. Each one
had a real fork in the road; this is what I picked and why.

---

## Decision 1: One Next.js app for both the API and the frontend

**Context:** The brief requires backend APIs and says a frontend is "a plus." I
wanted to ship both — a real storefront makes the discount flow legible — without
running two projects, and the job post notes the team primarily works in
TypeScript/Node.

**Options Considered:**

- Option A: A Node.js + Express API and a separate Vite + React frontend — two apps, two dev servers, CORS, and a request/response contract kept in sync by hand.
- Option B: A single Next.js app (App Router) serving the HTTP API via route handlers and the React UI via server/client components.

**Choice:** Option B — Next.js, TypeScript end to end.

**Why:** One codebase, one set of types, no CORS — route handlers give the
explicit HTTP API the brief asks for while server components render the UI. The
Express + Vite split would have meant two servers and a hand-synced contract for
no real gain at this size. The cost is Next's opinionated render model (e.g.
cookies and the clock aren't available mid-render — hence `proxy.ts` and
`connection()`), but it's the kind of stack the production app would actually use.

---

## Decision 2: In-memory store as the single source of truth

**Context:** Carts, orders, and coupons have to survive across requests, and the
brief explicitly allows skipping a database.

**Options Considered:**

- Option A: A real database (SQLite/Postgres) with a schema and migrations.
- Option B: One in-memory module holding plain JS collections, shared by every request.

**Choice:** Option B — a single `store` object (`lib/store.ts`) holding
`sessions`, `carts`, `orders`, and a `coupons` ledger.

**Why:** A database would spend most of my time on setup, not on the cart and
discount logic that's actually being evaluated. The cost is honest: state resets
on restart, and it relies on one long-lived process (`next start` shares the
instance — a serverless deployment with many workers would not). The instance
lives on `globalThis` so dev hot-reloads don't wipe it.

---

## Decision 3: The server store is the only cart state; the client just refreshes

**Context:** The cart shows up in a few places (header badge, `/cart`) and is
mutated from the browser. That state has to live somewhere.

**Options Considered:**

- Option A: A client-side cart (Context/Redux/localStorage) as the UI's source of truth, synced to the server.
- Option B: The server store is the source of truth; the browser keeps no cart state and re-reads after each change.

**Choice:** Option B — a mutation hits the API, then `router.refresh()` re-renders
the Server Components from the updated store.

**Why:** With one source of truth the UI can't drift from the server, and there's
no client cache to invalidate — the header badge and `/cart` read the same data.
The price is a server round-trip per change, which is nothing here and buys
correctness.

---

## Decision 4: Identity via a first-visit `userId` cookie + server-side session

**Context:** A discount is earned on one order and redeemed on a *later* one, so
the store has to recognize the same shopper across requests — but there's no login.

**Options Considered:**

- Option A: Mint a cart id lazily on the first add-to-cart — identifies a cart, and only once the shopper acts.
- Option B: Mint an opaque `userId` cookie on the first visit, backed by a server-side session; cart, orders, and coupons all key off it.

**Choice:** Option B.

**Why:** A coupon belongs to a person, not a cart, and the "you earned a code"
banner has to render on any page before the cart is ever touched. So identity
has to exist from the first request and outlive any single cart. The `httpOnly`
cookie keeps the id opaque; the server session is the authoritative user↔coupon
link. Real auth is the production replacement — out of scope here.

---

## Decision 5: Discounts are earned for a *later* order, not applied to the nth one

**Context:** "Every nth order gets a coupon code for x% discount; codes can be
applied at checkout." That pins down neither *when* the code appears nor *whether
the customer has to supply it*.

**Options Considered:**

- Option A: Auto-discount the nth order itself at checkout — no code is ever typed.
- Option B: Completing the nth order mints a code for that user, redeemable on a later checkout within a validity window.

**Choice:** Option B — the food-delivery-app model: here's a code for your *next*
order.

**Why:** The brief says the nth order gets a *code*, not a discount — and "apply
the code at checkout, validate that it's valid" only means something if the
customer presents a code that can actually be wrong (unknown / used / expired /
not theirs). Option A never validates anything; Option B makes validation the
real thing under test. The trade-off is that the reward lands on the next
qualifying order rather than the current one — which is exactly how loyalty codes
work anyway.

---

## Decision 6: The four named operations are HTTP endpoints; internal calls stay in-process

**Context:** The deliverable is "implement APIs," and the brief names four:
add-to-cart, checkout, generate-discount (admin), and stats (admin). In Next.js I
could just as easily implement all of it as in-process server functions with no
HTTP at all.

**Options Considered:**

- Option A: Everything as server functions / direct calls — fewer moving parts, but no visible API surface.
- Option B: The four named operations are real HTTP endpoints called from the client; server-internal calls stay in-process.

**Choice:** Option B.

**Why:** The API *is* the deliverable, so the named operations should be
observable endpoints with a real request/response contract. But a server calling
its own HTTP endpoint (checkout → `/api/discount-code`) is a pointless loopback —
extra latency and absolute-URL fragility — so checkout calls the discount
*service function* directly, and that same function is exposed at
`POST /api/discount-code` for the admin/external surface. Same reasoning for the
pages: server components read data directly instead of fetching their own APIs.

---

## Decision 7: Admin endpoints are unauthenticated in the demo

**Context:** `/admin` and the admin APIs (`POST /api/discount-code`,
`GET /api/admin/stats`) expose store-wide data and can mint codes.

**Options Considered:**

- Option A: Build an admin auth/role check now.
- Option B: Leave them open for the demo and document the gap.

**Choice:** Option B.

**Why:** The point of the exercise is the stats screen, not an auth system the
brief never asks for. In production these would sit behind an admin role check at
the route boundary and the `/admin` link would be hidden from shoppers — a thin
middleware layer that changes none of the logic here. Calling it out beats
half-implementing it.
