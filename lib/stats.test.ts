import { describe, it, expect } from "vitest";

import { createCoupon } from "@/lib/discount";
import { computeStats } from "@/lib/stats";
import type { Order } from "@/lib/types";

/** Build a minimal order; items are `[unitPriceCents, quantity]` pairs. */
function makeOrder(
    id: string,
    items: Array<[number, number]>,
    opts: { discountCents?: number; couponCode?: string | null } = {},
): Order {
    const orderItems = items.map(([unitPriceCents, quantity], i) => ({
        productId: `p${i}`,
        name: `Product ${i}`,
        quantity,
        unitPriceCents,
    }));
    const subtotalCents = orderItems.reduce(
        (sum, it) => sum + it.unitPriceCents * it.quantity,
        0,
    );
    const discountCents = opts.discountCents ?? 0;
    return {
        id,
        userId: "u1",
        customerName: "Ada",
        items: orderItems,
        subtotalCents,
        discountCents,
        totalCents: subtotalCents - discountCents,
        couponCode: opts.couponCode ?? null,
        createdAt: 1000,
    };
}

describe("computeStats", () => {
    it("returns zeros for an empty store", () => {
        const stats = computeStats([], [], 5000);
        expect(stats).toMatchObject({
            orderCount: 0,
            itemsPurchased: 0,
            subtotalCents: 0,
            revenueCents: 0,
            totalDiscountCents: 0,
            couponsMinted: 0,
            couponsRedeemed: 0,
        });
        expect(stats.orders).toEqual([]);
        expect(stats.coupons).toEqual([]);
    });

    it("sums items, gross subtotal, net revenue, and discounts across orders", () => {
        const orders = [
            makeOrder("o1", [
                [5000, 2],
                [9000, 1],
            ]), // 2+1 = 3 items, subtotal 19000, no discount
            makeOrder("o2", [[25000, 1]], {
                discountCents: 2500,
                couponCode: "SAVE10-ABC123",
            }), // 1 item, subtotal 25000, discount 2500 -> total 22500
        ];

        const stats = computeStats(orders, [], 5000);

        expect(stats.orderCount).toBe(2);
        expect(stats.itemsPurchased).toBe(4);
        expect(stats.subtotalCents).toBe(44000);
        expect(stats.totalDiscountCents).toBe(2500);
        expect(stats.revenueCents).toBe(41500); // 19000 + 22500
    });

    it("summarises each order with its item count and totals", () => {
        const orders = [
            makeOrder("o1", [
                [5000, 2],
                [9000, 1],
            ]),
        ];
        const [summary] = computeStats(orders, [], 5000).orders;
        expect(summary).toMatchObject({
            id: "o1",
            customerName: "Ada",
            itemCount: 3,
            subtotalCents: 19000,
            discountCents: 0,
            totalCents: 19000,
            couponCode: null,
        });
    });

    it("derives coupon status: active, expired, or used", () => {
        const now = 5000;
        // Construct coupons directly so each exercises one status at this `now`.
        const active = { ...createCoupon("u1", now), expiresAt: now + 1000 };
        const expired = { ...createCoupon("u2", 1000), expiresAt: now - 1 };
        // Used *and* past expiry — "used" must win over "expired".
        const used = {
            ...createCoupon("u3", 1000),
            expiresAt: now - 1,
            usedAt: 2000,
        };

        const stats = computeStats([], [active, expired, used], now);
        const byCode = Object.fromEntries(
            stats.coupons.map((c) => [c.code, c.status]),
        );

        expect(byCode[active.code]).toBe("active");
        expect(byCode[expired.code]).toBe("expired");
        expect(byCode[used.code]).toBe("used");
    });

    it("counts minted vs. redeemed coupons", () => {
        const a = createCoupon("u1", 1000);
        const b = { ...createCoupon("u2", 1000), usedAt: 2000 };
        const stats = computeStats([], [a, b], 1500);
        expect(stats.couponsMinted).toBe(2);
        expect(stats.couponsRedeemed).toBe(1);
    });

    it("does not mutate the input arrays", () => {
        const orders = [makeOrder("o1", [[5000, 1]])];
        const coupons = [createCoupon("u1", 1000)];
        computeStats(orders, coupons, 5000);
        expect(orders).toHaveLength(1);
        expect(coupons).toHaveLength(1);
    });
});
