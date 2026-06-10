import { getActiveCoupon } from "@/lib/coupons";
import { getNow } from "@/lib/now";
import { getUserId } from "@/lib/session";

/**
 * Site-wide coupon banner (Server Component).
 *
 * If the current user is holding an active (unused, unexpired) coupon, it sits
 * at the top of every page reminding them they have a discount waiting for their
 * next order. Renders nothing otherwise. Because it reads server-side, it
 * appears as soon as the shopper navigates after earning a code.
 */
export async function CouponBanner() {
    const userId = await getUserId();
    if (!userId) return null;

    const coupon = getActiveCoupon(userId, await getNow());
    if (!coupon) return null;

    return (
        <div className="bg-emerald-600 px-6 py-2 text-center text-sm text-white">
            🎉 You&apos;ve got <strong>{coupon.percent}% off</strong> your next
            order — use code{" "}
            <code className="font-mono font-semibold">{coupon.code}</code> at
            checkout.
        </div>
    );
}
