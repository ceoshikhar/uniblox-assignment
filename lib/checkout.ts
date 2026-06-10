import { buildCartView } from "@/lib/cart";
import { percentOff } from "@/lib/money";
import type { Cart, Order, OrderItem, Product } from "@/lib/types";

/**
 * Pure checkout logic — no store, no cookies, no Next.js.
 *
 * `placeOrder` turns a cart into a finished `Order` (or rejects it). It snapshots
 * each line's name and price so the order history stays correct even if the
 * catalogue changes later, and applies a validated discount if one was passed in
 * (the caller — the route handler — owns validating the coupon against the store).
 */

/** Everything about the order that isn't derivable from the cart + catalogue. */
export interface PlaceOrderInput {
    customerName: string;
    userId: string;
    orderId: string;
    now: number;
    /** A pre-validated coupon to apply, or null/omitted for full price. */
    discount?: { code: string; percent: number } | null;
}

export type PlaceOrderResult =
    | { ok: true; order: Order }
    | { ok: false; error: "empty_cart" | "invalid_name" };

/**
 * Build the order for `cart`. `orderId` and `now` are injected (not generated
 * here) so the function stays pure and deterministic under test.
 *
 * Rules:
 *  - The cart must have at least one line that resolves to a real product, else
 *    `empty_cart` (stale lines price to nothing — see `buildCartView`).
 *  - A non-blank `customerName` is required.
 *  - If `discount` is given, the % is applied to the subtotal (rounded to the
 *    nearest cent by `percentOff`); `totalCents = subtotalCents - discountCents`.
 */
export function placeOrder(
    cart: Cart,
    products: readonly Product[],
    input: PlaceOrderInput,
): PlaceOrderResult {
    const view = buildCartView(cart, products);
    if (view.items.length === 0) {
        return { ok: false, error: "empty_cart" };
    }

    const name = input.customerName.trim();
    if (name.length === 0) {
        return { ok: false, error: "invalid_name" };
    }

    const items: OrderItem[] = view.items.map((line) => ({
        productId: line.productId,
        name: line.name,
        quantity: line.quantity,
        unitPriceCents: line.unitPriceCents,
    }));

    const subtotalCents = view.subtotalCents;
    const discountCents = input.discount
        ? percentOff(subtotalCents, input.discount.percent)
        : 0;

    const order: Order = {
        id: input.orderId,
        userId: input.userId,
        customerName: name,
        items,
        subtotalCents,
        discountCents,
        totalCents: subtotalCents - discountCents,
        couponCode: input.discount?.code ?? null,
        createdAt: input.now,
    };

    return { ok: true, order };
}
