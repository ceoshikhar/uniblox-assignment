import { buildCartView, removeFromCart, setQuantity } from "@/lib/cart";
import { apiError } from "@/lib/http";
import { getProducts } from "@/lib/products";
import { getUserId } from "@/lib/session";
import { store } from "@/lib/store";

/** Human-readable messages for the failure reasons `setQuantity` can return. */
const SET_ERRORS = {
    invalid_quantity: {
        status: 400,
        message: "`quantity` must be an integer between 1 and 10.",
    },
    not_in_cart: { status: 404, message: "That product is not in your cart." },
} as const;

type Context = { params: Promise<{ productId: string }> };

/**
 * PATCH /api/cart/items/:productId — set an existing line's quantity exactly.
 *
 * Body: `{ quantity: number }` (1–10). To remove a line use DELETE, not
 * quantity 0. These are edits to an existing cart, so they never mint a cookie:
 * if there is no cart, there is nothing to edit (404).
 */
export async function PATCH(request: Request, { params }: Context) {
    const { productId } = await params;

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
    const { quantity } = (body ?? {}) as { quantity?: unknown };
    if (typeof quantity !== "number") {
        return apiError(
            400,
            "invalid_quantity",
            "`quantity` must be a number.",
        );
    }

    const cart = await loadCartForEdit();
    if (!cart) return apiError(404, "no_cart", "No cart to update.");

    const result = setQuantity(cart, productId, quantity);
    if (!result.ok) {
        const { status, message } = SET_ERRORS[result.error];
        return apiError(status, result.error, message);
    }

    store.carts.set(cart.id, result.cart);
    const products = await getProducts();
    return Response.json({ cart: buildCartView(result.cart, products) });
}

/**
 * DELETE /api/cart/items/:productId — remove a line entirely.
 *
 * Idempotent: removing a product that isn't in the cart still succeeds with the
 * (unchanged) cart, so a double-click or stale UI won't error.
 */
export async function DELETE(_request: Request, { params }: Context) {
    const { productId } = await params;

    const cart = await loadCartForEdit();
    if (!cart) return apiError(404, "no_cart", "No cart to update.");

    const updated = removeFromCart(cart, productId);
    store.carts.set(cart.id, updated);
    const products = await getProducts();
    return Response.json({ cart: buildCartView(updated, products) });
}

/** Load the current user's stored cart for an edit, or `null` if none exists. */
async function loadCartForEdit() {
    const userId = await getUserId();
    if (!userId) return null;
    return store.carts.get(userId) ?? null;
}
