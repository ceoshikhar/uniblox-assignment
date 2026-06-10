import type { Coupon, Order } from "@/lib/types";

/**
 * Browser-side client for the checkout API. Mirrors `lib/cart-api.ts`: one named
 * function, returning typed data or throwing an `Error` with the server message.
 */

export interface CheckoutResult {
    order: Order;
    /** A coupon the order just earned (Nth-order reward), or `null`. */
    coupon: Coupon | null;
}

/** Place the current cart as an order, optionally redeeming a discount code. */
export async function placeOrder(
    customerName: string,
    discountCode?: string,
): Promise<CheckoutResult> {
    const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerName, discountCode }),
    });
    if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
            error?: { message?: string };
        } | null;
        throw new Error(data?.error?.message ?? "Checkout failed.");
    }
    return (await res.json()) as CheckoutResult;
}
