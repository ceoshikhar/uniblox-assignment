import { placeOrder } from "@/lib/checkout";
import { rewardCouponIfEligible, validateCoupon } from "@/lib/coupons";
import { apiError } from "@/lib/http";
import { getProducts } from "@/lib/products";
import { ensureSession, getUserId, setSessionName } from "@/lib/session";
import { store } from "@/lib/store";
import type { Coupon } from "@/lib/types";

/** Human-readable messages for the failure reasons `placeOrder` can return. */
const PLACE_ERRORS = {
    empty_cart: { status: 400, message: "Your cart is empty." },
    invalid_name: {
        status: 400,
        message: "A name is required to place the order.",
    },
} as const;

/** Human-readable messages for why a presented coupon was rejected. */
const COUPON_ERRORS = {
    unknown: "That discount code doesn't exist.",
    not_yours: "That discount code belongs to a different shopper.",
    used: "That discount code has already been used.",
    expired: "That discount code has expired.",
} as const;

/**
 * POST /api/checkout — place the current user's order.
 *
 * Body: `{ customerName: string, discountCode?: string }`. Validates a non-empty
 * cart, validates and applies the coupon if one is presented, records the order,
 * clears the cart, marks the coupon used, and — if this order lands on a reward
 * milestone — mints a coupon for the user's *next* order.
 *
 * The order's position is its 1-based index in the order sequence, read at the
 * moment it's recorded. The Nth such order earns a coupon. Node runs each
 * request's synchronous work to completion before the next, so positions are
 * unique per order without a lock; if two checkouts truly raced, whichever the
 * runtime commits Nth simply earns it — that's fine.
 */
export async function POST(request: Request) {
    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return apiError(
            400,
            "invalid_body",
            "Request body must be valid JSON.",
        );
    }

    const { customerName, discountCode } = (body ?? {}) as {
        customerName?: unknown;
        discountCode?: unknown;
    };
    if (typeof customerName !== "string") {
        return apiError(
            400,
            "invalid_name",
            "`customerName` (string) is required.",
        );
    }
    if (discountCode !== undefined && typeof discountCode !== "string") {
        return apiError(
            400,
            "invalid_body",
            "`discountCode` must be a string.",
        );
    }

    const userId = await getUserId();
    if (!userId) {
        return apiError(401, "no_session", "No session — reload the page.");
    }
    ensureSession(userId);

    const cart = store.carts.get(userId) ?? { id: userId, items: [] };
    const products = await getProducts();
    const now = Date.now();

    // Validate the coupon (if any) before placing, so we never half-apply a bad
    // code. `validateCoupon` returns the live store object, so we keep the
    // reference and stamp it used once the order is committed.
    let redeemedCoupon: Coupon | null = null;
    if (discountCode) {
        const check = validateCoupon(userId, discountCode, now);
        if (!check.ok) {
            return apiError(400, check.reason, COUPON_ERRORS[check.reason]);
        }
        redeemedCoupon = check.coupon;
    }

    const result = placeOrder(cart, products, {
        customerName,
        userId,
        orderId: crypto.randomUUID(),
        now,
        discount: redeemedCoupon
            ? { code: redeemedCoupon.code, percent: redeemedCoupon.percent }
            : null,
    });
    if (!result.ok) {
        const { status, message } = PLACE_ERRORS[result.error];
        return apiError(status, result.error, message);
    }

    store.orders.push(result.order);
    store.carts.delete(userId); // order placed → empty the cart
    if (redeemedCoupon) redeemedCoupon.usedAt = now; // burn the redeemed coupon
    setSessionName(userId, result.order.customerName); // pre-fill next checkout

    const position = store.orders.length;
    const reward = rewardCouponIfEligible(userId, position, now);

    return Response.json({
        order: result.order,
        coupon: reward.ok ? reward.coupon : null,
    });
}
