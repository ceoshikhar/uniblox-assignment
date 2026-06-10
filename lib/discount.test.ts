import { describe, it, expect } from "vitest";

import { NTH_ORDER, DISCOUNT_PERCENT, COUPON_TTL_MS } from "@/lib/config";
import { createCoupon, isCouponActive, isRewardOrder } from "@/lib/discount";

describe("isRewardOrder", () => {
    it(`is true on every ${NTH_ORDER}th order and false otherwise`, () => {
        expect(isRewardOrder(0)).toBe(false); // no orders yet
        expect(isRewardOrder(NTH_ORDER)).toBe(true);
        expect(isRewardOrder(NTH_ORDER * 2)).toBe(true);
        expect(isRewardOrder(NTH_ORDER + 1)).toBe(false);
        expect(isRewardOrder(NTH_ORDER - 1)).toBe(false);
    });
});

describe("createCoupon", () => {
    it("mints a coupon bound to the user with config percent + TTL", () => {
        const coupon = createCoupon("u1", 1000);
        expect(coupon.userId).toBe("u1");
        expect(coupon.percent).toBe(DISCOUNT_PERCENT);
        expect(coupon.createdAt).toBe(1000);
        expect(coupon.expiresAt).toBe(1000 + COUPON_TTL_MS);
        expect(coupon.usedAt).toBeNull();
        expect(coupon.code).toMatch(
            new RegExp(`^SAVE${DISCOUNT_PERCENT}-[0-9A-F]{6}$`),
        );
    });
});

describe("isCouponActive", () => {
    it("is active while unused and unexpired", () => {
        const coupon = createCoupon("u1", 1000);
        expect(isCouponActive(coupon, 1000)).toBe(true);
        expect(isCouponActive(coupon, coupon.expiresAt - 1)).toBe(true);
    });

    it("is inactive once expired", () => {
        const coupon = createCoupon("u1", 1000);
        expect(isCouponActive(coupon, coupon.expiresAt)).toBe(false);
        expect(isCouponActive(coupon, coupon.expiresAt + 1)).toBe(false);
    });

    it("is inactive once used", () => {
        const coupon = { ...createCoupon("u1", 1000), usedAt: 1500 };
        expect(isCouponActive(coupon, 2000)).toBe(false);
    });
});
