/**
 * Central knobs for the discount system.
 *
 * Everything that defines "the rules" lives here in one place so it is easy to
 * find, tweak, and reference from tests. If a business rule changes (e.g. the
 * store wants every 5th order to get 15% off), this is the only file to touch.
 */

/** A discount becomes available on every Nth order (the 3rd, 6th, 9th, ...). */
export const NTH_ORDER = 3;

/** Minimum quantity for a single cart line. */
export const CART_QTY_MIN = 1;

/** Maximum quantity for a single cart line. Adds that would exceed it are clamped. */
export const CART_QTY_MAX = 10;

/** Size of the discount, as a whole-number percentage off the order subtotal. */
export const DISCOUNT_PERCENT = 10;

/**
 * How long a freshly minted coupon stays valid before it expires.
 *
 * After this window the coupon is reclaimed (its slot is freed) so a future
 * eligible customer can be issued a new one. Kept short (60s) so the expiry
 * behaviour is easy to demo.
 */
export const COUPON_TTL_MS = 60_000; // 60 seconds
