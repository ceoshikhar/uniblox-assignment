"use client";

import { useState } from "react";

import { placeOrder } from "@/lib/checkout-api";
import { formatCents, percentOff } from "@/lib/money";
import { Button } from "@/components/ui/button";

/** The user's redeemable coupon, passed from the server for client-side preview. */
export interface HeldCoupon {
    code: string;
    percent: number;
    expiresAt: number;
}

/**
 * Checkout form (client component).
 *
 * Pre-fills the customer's name from their last order and, if they're holding a
 * coupon, pre-fills + auto-applies it (they can Remove it). Previews the
 * discounted total client-side; the server re-validates the code authoritatively
 * when the order is placed. On success it refreshes (so the site-wide coupon
 * banner re-renders) and navigates to the order confirmation page.
 */
export function CheckoutForm({
    subtotalCents,
    heldCoupon,
    defaultName,
}: {
    subtotalCents: number;
    heldCoupon: HeldCoupon | null;
    defaultName: string;
}) {
    // Pre-fill + auto-apply the held coupon. We don't check expiry here (reading
    // the clock during render is disallowed, and client components still SSR);
    // the manual Apply handler and the server's validateCoupon enforce expiry.
    const [name, setName] = useState(defaultName);
    const [codeInput, setCodeInput] = useState(heldCoupon?.code ?? "");
    const [applied, setApplied] = useState<{
        code: string;
        percent: number;
    } | null>(
        heldCoupon
            ? { code: heldCoupon.code, percent: heldCoupon.percent }
            : null,
    );
    const [couponError, setCouponError] = useState<string | null>(null);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState<string | null>(null);

    function applyCode() {
        const entered = codeInput.trim();
        if (!entered) return;
        if (
            !heldCoupon ||
            entered !== heldCoupon.code ||
            heldCoupon.expiresAt <= Date.now()
        ) {
            setApplied(null);
            setCouponError("That code isn't valid or has expired.");
            return;
        }
        setCouponError(null);
        setApplied({ code: heldCoupon.code, percent: heldCoupon.percent });
    }

    function removeCode() {
        setApplied(null);
        setCodeInput("");
        setCouponError(null);
    }

    async function onSubmit(event: React.FormEvent) {
        event.preventDefault();
        setPending(true);
        setError(null);
        try {
            const result = await placeOrder(name, applied?.code);
            // Full page load (not a client-side push) to the confirmation page. The
            // coupon banner lives in the root layout, which a client navigation would
            // preserve and leave stale; a fresh load re-renders the whole tree so a
            // just-earned or just-spent coupon shows immediately.
            window.location.assign(`/order/${result.order.id}`);
        } catch (e) {
            setError(e instanceof Error ? e.message : "Something went wrong.");
            setPending(false);
        }
    }

    const discountCents = applied
        ? percentOff(subtotalCents, applied.percent)
        : 0;
    const totalCents = subtotalCents - discountCents;

    return (
        <form onSubmit={onSubmit} className="rounded-lg border p-6">
            <label htmlFor="customerName" className="text-sm font-medium">
                Name
            </label>
            <input
                id="customerName"
                name="customerName"
                type="text"
                required
                value={name}
                disabled={pending}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ada Lovelace"
                className="border-input bg-background mt-1 h-10 w-full rounded-md border px-3 text-sm"
            />

            <label
                htmlFor="discountCode"
                className="mt-4 block text-sm font-medium"
            >
                Discount code
            </label>
            <div className="mt-1 flex gap-2">
                <input
                    id="discountCode"
                    name="discountCode"
                    type="text"
                    value={codeInput}
                    disabled={pending || applied !== null}
                    onChange={(e) => setCodeInput(e.target.value)}
                    placeholder="SAVE10-…"
                    className="border-input bg-background h-10 flex-1 rounded-md border px-3 text-sm uppercase"
                />
                {applied ? (
                    <Button
                        type="button"
                        variant="outline"
                        onClick={removeCode}
                        disabled={pending}
                    >
                        Remove
                    </Button>
                ) : (
                    <Button
                        type="button"
                        variant="outline"
                        onClick={applyCode}
                        disabled={pending}
                    >
                        Apply
                    </Button>
                )}
            </div>
            {couponError ? (
                <p className="text-destructive mt-1 text-sm" role="alert">
                    {couponError}
                </p>
            ) : null}

            <dl className="mt-5 space-y-1 border-t pt-4 text-sm">
                <div className="flex justify-between">
                    <dt className="text-muted-foreground">Subtotal</dt>
                    <dd className="tabular-nums">
                        {formatCents(subtotalCents)}
                    </dd>
                </div>
                {applied ? (
                    <div className="flex justify-between text-emerald-700">
                        <dt>Discount ({applied.percent}%)</dt>
                        <dd className="tabular-nums">
                            −{formatCents(discountCents)}
                        </dd>
                    </div>
                ) : null}
                <div className="flex justify-between text-base font-semibold">
                    <dt>Total</dt>
                    <dd className="tabular-nums">{formatCents(totalCents)}</dd>
                </div>
            </dl>

            <Button type="submit" className="mt-4 w-full" disabled={pending}>
                {pending ? "Placing order…" : "Place order"}
            </Button>

            {error ? (
                <p className="text-destructive mt-2 text-sm" role="alert">
                    {error}
                </p>
            ) : null}
        </form>
    );
}
