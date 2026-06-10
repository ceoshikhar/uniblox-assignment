import { buildCartView, type CartView } from "@/lib/cart";
import { getProducts } from "@/lib/products";
import { getCartId } from "@/lib/session";
import { store } from "@/lib/store";

/**
 * Load the current browser's cart as a read model.
 *
 * This is the server-side orchestration shared by everything that needs to
 * *show* the cart — the header badge, the `/cart` page, and `GET /api/cart` —
 * so the "read cookie → look up store → build view" sequence lives in one place.
 *
 * It is a read: no cookie is minted here. A browser with no cart yet gets an
 * empty view (id `""`). It is implicitly server-only — it imports `next/headers`
 * (via `getCartId`), which errors if ever pulled into a client bundle.
 */
export async function loadCurrentCartView(): Promise<CartView> {
  const cartId = await getCartId();
  if (!cartId) return { id: "", items: [], subtotalCents: 0 };

  const cart = store.carts.get(cartId) ?? { id: cartId, items: [] };
  const products = await getProducts();
  return buildCartView(cart, products);
}

/** Total number of items in the current cart (sum of line quantities). */
export async function getCartCount(): Promise<number> {
  const view = await loadCurrentCartView();
  return view.items.reduce((sum, item) => sum + item.quantity, 0);
}
