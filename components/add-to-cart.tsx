"use client";

import { useState } from "react";

import { addCartItem } from "@/lib/cart-api";
import { CART_QTY_MAX, CART_QTY_MIN } from "@/lib/config";
import { useRefreshAction } from "@/hooks/use-refresh-action";
import { Button } from "@/components/ui/button";

/** Quantity options 1..CART_QTY_MAX for the selector. */
const QUANTITIES = Array.from(
    { length: CART_QTY_MAX - CART_QTY_MIN + 1 },
    (_, i) => CART_QTY_MIN + i,
);

/**
 * Add-to-cart control for a single product (client component).
 *
 * Picks a quantity and calls the cart API; on success `useRefreshAction`
 * re-renders the route's Server Components (including the header cart badge),
 * so the UI reflects the new cart without a full reload or a client cart store.
 */
export function AddToCart({ productId }: { productId: string }) {
    const [quantity, setQuantity] = useState(CART_QTY_MIN);
    const { pending, error, run } = useRefreshAction();

    const add = () => run(() => addCartItem(productId, quantity));

    return (
        <div className="flex w-full flex-col gap-2">
            <div className="flex items-center gap-2">
                <label className="sr-only" htmlFor={`qty-${productId}`}>
                    Quantity
                </label>
                <select
                    id={`qty-${productId}`}
                    className="border-input bg-background h-9 rounded-md border px-2 text-sm"
                    value={quantity}
                    disabled={pending}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                >
                    {QUANTITIES.map((q) => (
                        <option key={q} value={q}>
                            {q}
                        </option>
                    ))}
                </select>
                <Button className="flex-1" onClick={add} disabled={pending}>
                    {pending ? "Adding…" : "Add to cart"}
                </Button>
            </div>
            {error ? (
                <p className="text-destructive text-sm" role="alert">
                    {error}
                </p>
            ) : null}
        </div>
    );
}
