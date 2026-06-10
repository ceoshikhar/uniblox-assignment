import { describe, expect, it } from "vitest";

import {
    addToCart,
    buildCartView,
    clampQuantity,
    clearCart,
    removeFromCart,
    setQuantity,
} from "@/lib/cart";
import { CART_QTY_MAX } from "@/lib/config";
import type { Cart, Product } from "@/lib/types";

// A small fixed catalogue to test against, independent of the real one.
const PRODUCTS: Product[] = [
    {
        id: "mouse",
        name: "Mouse",
        priceCents: 4999,
        description: "",
        emoji: "🖱️",
    },
    {
        id: "keyboard",
        name: "Keyboard",
        priceCents: 8999,
        description: "",
        emoji: "⌨️",
    },
];

const emptyCart = (): Cart => ({ id: "cart-1", items: [] });

describe("clampQuantity", () => {
    it("clamps below the minimum up to 1", () => {
        expect(clampQuantity(0)).toBe(1);
        expect(clampQuantity(-5)).toBe(1);
    });

    it("clamps above the maximum down to the cap", () => {
        expect(clampQuantity(11)).toBe(CART_QTY_MAX);
        expect(clampQuantity(999)).toBe(CART_QTY_MAX);
    });

    it("leaves in-range quantities untouched", () => {
        expect(clampQuantity(1)).toBe(1);
        expect(clampQuantity(7)).toBe(7);
        expect(clampQuantity(10)).toBe(10);
    });
});

describe("addToCart", () => {
    it("adds a new line for a product not yet in the cart", () => {
        const result = addToCart(emptyCart(), "mouse", 2, PRODUCTS);
        expect(result).toEqual({
            ok: true,
            cart: {
                id: "cart-1",
                items: [{ productId: "mouse", quantity: 2 }],
            },
        });
    });

    it("merges quantity into an existing line", () => {
        const once = addToCart(emptyCart(), "mouse", 2, PRODUCTS);
        expect(once.ok).toBe(true);
        if (!once.ok) return;

        const twice = addToCart(once.cart, "mouse", 3, PRODUCTS);
        expect(twice.ok).toBe(true);
        if (!twice.ok) return;
        expect(twice.cart.items).toEqual([{ productId: "mouse", quantity: 5 }]);
    });

    it("clamps a merged line at the per-line maximum", () => {
        const once = addToCart(emptyCart(), "mouse", 8, PRODUCTS);
        if (!once.ok) throw new Error("expected ok");
        const twice = addToCart(once.cart, "mouse", 5, PRODUCTS); // 8 + 5 = 13 -> 10
        if (!twice.ok) throw new Error("expected ok");
        expect(twice.cart.items).toEqual([
            { productId: "mouse", quantity: CART_QTY_MAX },
        ]);
    });

    it("clamps a single oversized add down to the maximum", () => {
        const result = addToCart(emptyCart(), "mouse", 15, PRODUCTS);
        if (!result.ok) throw new Error("expected ok");
        expect(result.cart.items[0].quantity).toBe(CART_QTY_MAX);
    });

    it("keeps separate products on separate lines", () => {
        const a = addToCart(emptyCart(), "mouse", 1, PRODUCTS);
        if (!a.ok) throw new Error("expected ok");
        const b = addToCart(a.cart, "keyboard", 2, PRODUCTS);
        if (!b.ok) throw new Error("expected ok");
        expect(b.cart.items).toEqual([
            { productId: "mouse", quantity: 1 },
            { productId: "keyboard", quantity: 2 },
        ]);
    });

    it("rejects an unknown product", () => {
        const result = addToCart(emptyCart(), "nope", 1, PRODUCTS);
        expect(result).toEqual({ ok: false, error: "unknown_product" });
    });

    it("rejects a non-integer or non-positive quantity", () => {
        expect(addToCart(emptyCart(), "mouse", 0, PRODUCTS)).toEqual({
            ok: false,
            error: "invalid_quantity",
        });
        expect(addToCart(emptyCart(), "mouse", 1.5, PRODUCTS)).toEqual({
            ok: false,
            error: "invalid_quantity",
        });
        expect(addToCart(emptyCart(), "mouse", Number.NaN, PRODUCTS)).toEqual({
            ok: false,
            error: "invalid_quantity",
        });
    });

    it("does not mutate the input cart", () => {
        const cart = emptyCart();
        addToCart(cart, "mouse", 3, PRODUCTS);
        expect(cart.items).toEqual([]);
    });
});

