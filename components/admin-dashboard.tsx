"use client";

import { useEffect, useState } from "react";

import { fetchStats } from "@/lib/admin-api";
import { formatCents } from "@/lib/money";
import type { AdminStats, CouponStatus } from "@/lib/stats";

/** How often the dashboard re-polls the stats endpoint. */
const POLL_INTERVAL_MS = 3000;

/**
 * Admin dashboard (client component).
 *
 * Polls `GET /api/admin/stats` every few seconds so the numbers stay "live" as
 * orders come in — no manual refresh. Polling (vs. websockets/SSE) is the
 * simplest thing that fits an in-memory demo; the trade-off is a few seconds of
 * staleness. We fetch in an effect (client-only) so there's no server render of
 * request-time data and no clock read during SSR.
 */
export function AdminDashboard() {
    const [stats, setStats] = useState<AdminStats | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;

        async function load() {
            try {
                const next = await fetchStats();
                if (!cancelled) {
                    setStats(next);
                    setError(null);
                }
            } catch (e) {
                if (!cancelled) {
                    setError(
                        e instanceof Error
                            ? e.message
                            : "Failed to load stats.",
                    );
                }
            }
        }

        load();
        const timer = setInterval(load, POLL_INTERVAL_MS);
        return () => {
            cancelled = true;
            clearInterval(timer);
        };
    }, []);

    if (error && !stats) {
        return (
            <p className="text-destructive text-sm" role="alert">
                {error}
            </p>
        );
    }

    if (!stats) {
        return <p className="text-muted-foreground text-sm">Loading stats…</p>;
    }

    return (
        <div className="space-y-8">
            <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <Stat label="Orders" value={String(stats.orderCount)} />
                <Stat label="Items sold" value={String(stats.itemsPurchased)} />
                <Stat label="Revenue" value={formatCents(stats.revenueCents)} />
                <Stat
                    label="Discounts given"
                    value={`−${formatCents(stats.totalDiscountCents)}`}
                />
            </section>

            <section>
                <h2 className="mb-3 text-lg font-semibold">
                    Discount codes{" "}
                    <span className="text-muted-foreground text-sm font-normal">
                        ({stats.couponsRedeemed} of {stats.couponsMinted}{" "}
                        redeemed)
                    </span>
                </h2>
                {stats.coupons.length === 0 ? (
                    <p className="text-muted-foreground text-sm">
                        No codes minted yet.
                    </p>
                ) : (
                    <ul className="divide-border divide-y rounded-lg border">
                        {[...stats.coupons].reverse().map((coupon) => (
                            <li
                                key={coupon.code}
                                className="flex items-center justify-between px-4 py-2.5 text-sm"
                            >
                                <span className="flex items-center gap-3">
                                    <code className="font-mono font-semibold">
                                        {coupon.code}
                                    </code>
                                    <span className="text-muted-foreground">
                                        {coupon.percent}% off
                                    </span>
                                </span>
                                <CouponBadge status={coupon.status} />
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            <section>
                <h2 className="mb-3 text-lg font-semibold">Order history</h2>
                {stats.orders.length === 0 ? (
                    <p className="text-muted-foreground text-sm">
                        No orders yet.
                    </p>
                ) : (
                    <div className="overflow-x-auto rounded-lg border">
                        <table className="w-full text-sm">
                            <thead className="text-muted-foreground border-b text-left">
                                <tr>
                                    <th className="px-4 py-2 font-medium">
                                        Customer
                                    </th>
                                    <th className="px-4 py-2 text-right font-medium">
                                        Items
                                    </th>
                                    <th className="px-4 py-2 text-right font-medium">
                                        Subtotal
                                    </th>
                                    <th className="px-4 py-2 text-right font-medium">
                                        Discount
                                    </th>
                                    <th className="px-4 py-2 text-right font-medium">
                                        Total
                                    </th>
                                    <th className="px-4 py-2 font-medium">
                                        Code
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-border divide-y">
                                {[...stats.orders].reverse().map((order) => (
                                    <tr key={order.id}>
                                        <td className="px-4 py-2">
                                            {order.customerName}
                                        </td>
                                        <td className="px-4 py-2 text-right tabular-nums">
                                            {order.itemCount}
                                        </td>
                                        <td className="px-4 py-2 text-right tabular-nums">
                                            {formatCents(order.subtotalCents)}
                                        </td>
                                        <td className="px-4 py-2 text-right tabular-nums">
                                            {order.discountCents > 0
                                                ? `−${formatCents(order.discountCents)}`
                                                : "—"}
                                        </td>
                                        <td className="px-4 py-2 text-right font-medium tabular-nums">
                                            {formatCents(order.totalCents)}
                                        </td>
                                        <td className="px-4 py-2">
                                            {order.couponCode ? (
                                                <code className="font-mono text-xs">
                                                    {order.couponCode}
                                                </code>
                                            ) : (
                                                <span className="text-muted-foreground">
                                                    —
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}

function Stat({ label, value }: { label: string; value: string }) {
    return (
        <div className="rounded-lg border p-4">
            <div className="text-muted-foreground text-xs uppercase tracking-wide">
                {label}
            </div>
            <div className="mt-1 text-2xl font-semibold tabular-nums">
                {value}
            </div>
        </div>
    );
}

const BADGE_STYLES: Record<CouponStatus, string> = {
    active: "bg-emerald-50 text-emerald-700",
    used: "bg-muted text-muted-foreground",
    expired: "bg-amber-50 text-amber-700",
};

function CouponBadge({ status }: { status: CouponStatus }) {
    return (
        <span
            className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${BADGE_STYLES[status]}`}
        >
            {status}
        </span>
    );
}
