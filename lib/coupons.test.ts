import { describe, it, expect, beforeEach } from "vitest";

import { NTH_ORDER } from "@/lib/config";
import {
    getActiveCoupon,
    getUnusedCoupon,
    rewardCouponIfEligible,
    validateCoupon,
} from "@/lib/coupons";
import { resetStore, store } from "@/lib/store";

beforeEach(() => resetStore());

describe("rewardCouponIfEligible", () => {
    it("does not mint when the order count isn't a reward milestone", () => {
        const result = rewardCouponIfEligible("u1", NTH_ORDER - 1, 1000);
        expect(result).toEqual({ ok: false });
        expect(store.coupons).toHaveLength(0);
    });

    it("mints a fresh coupon for the user on a reward milestone", () => {
        const result = rewardCouponIfEligible("u1", NTH_ORDER, 1000);
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        expect(result.fresh).toBe(true);
        expect(result.coupon.userId).toBe("u1");
        expect(store.coupons).toHaveLength(1);
    });

    it("is idempotent: returns the held coupon instead of minting a second", () => {
        const first = rewardCouponIfEligible("u1", NTH_ORDER, 1000);
        const second = rewardCouponIfEligible("u1", NTH_ORDER, 1000);
        expect(second.ok && second.fresh).toBe(false);
        expect(first.ok && second.ok && second.coupon.code).toBe(
            first.ok ? first.coupon.code : "",
        );
        expect(store.coupons).toHaveLength(1);
    });

    it("mints again once the held coupon has expired", () => {
        const first = rewardCouponIfEligible("u1", NTH_ORDER, 1000);
        const expiry = first.ok ? first.coupon.expiresAt : 0;
        const second = rewardCouponIfEligible("u1", NTH_ORDER, expiry + 1);
        expect(second.ok && second.fresh).toBe(true);
        expect(store.coupons).toHaveLength(2);
    });
});

describe("getActiveCoupon", () => {
    it("returns the user's unused, unexpired coupon and ignores others'", () => {
        rewardCouponIfEligible("u1", NTH_ORDER, 1000);
        expect(getActiveCoupon("u1", 1000)?.userId).toBe("u1");
        expect(getActiveCoupon("u2", 1000)).toBeUndefined();
    });

    it("returns nothing once the coupon is expired", () => {
        const result = rewardCouponIfEligible("u1", NTH_ORDER, 1000);
        const expiry = result.ok ? result.coupon.expiresAt : 0;
        expect(getActiveCoupon("u1", expiry + 1)).toBeUndefined();
    });
});

describe("validateCoupon", () => {
    function mintFor(userId: string): string {
        const result = rewardCouponIfEligible(userId, NTH_ORDER, 1000);
        return result.ok ? result.coupon.code : "";
    }

    it("accepts the owner's unused, unexpired code", () => {
        const code = mintFor("u1");
        const check = validateCoupon("u1", code, 1000);
        expect(check.ok).toBe(true);
    });

    it("rejects an unknown code", () => {
        expect(validateCoupon("u1", "NOPE", 1000)).toEqual({
            ok: false,
            reason: "unknown",
        });
    });

    it("rejects a code that belongs to a different user", () => {
        const code = mintFor("u1");
        expect(validateCoupon("u2", code, 1000)).toEqual({
            ok: false,
            reason: "not_yours",
        });
    });

    it("rejects an already-used code", () => {
        const code = mintFor("u1");
        store.coupons[0].usedAt = 1200;
        expect(validateCoupon("u1", code, 1300)).toEqual({
            ok: false,
            reason: "used",
        });
    });

    it("rejects an expired code", () => {
        const code = mintFor("u1");
        const expiry = store.coupons[0].expiresAt;
        expect(validateCoupon("u1", code, expiry + 1)).toEqual({
            ok: false,
            reason: "expired",
        });
    });
});

describe("getUnusedCoupon", () => {
    it("returns the user's unused coupon ignoring expiry, and nothing once used", () => {
        rewardCouponIfEligible("u1", NTH_ORDER, 1000);
        const expiry = store.coupons[0].expiresAt;
        // still returned even past expiry (the client/server re-check that)
        expect(getUnusedCoupon("u1")?.userId).toBe("u1");
        expect(getUnusedCoupon("u1")?.expiresAt).toBe(expiry);
        store.coupons[0].usedAt = 2000;
        expect(getUnusedCoupon("u1")).toBeUndefined();
    });
});
