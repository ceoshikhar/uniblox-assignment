import type { CartView } from "@/lib/cart";

/**
 * Browser-side client for the cart API.
 *
 * One named function per operation, each returning the updated cart view (or
 * throwing an `Error` carrying the server's message on failure). Components call
 * these instead of hand-rolling `fetch`, so URL/shape/error-handling details
 * live in one place.
 */

async function cartRequest(url: string, init?: RequestInit): Promise<CartView> {
    const res = await fetch(url, {
        headers: { "Content-Type": "application/json" },
        ...init,
    });
    if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
            error?: { message?: string };
        } | null;
        throw new Error(data?.error?.message ?? "Cart request failed.");
    }
    const data = (await res.json()) as { cart: CartView };
    return data.cart;
}

/** Add `quantity` of a product to the cart (merges into an existing line). */
export function addCartItem(
    productId: string,
    quantity: number,
): Promise<CartView> {
    return cartRequest("/api/cart/items", {
        method: "POST",
        body: JSON.stringify({ productId, quantity }),
    });
}

/** Set an existing line's quantity to an exact value (1–10). */
export function setCartItemQuantity(
    productId: string,
    quantity: number,
): Promise<CartView> {
    return cartRequest(`/api/cart/items/${encodeURIComponent(productId)}`, {
        method: "PATCH",
        body: JSON.stringify({ quantity }),
    });
}

/** Remove a line from the cart entirely. */
export function removeCartItem(productId: string): Promise<CartView> {
    return cartRequest(`/api/cart/items/${encodeURIComponent(productId)}`, {
        method: "DELETE",
    });
}

/** Empty the cart. */
export function clearCart(): Promise<CartView> {
    return cartRequest("/api/cart", { method: "DELETE" });
}
