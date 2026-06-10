import type { Cart, Product } from "@/lib/types";
import { CART_QTY_MAX, CART_QTY_MIN } from "@/lib/config";

/**
 * Pure cart logic — no store, no cookies, no Next.js.
 *
 * Everything here is a deterministic function over plain data, which is what
 * makes the cart rules unit-testable in isolation. The route handlers own the
 * impure concerns (the cookie that identifies the cart, reading/writing the
 * in-memory store) and call into these functions.
 */

/** A cart line enriched with product details and its computed line total. */
export interface CartLineView {
    productId: string;
    name: string;
    emoji: string;
    quantity: number;
    unitPriceCents: number;
    /** unitPriceCents * quantity. */
    lineTotalCents: number;
}

/** A cart enriched with per-line and subtotal amounts — the API/UI read model. */
export interface CartView {
    id: string;
    items: CartLineView[];
    /** Sum of every line total, before any discount. */
    subtotalCents: number;
}

/** The outcome of an add-to-cart attempt: either the updated cart or a reason it failed. */
export type AddToCartResult =
    | { ok: true; cart: Cart }
    | { ok: false; error: "unknown_product" | "invalid_quantity" };

/** The outcome of setting a line's quantity: the updated cart or a reason it failed. */
export type SetQuantityResult =
    | { ok: true; cart: Cart }
    | { ok: false; error: "invalid_quantity" | "not_in_cart" };

/** Clamp a quantity into the allowed per-line range [CART_QTY_MIN, CART_QTY_MAX]. */
export function clampQuantity(quantity: number): number {
    return Math.min(CART_QTY_MAX, Math.max(CART_QTY_MIN, quantity));
}

/**
 * Add `quantity` of `productId` to `cart`, returning a new cart (the input is
 * not mutated).
 *
 * Rules:
 *  - The product must exist in `products`, else `unknown_product`.
 *  - `quantity` must be a positive integer, else `invalid_quantity`.
 *  - Adding to an existing line merges (sums) the quantities; the resulting line
 *    is clamped to CART_QTY_MAX so a line can never exceed the cap.
 *
 * `products` is passed in rather than fetched here so this stays pure and
 * synchronous; the caller supplies the catalogue (see `getProducts`).
 */
export function addToCart(
    cart: Cart,
    productId: string,
    quantity: number,
    products: readonly Product[],
): AddToCartResult {
    if (!Number.isInteger(quantity) || quantity < CART_QTY_MIN) {
        return { ok: false, error: "invalid_quantity" };
    }
    if (!products.some((p) => p.id === productId)) {
        return { ok: false, error: "unknown_product" };
    }

    const existing = cart.items.find((item) => item.productId === productId);
    const mergedQuantity = clampQuantity((existing?.quantity ?? 0) + quantity);

    const items = existing
        ? cart.items.map((item) =>
              item.productId === productId
                  ? { ...item, quantity: mergedQuantity }
                  : item,
          )
        : [...cart.items, { productId, quantity: mergedQuantity }];

    return { ok: true, cart: { ...cart, items } };
}

/**
 * Set an existing line's quantity to an exact value, returning a new cart.
 *
 * Unlike `addToCart` (which clamps a lenient "add this much" request), a `set`
 * is precise: the quantity must be an integer within [CART_QTY_MIN,
 * CART_QTY_MAX] or it is rejected, and the line must already exist (use
 * `addToCart` to create one, `removeFromCart` to delete one). Removing via a
 * quantity of 0 is intentionally not allowed here — removal is its own operation.
 */
export function setQuantity(
    cart: Cart,
    productId: string,
    quantity: number,
): SetQuantityResult {
    if (
        !Number.isInteger(quantity) ||
        quantity < CART_QTY_MIN ||
        quantity > CART_QTY_MAX
    ) {
        return { ok: false, error: "invalid_quantity" };
    }
    if (!cart.items.some((item) => item.productId === productId)) {
        return { ok: false, error: "not_in_cart" };
    }

    const items = cart.items.map((item) =>
        item.productId === productId ? { ...item, quantity } : item,
    );
    return { ok: true, cart: { ...cart, items } };
}

/**
 * Remove a line from the cart, returning a new cart. Idempotent: removing a
 * product that isn't in the cart is a no-op (returns an equivalent cart) rather
 * than an error, so a double-click or stale UI can't fail.
 */
export function removeFromCart(cart: Cart, productId: string): Cart {
    return {
        ...cart,
        items: cart.items.filter((item) => item.productId !== productId),
    };
}

/** Empty the cart, returning a new cart with no items. */
export function clearCart(cart: Cart): Cart {
    return { ...cart, items: [] };
}

/**
 * Build the read model for a cart: resolve each line against the catalogue,
 * compute line totals and the subtotal.
 *
 * Lines whose product is no longer in the catalogue are dropped, so a stale
 * cart can never produce a price for an item that doesn't exist.
 */
export function buildCartView(
    cart: Cart,
    products: readonly Product[],
): CartView {
    const byId = new Map(products.map((p) => [p.id, p]));

    const items: CartLineView[] = [];
    for (const line of cart.items) {
        const product = byId.get(line.productId);
        if (!product) continue;
        items.push({
            productId: product.id,
            name: product.name,
            emoji: product.emoji,
            quantity: line.quantity,
            unitPriceCents: product.priceCents,
            lineTotalCents: product.priceCents * line.quantity,
        });
    }

    const subtotalCents = items.reduce(
        (sum, item) => sum + item.lineTotalCents,
        0,
    );
    return { id: cart.id, items, subtotalCents };
}
