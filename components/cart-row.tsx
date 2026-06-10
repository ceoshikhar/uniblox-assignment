"use client";

import type { CartLineView } from "@/lib/cart";
import { removeCartItem, setCartItemQuantity } from "@/lib/cart-api";
import { CART_QTY_MAX, CART_QTY_MIN } from "@/lib/config";
import { formatCents } from "@/lib/money";
import { useRefreshAction } from "@/hooks/use-refresh-action";
import { Button } from "@/components/ui/button";

/**
 * One editable cart line (client component).
 *
 * Renders the product, a quantity stepper (clamped to [1, 10] at the edges),
 * a remove action, and the line total. Each edit calls the cart API then
 * refreshes server components so the page and header reflect the updated cart.
 */
export function CartRow({ item }: { item: CartLineView }) {
    const { pending: busy, run } = useRefreshAction();

    const setQuantity = (quantity: number) =>
        run(() => setCartItemQuantity(item.productId, quantity));
    const remove = () => run(() => removeCartItem(item.productId));

    return (
        <li className="flex items-center gap-4 px-4 py-3">
            <span className="text-2xl" aria-hidden>
                {item.emoji}
            </span>

            <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{item.name}</p>
                <p className="text-muted-foreground text-sm">
                    {formatCents(item.unitPriceCents)} each
                </p>
            </div>

            <div className="flex items-center gap-1">
                <Button
                    variant="outline"
                    size="icon"
                    aria-label={`Decrease ${item.name} quantity`}
                    disabled={busy || item.quantity <= CART_QTY_MIN}
                    onClick={() => setQuantity(item.quantity - 1)}
                >
                    −
                </Button>
                <span
                    className="w-8 text-center tabular-nums"
                    aria-live="polite"
                >
                    {item.quantity}
                </span>
                <Button
                    variant="outline"
                    size="icon"
                    aria-label={`Increase ${item.name} quantity`}
                    disabled={busy || item.quantity >= CART_QTY_MAX}
                    onClick={() => setQuantity(item.quantity + 1)}
                >
                    +
                </Button>
            </div>

            <span className="w-24 text-right font-semibold tabular-nums">
                {formatCents(item.lineTotalCents)}
            </span>

            <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground"
                aria-label={`Remove ${item.name}`}
                disabled={busy}
                onClick={remove}
            >
                Remove
            </Button>
        </li>
    );
}
