import { createCoupon, isCouponActive, isRewardOrder } from "@/lib/discount";
import { store } from "@/lib/store";
import type { Coupon } from "@/lib/types";

/**
 * Coupon service — the impure layer over `lib/discount.ts` that reads and writes
 * the in-memory store. This covers both halves of the discount system: minting
 * (the "admin: generate a code if eligible" operation) and redeeming (validating
 * a code a shopper presents at checkout).
 */

export type RewardResult =
    | { ok: true; coupon: Coupon; fresh: boolean }
    | { ok: false };

/** The user's current redeemable coupon (unused + unexpired), if any. */
export function getActiveCoupon(
    userId: string,
    now: number,
): Coupon | undefined {
    return store.coupons.find(
        (coupon) => coupon.userId === userId && isCouponActive(coupon, now),
    );
}

/**
 * The user's most recent *unused* coupon, ignoring expiry. Used to seed the
 * checkout form's client-side preview (the client re-checks expiry, and the
 * server re-validates authoritatively at place time via `validateCoupon`).
 */
export function getUnusedCoupon(userId: string): Coupon | undefined {
    for (let i = store.coupons.length - 1; i >= 0; i--) {
        const coupon = store.coupons[i];
        if (coupon.userId === userId && coupon.usedAt === null) return coupon;
    }
    return undefined;
}

export type CouponValidation =
    | { ok: true; coupon: Coupon }
    | { ok: false; reason: "unknown" | "not_yours" | "used" | "expired" };

/**
 * Validate a code a shopper is trying to redeem — the authoritative check the
 * checkout API runs before granting any discount. A code is good only if it
 * exists, belongs to *this* user, hasn't been used, and hasn't expired.
 */
export function validateCoupon(
    userId: string,
    code: string,
    now: number,
): CouponValidation {
    const coupon = store.coupons.find((c) => c.code === code);
    if (!coupon) return { ok: false, reason: "unknown" };
    if (coupon.userId !== userId) return { ok: false, reason: "not_yours" };
    if (coupon.usedAt !== null) return { ok: false, reason: "used" };
    if (coupon.expiresAt <= now) return { ok: false, reason: "expired" };
    return { ok: true, coupon };
}

/**
 * Mint a coupon for `userId` iff `orderCount` is a reward milestone — unless the
 * user already holds an active one, in which case that coupon is returned
 * (`fresh: false`) rather than minting a second. This idempotency is what makes
 * the operation safe to invoke from both checkout and the admin endpoint for the
 * same milestone. `now` is passed in so the coupon shares the order's clock.
 */
export function rewardCouponIfEligible(
    userId: string,
    orderCount: number,
    now: number,
): RewardResult {
    if (!isRewardOrder(orderCount)) {
        return { ok: false };
    }

    const existing = getActiveCoupon(userId, now);
    if (existing) {
        return { ok: true, coupon: existing, fresh: false };
    }

    const coupon = createCoupon(userId, now);
    store.coupons.push(coupon);
    return { ok: true, coupon, fresh: true };
}