describe("setQuantity", () => {
    const stocked = (): Cart => ({
        id: "cart-1",
        items: [
            { productId: "mouse", quantity: 4 },
            { productId: "keyboard", quantity: 2 },
        ],
    });

    it("updates an existing line to the exact quantity", () => {
        const result = setQuantity(stocked(), "mouse", 7);
        if (!result.ok) throw new Error("expected ok");
        expect(result.cart.items).toEqual([
            { productId: "mouse", quantity: 7 },
            { productId: "keyboard", quantity: 2 },
        ]);
    });

    it("rejects out-of-range or non-integer quantities (no clamping)", () => {
        expect(setQuantity(stocked(), "mouse", 0).ok).toBe(false);
        expect(setQuantity(stocked(), "mouse", 11)).toEqual({
            ok: false,
            error: "invalid_quantity",
        });
        expect(setQuantity(stocked(), "mouse", 2.5)).toEqual({
            ok: false,
            error: "invalid_quantity",
        });
    });

    it("rejects a product that is not in the cart", () => {
        expect(setQuantity(stocked(), "monitor", 3)).toEqual({
            ok: false,
            error: "not_in_cart",
        });
    });

    it("does not mutate the input cart", () => {
        const cart = stocked();
        setQuantity(cart, "mouse", 9);
        expect(cart.items[0].quantity).toBe(4);
    });
});

describe("removeFromCart", () => {
    const stocked = (): Cart => ({
        id: "cart-1",
        items: [
            { productId: "mouse", quantity: 1 },
            { productId: "keyboard", quantity: 2 },
        ],
    });

    it("removes the targeted line", () => {
        expect(removeFromCart(stocked(), "mouse").items).toEqual([
            { productId: "keyboard", quantity: 2 },
        ]);
    });

    it("is a no-op for a product not in the cart", () => {
        expect(removeFromCart(stocked(), "monitor").items).toEqual(
            stocked().items,
        );
    });

    it("does not mutate the input cart", () => {
        const cart = stocked();
        removeFromCart(cart, "mouse");
        expect(cart.items).toHaveLength(2);
    });
});

describe("clearCart", () => {
    it("empties all items but keeps the cart id", () => {
        const cart: Cart = {
            id: "cart-1",
            items: [{ productId: "mouse", quantity: 3 }],
        };
        expect(clearCart(cart)).toEqual({ id: "cart-1", items: [] });
    });

    it("does not mutate the input cart", () => {
        const cart: Cart = {
            id: "cart-1",
            items: [{ productId: "mouse", quantity: 3 }],
        };
        clearCart(cart);
        expect(cart.items).toHaveLength(1);
    });
});

describe("buildCartView", () => {
    it("computes line totals and subtotal", () => {
        const cart: Cart = {
            id: "cart-1",
            items: [
                { productId: "mouse", quantity: 2 },
                { productId: "keyboard", quantity: 1 },
            ],
        };
        const view = buildCartView(cart, PRODUCTS);
        expect(view.items).toEqual([
            {
                productId: "mouse",
                name: "Mouse",
                emoji: "🖱️",
                quantity: 2,
                unitPriceCents: 4999,
                lineTotalCents: 9998,
            },
            {
                productId: "keyboard",
                name: "Keyboard",
                emoji: "⌨️",
                quantity: 1,
                unitPriceCents: 8999,
                lineTotalCents: 8999,
            },
        ]);
        expect(view.subtotalCents).toBe(18997);
    });

    it("drops lines whose product is no longer in the catalogue", () => {
        const cart: Cart = {
            id: "cart-1",
            items: [
                { productId: "mouse", quantity: 1 },
                { productId: "ghost", quantity: 4 },
            ],
        };
        const view = buildCartView(cart, PRODUCTS);
        expect(view.items).toHaveLength(1);
        expect(view.items[0].productId).toBe("mouse");
        expect(view.subtotalCents).toBe(4999);
    });

    it("returns an empty view for an empty cart", () => {
        const view = buildCartView(emptyCart(), PRODUCTS);
        expect(view).toEqual({ id: "cart-1", items: [], subtotalCents: 0 });
    });
});
