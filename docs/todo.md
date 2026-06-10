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
- Before writing any Next.js route-handler code, read the bundled docs in
  `node_modules/next/dist/docs/` — this Next.js has breaking changes (see AGENTS.md).

Legend: `[ ]` todo · `[~]` in progress · `[x]` done

---

## T1 — Foundations

- [x] Set up Vitest + a sample passing test (`lib/money.test.ts`).
- [x] Domain types: `Product`, `CartItem`, `Cart`, `Order`, `Coupon` (`lib/types.ts`).
- [x] `money` util (cents ↔ display) + tests (`lib/money.ts`).
- [x] In-memory store singleton (`lib/store.ts`) — the single source of truth.
- [x] Config constants: `NTH_ORDER = 3`, `DISCOUNT_PERCENT = 10`, `COUPON_TTL_MS = 60_000` (`lib/config.ts`).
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
      (`lib/session.ts`)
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

## T4 — Checkout (start + summary)

- [ ] `POST /api/checkout` (start) — requires `cartId` + **customer name**; returns an
      order summary (line items, subtotal). Rejects empty cart.
- [ ] Checkout UI — price summary + name input.
- [ ] Tests: empty cart rejected, subtotal math.

**Decisions to capture:** two-phase checkout (start → confirm); name captured at
checkout as lightweight identity.

## T5 — Discount unlock (coupon generation)

- [ ] Eligibility: `(completedOrders + 1) % NTH_ORDER === 0` **and** no active coupon.
- [ ] `POST /api/discount-code` (admin API #1) — **mint-if-eligible**, single active
      coupon, bound to `cartId`, **60s TTL**. Synchronous critical section.
- [ ] Checkout UI: when eligible show "🎉 You've unlocked a secret discount —
      **[Reveal code]**". On click → mint → show code **XYZ** + 60s countdown.
- [ ] Lazy expiry: expired/held coupons are reclaimed so the next eligible customer
      can mint. When the holder's coupon expires: if the slot is still free (nobody
      else minted) they can mint a fresh one; if another `cartId` has since taken the
      slot they see **"Your discount expired."**
- [ ] Tests: eligibility math; single-active guard (no double mint); TTL reclaim;
      expired-then-remint-if-free vs. expired-and-slot-taken; not-eligible rejected.

**Decisions to capture:** the race vs. abandonment analysis (atomic-by-runtime +
TTL-for-liveness; DB lock in prod); "admin" = privileged actor, not auth-gated in the
demo; reveal-on-click so we only reserve the slot for intentful customers; coupon
bound to `cartId`.

## T6 — Confirm checkout (apply coupon + place order)

- [ ] `POST /api/checkout/confirm` — validate coupon (exists, unexpired, unused,
      matches this cart), apply **x%** to subtotal, finalize order, **increment order
      count**, mark coupon used, clear cart.
- [ ] Success UI: "Thank you for shopping with us." + **Continue shopping** → `/`.
- [ ] Tests: discount applied correctly; expired/used/invalid/wrong-cart coupon
      rejected; order count increments **only** on success; revenue recorded net of
      discount.

**Decisions to capture:** discount applies to whole-order subtotal; order count
increments on successful payment only.

## T7 — Admin stats + dashboard

- [ ] `GET /api/admin/stats` (admin API #2) — items purchased, total revenue, all
      discount codes, total discount given. Plus order history.
- [ ] `/admin` UI — live dashboard (polling refresh).
- [ ] Tests: stats aggregation correctness.

**Decisions to capture:** "live" via polling (SSE noted as future); admin endpoints
unauthenticated in the demo (one line on how we'd gate them in prod).

## T8 — Polish & docs

- [ ] `README.md` — setup, run, test, API reference, demo walkthrough.
- [ ] `DECISIONS.md` — ensure ≥5 decisions, well-formed.
- [ ] Consistent API error shape + status codes; code comments on the non-obvious
      bits (eligibility, coupon lifecycle).
- [ ] Final pass / cleanup.

---

## Parking lot (out of scope, mention in DECISIONS if useful)

- Real auth for admin endpoints.
- Persistent DB (in-memory is per the assignment).
- Product/inventory management, stock levels.
- SSE/websockets for the live dashboard.
- Per-user discount counters (we use a global store-wide counter).
