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

**Choice:** Option B — a single `store` object (`lib/store.ts`) with `carts`,
`orders`, an `activeCoupon` slot, and a `coupons` history.

**Why:** Keeps the focus on the cart/discount logic being evaluated, not setup.
Accepted trade-offs: state is lost on restart, and it assumes one long-lived
process (`next start` shares the instance; per-request serverless would not).
The instance lives on `globalThis` to survive dev hot-reloads. All state sits
behind one module, so swapping in a real DB later stays localized.

---

## Decision 2: Represent money as integer cents

**Context:** Subtotals, percentage discounts, and revenue must be exact, and
percentages produce fractional cents (10% of $9.99 = $0.999).

**Options Considered:**

- Option A: Floating-point dollars (e.g. `12.99`).
- Option B: Integer cents (e.g. `1299`), formatted to dollars only at the display edge.

**Choice:** Option B — integer cents everywhere.

**Why:** Float dollars accumulate rounding errors (`0.1 + 0.2 !== 0.3`).
Integers are exact and need no decimal library. Rounding lives in one place —
`percentOff`, to the nearest cent — pinned by a test (10% of 999¢ = 100¢).

---
