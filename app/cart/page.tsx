import Link from "next/link";

import { loadCurrentCartView } from "@/lib/cart-server";
import { formatCents } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { CartRow } from "@/components/cart-row";
import { ClearCartButton } from "@/components/clear-cart-button";

/**
 * Cart page (Server Component).
 *
 * Reads the current cart on the server and renders its lines + subtotal. There
 * is no client-side cart state: add-to-cart on the storefront calls
 * `router.refresh()`, which re-renders this page (and the header) from the
 * server. Quantities here are read-only for now — line editing/removal is a
 * later enhancement; the storefront's quantity selector covers picking amounts.
 */
export default async function CartPage() {
    const cart = await loadCurrentCartView();

    if (cart.items.length === 0) {
        return (
            <main className="mx-auto max-w-3xl px-6 py-12">
                <h1 className="mb-2 text-3xl font-bold tracking-tight">
                    Your cart
                </h1>
                <p className="text-muted-foreground mb-6">
                    Your cart is empty.
                </p>
                <Button asChild variant="outline">
                    <Link href="/">Continue shopping</Link>
                </Button>
            </main>
        );
    }

    return (
        <main className="mx-auto max-w-3xl px-6 py-12">
            <div className="mb-6 flex items-center justify-between">
                <h1 className="text-3xl font-bold tracking-tight">Your cart</h1>
                <ClearCartButton />
            </div>

            <ul className="divide-border divide-y rounded-lg border">
                {cart.items.map((item) => (
                    <CartRow key={item.productId} item={item} />
                ))}
            </ul>

            <div className="mt-6 flex items-center justify-between border-t pt-4">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="text-2xl font-semibold tabular-nums">
                    {formatCents(cart.subtotalCents)}
                </span>
            </div>

            <div className="mt-6 flex justify-end gap-3">
                <Button asChild variant="outline">
                    <Link href="/">Continue shopping</Link>
                </Button>
                {/* Checkout flow is built in the next ticket (T4). */}
                <Button asChild>
                    <Link href="/checkout">Checkout</Link>
                </Button>
            </div>
        </main>
    );
}
