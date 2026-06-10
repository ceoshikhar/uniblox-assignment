import { loadCurrentCartView } from "@/lib/cart-server";
import { getUserId } from "@/lib/session";
import { store } from "@/lib/store";

/**
 * GET /api/cart — the current cart as a read model (line items + subtotal).
 *
 * This is a safe read, so it never mints a cart cookie: a browser with no cart
 * yet simply gets an empty cart back. Only `POST /api/cart/items` establishes
 * the cookie.
 */
export async function GET() {
    const cart = await loadCurrentCartView();
    return Response.json({ cart });
}

/**
 * DELETE /api/cart — clear the cart (remove every line).
 *
 * Implemented by dropping the cart from the store; the user's identity stays, so
 * the next add simply starts a fresh cart under the same `userId`. Idempotent:
 * clearing when there is no cart still succeeds with an empty cart.
 */
export async function DELETE() {
    const userId = await getUserId();
    if (userId) store.carts.delete(userId);
    return Response.json({
        cart: { id: userId ?? "", items: [], subtotalCents: 0 },
    });
}
