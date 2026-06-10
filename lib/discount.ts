import { COUPON_TTL_MS, DISCOUNT_PERCENT, NTH_ORDER } from "@/lib/config";
import type { Coupon } from "@/lib/types";

/**
 * Pure discount logic — no store, no cookies, no Next.js.
 *
 * The model (see DECISIONS.md): completing the Nth order *earns* the shopper a
 * coupon they redeem on a *later* checkout — a code for your next order. These
 * are the deterministic rules behind that; the impure "mint into the store"
 * orchestration lives in `lib/coupons.ts`.
 */

/**
 * Is an order at this 1-based position a reward order? True on the Nth, 2Nth, …
 * Eligibility is a property of an order's committed *position*, so the caller
 * passes the count *after* the order is recorded.
 */
export function isRewardOrder(orderCount: number): boolean {
    return orderCount > 0 && orderCount % NTH_ORDER === 0;
}

/** Mint a fresh coupon for `userId`, valid for `COUPON_TTL_MS` from `now`. */
export function createCoupon(userId: string, now: number): Coupon {
    return {
        code: generateCode(),
        percent: DISCOUNT_PERCENT,
        userId,
        createdAt: now,
        expiresAt: now + COUPON_TTL_MS,
        usedAt: null,
    };
}

/** A coupon is redeemable iff it hasn't been used and hasn't expired yet. */
export function isCouponActive(coupon: Coupon, now: number): boolean {
    return coupon.usedAt === null && coupon.expiresAt > now;
}

/** A short, human-readable code, e.g. `SAVE10-3F9A2C`. */
function generateCode(): string {
    const suffix = crypto
        .randomUUID()
        .replace(/-/g, "")
        .slice(0, 6)
        .toUpperCase();
    return `SAVE${DISCOUNT_PERCENT}-${suffix}`;
}
