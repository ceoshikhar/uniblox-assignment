/**
 * The core domain types shared across the app.
 *
 * These are plain data shapes (no behaviour). The business logic that operates
 * on them lives in the service modules; keeping the types separate makes them
 * easy to import from anywhere — route handlers, services, tests, and the UI —
 * without dragging logic along.
 */

/** A product in the (static) catalogue. */
export interface Product {
    id: string;
    name: string;
    /** Price in integer cents. See `lib/money.ts` for why. */
    priceCents: number;
    description: string;
    /** A simple emoji stand-in for a product image. */
    emoji: string;
}

/** A single line in a cart: which product, and how many. */
export interface CartItem {
    productId: string;
    quantity: number;
}

/** A shopper's cart. `id` is the owning `userId` (one cart per user/session). */
export interface Cart {
    id: string;
    items: CartItem[];
}

/**
 * A server-side session, keyed by the opaque `userId` cookie minted on first
 * visit. There is no auth — this is the only notion of "who" a shopper is, and
 * it's what a coupon is bound to.
 */
export interface Session {
    userId: string;
    /** Epoch milliseconds the session (first visit we recorded) was created. */
    createdAt: number;
    /** The name from this user's most recent order, used to pre-fill checkout. */
    name?: string;
}

/**
 * A discount coupon, bound to the user it was minted for. Coupons accumulate in
 * the store's ledger; a user holds at most one *active* coupon at a time (the
 * mint step is idempotent — see `rewardCouponIfEligible`). Lifecycle state is
 * *derived* from these fields rather than stored:
 *  - used    -> `usedAt` is set
 *  - expired -> now is past `expiresAt` (and it was never used)
 *  - active  -> otherwise
 */
export interface Coupon {
    /** The human-visible code, e.g. "SAVE10-AB12CD". */
    code: string;
    /** Discount size copied from config at mint time, so historical coupons keep their value. */
    percent: number;
    /** The `userId` this coupon was minted for; only that user may redeem it. */
    userId: string;
    /** Epoch milliseconds when the coupon was created. */
    createdAt: number;
    /** Epoch milliseconds when the coupon expires (createdAt + COUPON_TTL_MS). */
    expiresAt: number;
    /** Epoch milliseconds when the coupon was redeemed, or null if not yet used. */
    usedAt: number | null;
}

/**
 * A line item inside a placed order.
 *
 * We snapshot the product `name` and `unitPriceCents` at purchase time so the
 * order history stays correct even if the catalogue changes later.
 */
export interface OrderItem {
    productId: string;
    name: string;
    quantity: number;
    unitPriceCents: number;
}

/** A successfully placed (paid) order. */
export interface Order {
    id: string;
    /** The `userId` that placed it — used to scope order history and confirmation. */
    userId: string;
    customerName: string;
    items: OrderItem[];
    /** Sum of line totals before any discount. */
    subtotalCents: number;
    /** Amount knocked off by a coupon (0 if none applied). */
    discountCents: number;
    /** What the customer actually paid: subtotal - discount. */
    totalCents: number;
    /** The coupon code applied, or null if none. */
    couponCode: string | null;
    createdAt: number;
}
