import Link from "next/link";

import { getUnusedCoupon } from "@/lib/coupons";
import { formatCents } from "@/lib/money";
import { getUserId } from "@/lib/session";
import { store } from "@/lib/store";
import { Button } from "@/components/ui/button";

/**
 * Order confirmation (Server Component).
 *
 * Shown after a successful checkout. Looks the order up by id, scoped to the
 * current user so you can only see your own. Navigating here also re-renders the
 * layout, so a coupon the order just earned shows up in the site-wide banner
 * without a manual refresh.
 */
export default async function OrderConfirmationPage({
    params,
}: {
    params: Promise<{ orderId: string }>;
}) {
    const { orderId } = await params;
    const userId = await getUserId();
    const order = store.orders.find(
        (o) => o.id === orderId && o.userId === userId,
    );
    // A coupon the shopper now holds for next time (earned on this order, or still
    // unspent from before). Unused-and-fresh, so no clock read needed here.
    const coupon = userId ? getUnusedCoupon(userId) : undefined;

    if (!order) {
        return (
            <main className="mx-auto max-w-2xl px-6 py-12">
                <h1 className="mb-2 text-3xl font-bold tracking-tight">
                    Order not found
                </h1>
                <p className="text-muted-foreground mb-6">
                    We couldn&apos;t find that order for your session.
                </p>
                <Button asChild variant="outline">
                    <Link href="/">Back to shop</Link>
                </Button>
            </main>
        );
    }

    return (
        <main className="mx-auto max-w-2xl px-6 py-12">
            <h1 className="mb-1 text-3xl font-bold tracking-tight">
                Thank you for shopping with us.
            </h1>
            <p className="text-muted-foreground mb-6">
                Order confirmed for {order.customerName}.
            </p>

            <ul className="divide-border mb-4 divide-y rounded-lg border">
                {order.items.map((item) => (
                    <li
                        key={item.productId}
                        className="flex items-center justify-between px-4 py-3"
                    >
                        <span>
                            {item.name}
                            <span className="text-muted-foreground">
                                {" "}
                                × {item.quantity}
                            </span>
                        </span>
                        <span className="tabular-nums">
                            {formatCents(item.unitPriceCents * item.quantity)}
                        </span>
                    </li>
                ))}
            </ul>

            <dl className="space-y-1 border-t pt-4 text-sm">
                <div className="flex justify-between">
                    <dt className="text-muted-foreground">Subtotal</dt>
                    <dd className="tabular-nums">
                        {formatCents(order.subtotalCents)}
                    </dd>
                </div>
                {order.discountCents > 0 ? (
                    <div className="flex justify-between text-emerald-700">
                        <dt>Discount ({order.couponCode})</dt>
                        <dd className="tabular-nums">
                            −{formatCents(order.discountCents)}
                        </dd>
                    </div>
                ) : null}
                <div className="flex justify-between text-base font-semibold">
                    <dt>Total paid</dt>
                    <dd className="tabular-nums">
                        {formatCents(order.totalCents)}
                    </dd>
                </div>
            </dl>

            {coupon ? (
                <p className="mt-6 rounded-md bg-emerald-50 px-4 py-3 text-center text-emerald-900">
                    🎉 You&apos;ve earned <strong>{coupon.percent}% off</strong>{" "}
                    your next order — use code{" "}
                    <code className="font-mono font-semibold">
                        {coupon.code}
                    </code>{" "}
                    at checkout.
                </p>
            ) : null}

            <Button asChild className="mt-6">
                <Link href="/">Continue shopping</Link>
            </Button>
        </main>
    );
}
