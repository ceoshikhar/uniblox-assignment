# Design Decisions

This document records the meaningful design decisions made while building the
store, in the order they were made. Each entry captures the problem, the options
weighed, the choice, and the reasoning behind it.

---

## Decision 1: In-memory store as the single source of truth

**Context:** The app needs to hold carts, orders, and coupons across requests.
The assignment explicitly states no database is required.

**Options Considered:**

- Option A: An embedded/external database (SQLite, Postgres) with a real schema
  and migrations.
- Option B: A single in-memory module that holds plain JavaScript collections,
  shared by every request.

**Choice:** Option B — one in-memory `store` object (`lib/store.ts`) exposing
`carts`, `orders`, an `activeCoupon` slot, and a `coupons` history.

**Why:** The assignment permits it, and it removes all schema/migration/setup
overhead so the focus stays on the cart and discount logic that is actually being
evaluated. The trade-offs are accepted deliberately: (1) all state is lost when
the server process restarts, and (2) it relies on a single long-lived process —
every request shares the same module instance under `next start`, but a
per-request serverless deployment would not share this memory. (To survive
Next.js dev hot-reloads, the instance is kept on `globalThis`.) Because all state
sits behind one small module, swapping it for a real database/repository later
would be a localized change.

---

## Decision 2: Represent money as integer cents

**Context:** Subtotals, percentage discounts, and revenue totals must be exact.
Percentages routinely produce fractional cents (e.g. 10% of $9.99 is $0.999).

**Options Considered:**

- Option A: Store amounts as floating-point dollars (e.g. `12.99`).
- Option B: Store amounts as integer cents (e.g. `1299`) and convert to a dollar
  string only at the display edge.

**Choice:** Option B — integer cents everywhere; formatting to dollars happens
only in the UI.

**Why:** Floating-point dollars accumulate rounding errors (`0.1 + 0.2 !== 0.3`),
which is unacceptable for money. Integers are exact and need no decimal library.
Rounding is confined to one place — `percentOff` rounds to the nearest cent — and
is pinned by a test (10% of 999¢ = 100¢) so the behavior is explicit rather than
incidental.

---

## Decision 3: Keep business logic framework-agnostic and unit-tested

**Context:** The assignment specifically asks for unit tests on the core business
logic, and the app is built inside Next.js.

**Options Considered:**

- Option A: Put the logic directly in Next.js route handlers and exercise it
  through HTTP requests in tests.
- Option B: Put all business logic in a framework-agnostic `lib/` layer, keep
  route handlers as thin adapters, and test the logic directly.

**Choice:** Option B, with Vitest as the test runner.

**Why:** Logic embedded in route handlers can only be tested by booting a server
and making HTTP calls — slower, flakier, and it tangles transport concerns with
business rules. Isolating logic in `lib/` lets us unit-test pure functions
directly while the HTTP layer stays a thin translation of request → service call
→ response. Vitest was chosen over Jest for its zero-config TypeScript/ESM support
and speed; its config mirrors the `@/*` path alias so tests import code exactly
the way the app does.
