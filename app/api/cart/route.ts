import { loadCurrentCartView } from "@/lib/cart-server";
import { getCartId } from "@/lib/session";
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
 * Implemented by dropping the cart from the store; the cookie stays, so the next
 * add simply starts a fresh cart under the same id. Idempotent: clearing when
 * there is no cart still succeeds with an empty cart.
 */
export async function DELETE() {
  const cartId = await getCartId();
  if (cartId) store.carts.delete(cartId);
  return Response.json({
    cart: { id: cartId ?? "", items: [], subtotalCents: 0 },
  });
}
