import type { Coupon, Order } from "@/lib/types";

/**
 * Pure store-stats aggregation — no store, no cookies, no Next.js.
 *
 * `computeStats` folds the order history and coupon ledger into the numbers the
 * admin dashboard shows. Keeping it pure (data in, data out) makes the
 * aggregation directly unit-testable; the impure part (reading `store`, request
 * timing) lives in the route handler.
 */

/** A coupon's derived lifecycle state, for display. */
export type CouponStatus = "active" | "used" | "expired";

/** One coupon row for the admin "discount codes" list. */
export interface CouponSummary {
    code: string;
    percent: number;
    /** Owner of the coupon (the user it was minted for). */
    userId: string;
    status: CouponStatus;
    createdAt: number;
}

/** One order row for the admin order-history table. */
export interface OrderSummary {
    id: string;
    customerName: string;
    /** Total units across all line items. */
    itemCount: number;
    subtotalCents: number;
    discountCents: number;
    totalCents: number;
    couponCode: string | null;
    createdAt: number;
}

/** The full snapshot returned by `GET /api/admin/stats`. */
export interface AdminStats {
    /** Number of orders placed. */
    orderCount: number;
    /** Total units sold across every order. */
    itemsPurchased: number;
    /** Gross sales before discounts (sum of order subtotals). */
    subtotalCents: number;
    /** Net revenue actually collected (sum of order totals). */
    revenueCents: number;
    /** Total amount discounted across all orders. */
    totalDiscountCents: number;
    /** How many coupons have ever been minted. */
    couponsMinted: number;
    /** How many of those have been redeemed. */
    couponsRedeemed: number;
    /** Every coupon ever minted, with its current status. */
    coupons: CouponSummary[];
    /** Every order, oldest first (the UI presents them newest-first). */
    orders: OrderSummary[];
}

/** Derive a coupon's display status: used wins over expired wins over active. */
function couponStatus(coupon: Coupon, now: number): CouponStatus {
    if (coupon.usedAt !== null) return "used";
    if (coupon.expiresAt <= now) return "expired";
    return "active";
}

/**
 * Aggregate the order history and coupon ledger into dashboard stats.
 *
 * `now` is needed only to classify coupons as active vs. expired; everything
 * else is a straight fold over the orders. Pure: pass copies or live arrays,
 * it never mutates them.
 */
export function computeStats(
    orders: Order[],
    coupons: Coupon[],
    now: number,
): AdminStats {
    let itemsPurchased = 0;
    let subtotalCents = 0;
    let revenueCents = 0;
    let totalDiscountCents = 0;

    const orderSummaries: OrderSummary[] = orders.map((order) => {
        const itemCount = order.items.reduce(
            (sum, item) => sum + item.quantity,
            0,
        );
        itemsPurchased += itemCount;
        subtotalCents += order.subtotalCents;
        revenueCents += order.totalCents;
        totalDiscountCents += order.discountCents;
        return {
            id: order.id,
            customerName: order.customerName,
            itemCount,
            subtotalCents: order.subtotalCents,
            discountCents: order.discountCents,
            totalCents: order.totalCents,
            couponCode: order.couponCode,
            createdAt: order.createdAt,
        };
    });

    const couponSummaries: CouponSummary[] = coupons.map((coupon) => ({
        code: coupon.code,
        percent: coupon.percent,
        userId: coupon.userId,
        status: couponStatus(coupon, now),
        createdAt: coupon.createdAt,
    }));

    return {
        orderCount: orders.length,
        itemsPurchased,
        subtotalCents,
        revenueCents,
        totalDiscountCents,
        couponsMinted: coupons.length,
        couponsRedeemed: coupons.filter((c) => c.usedAt !== null).length,
        coupons: couponSummaries,
        orders: orderSummaries,
    };
}
