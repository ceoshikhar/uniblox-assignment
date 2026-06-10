import { buildCartView, type CartView } from "@/lib/cart";
import { getProducts } from "@/lib/products";
import { getUserId } from "@/lib/session";
import { store } from "@/lib/store";

/**
 * Load the current browser's cart as a read model.
 *
 * This is the server-side orchestration shared by everything that needs to
 * *show* the cart — the header badge, the `/cart` page, and `GET /api/cart` —
 * so the "read userId → look up store → build view" sequence lives in one place.
 *
 * It is a pure read: no clock, no mutation. (Sessions are recorded at the
 * request-time write points — the cart/checkout route handlers — not during a
 * Server Component render.) A browser with no `userId` yet gets an empty view
 * (id `""`). It is implicitly server-only — it imports `next/headers`.
 */
export async function loadCurrentCartView(): Promise<CartView> {
    const userId = await getUserId();
    if (!userId) return { id: "", items: [], subtotalCents: 0 };

    const cart = store.carts.get(userId) ?? { id: userId, items: [] };
    const products = await getProducts();
    return buildCartView(cart, products);
}

/** Total number of items in the current cart (sum of line quantities). */
export async function getCartCount(): Promise<number> {
    const view = await loadCurrentCartView();
    return view.items.reduce((sum, item) => sum + item.quantity, 0);
}
