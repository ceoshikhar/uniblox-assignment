import Link from "next/link";

import { loadCurrentCartView } from "@/lib/cart-server";
import { getUnusedCoupon } from "@/lib/coupons";
import { formatCents } from "@/lib/money";
import { getSavedName, getUserId } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { CheckoutForm, type HeldCoupon } from "@/components/checkout-form";

/**
 * Checkout page (Server Component).
 *
 * Renders the order summary straight from the cart and hands the name input,
 * discount-code entry, and place-order action to `CheckoutForm`. It passes the
 * user's held coupon (if any) down so the form can preview the discount
 * client-side; the server still re-validates the code when the order is placed.
 */
export default async function CheckoutPage() {
    const cart = await loadCurrentCartView();

    if (cart.items.length === 0) {
        return (
            <main className="mx-auto max-w-2xl px-6 py-12">
                <h1 className="mb-2 text-3xl font-bold tracking-tight">
                    Checkout
                </h1>
                <p className="text-muted-foreground mb-6">
                    Your cart is empty — nothing to check out.
                </p>
                <Button asChild variant="outline">
                    <Link href="/">Continue shopping</Link>
                </Button>
            </main>
        );
    }

    const userId = await getUserId();
    const coupon = userId ? getUnusedCoupon(userId) : undefined;
    const heldCoupon: HeldCoupon | null = coupon
        ? {
              code: coupon.code,
              percent: coupon.percent,
              expiresAt: coupon.expiresAt,
          }
        : null;
    const savedName = userId ? getSavedName(userId) : undefined;

    return (
        <main className="mx-auto max-w-2xl px-6 py-12">
            <h1 className="mb-6 text-3xl font-bold tracking-tight">Checkout</h1>

            <ul className="divide-border mb-6 divide-y rounded-lg border">
                {cart.items.map((item) => (
                    <li
                        key={item.productId}
                        className="flex items-center justify-between px-4 py-3"
                    >
                        <span>
                            <span aria-hidden className="mr-2">
                                {item.emoji}
                            </span>
                            {item.name}
                            <span className="text-muted-foreground">
                                {" "}
                                × {item.quantity}
                            </span>
                        </span>
                        <span className="tabular-nums">
                            {formatCents(item.lineTotalCents)}
                        </span>
                    </li>
                ))}
            </ul>

            <CheckoutForm
                subtotalCents={cart.subtotalCents}
                heldCoupon={heldCoupon}
                defaultName={savedName ?? ""}
            />
        </main>
    );
}
