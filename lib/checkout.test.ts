import { describe, it, expect } from "vitest";

import { placeOrder } from "@/lib/checkout";
import type { Cart, Product } from "@/lib/types";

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

function cartOf(items: Cart["items"]): Cart {
    return { id: "u1", items };
}

const BASE = {
    customerName: "Ada",
    userId: "u1",
    orderId: "order-1",
    now: 1000,
};

describe("placeOrder", () => {
    it("builds an order with snapshotted lines and correct totals (no discount)", () => {
        const cart = cartOf([
            { productId: "mouse", quantity: 2 },
            { productId: "keyboard", quantity: 1 },
        ]);

        const result = placeOrder(cart, PRODUCTS, BASE);

        expect(result.ok).toBe(true);
        if (!result.ok) return;
        const { order } = result;
        expect(order.id).toBe("order-1");
        expect(order.userId).toBe("u1");
        expect(order.createdAt).toBe(1000);
        expect(order.subtotalCents).toBe(4999 * 2 + 8999); // 18997
        expect(order.discountCents).toBe(0);
        expect(order.totalCents).toBe(order.subtotalCents);
        expect(order.couponCode).toBeNull();
        expect(order.items).toEqual([
            {
                productId: "mouse",
                name: "Mouse",
                quantity: 2,
                unitPriceCents: 4999,
            },
            {
                productId: "keyboard",
                name: "Keyboard",
                quantity: 1,
                unitPriceCents: 8999,
            },
        ]);
    });

    it("applies a discount (rounded to the nearest cent) and records the code", () => {
        const cart = cartOf([{ productId: "mouse", quantity: 1 }]); // 4999
        const result = placeOrder(cart, PRODUCTS, {
            ...BASE,
            discount: { code: "SAVE10-ABC123", percent: 10 },
        });
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        expect(result.order.subtotalCents).toBe(4999);
        expect(result.order.discountCents).toBe(500); // 10% of 4999 = 499.9 -> 500
        expect(result.order.totalCents).toBe(4499);
        expect(result.order.couponCode).toBe("SAVE10-ABC123");
    });

    it("trims the customer name", () => {
        const result = placeOrder(
            cartOf([{ productId: "mouse", quantity: 1 }]),
            PRODUCTS,
            {
                ...BASE,
                customerName: "  Grace Hopper  ",
            },
        );
        expect(result.ok && result.order.customerName).toBe("Grace Hopper");
    });

    it("rejects a blank name", () => {
        const result = placeOrder(
            cartOf([{ productId: "mouse", quantity: 1 }]),
            PRODUCTS,
            {
                ...BASE,
                customerName: "   ",
            },
        );
        expect(result).toEqual({ ok: false, error: "invalid_name" });
    });

    it("rejects an empty cart", () => {
        const result = placeOrder(cartOf([]), PRODUCTS, BASE);
        expect(result).toEqual({ ok: false, error: "empty_cart" });
    });

    it("rejects a cart of only stale products (prices to nothing)", () => {
        const result = placeOrder(
            cartOf([{ productId: "ghost", quantity: 3 }]),
            PRODUCTS,
            BASE,
        );
        expect(result).toEqual({ ok: false, error: "empty_cart" });
    });
});
