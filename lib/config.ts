/**
 * Central knobs for identity and the discount system.
 *
 * Everything that defines "the rules" lives here in one place so it is easy to
 * find, tweak, and reference from tests. If a business rule changes (e.g. the
 * store wants every 5th order to get 15% off), this is the only file to touch.
 */

/** A discount is earned on every Nth completed order (here: the 2nd, 4th, 6th, …). */
export const NTH_ORDER = 2;

/** Minimum quantity for a single cart line. */
export const CART_QTY_MIN = 1;

/** Maximum quantity for a single cart line. Adds that would exceed it are clamped. */
export const CART_QTY_MAX = 10;

/** Size of the discount, as a whole-number percentage off the order subtotal. */
export const DISCOUNT_PERCENT = 10;

/**
 * How long an earned coupon stays redeemable — a plain validity window, the way
 * a food-delivery app issues a code "valid for 72h." After this it fails the
 * not-expired check at checkout. 72h here; tests exercise expiry with a
 * fabricated past `expiresAt` rather than waiting.
 */
export const COUPON_TTL_MS = 72 * 60 * 60 * 1000; // 72 hours

/**
 * The cookie that identifies a shopper (an opaque `userId`). Minted on first
 * visit by `proxy.ts`; everything server-side keys off it. Defined here so the
 * proxy and the server-side readers share one constant without the proxy having
 * to import store/`next/headers` code.
 */
export const USER_COOKIE = "userId";

/** Identity cookie lifetime: 30 days — long enough to return and redeem a coupon. */
export const USER_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
