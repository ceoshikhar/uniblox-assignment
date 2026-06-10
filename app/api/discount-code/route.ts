import { rewardCouponIfEligible } from "@/lib/coupons";
import { apiError } from "@/lib/http";
import { ensureSession, getUserId } from "@/lib/session";
import { store } from "@/lib/store";

/**
 * POST /api/discount-code — admin API #1: generate a discount code if the
 * nth-order condition is currently satisfied, awarding it to the calling user.
 *
 * "Admin" here means a privileged/internal operation, not a human minting codes:
 * the same `rewardCouponIfEligible` runs in-process at the end of checkout (the
 * usual path). This HTTP surface exposes it as the assignment's named admin
 * operation. It's unauthenticated in the demo — in production it would be gated
 * (see DECISIONS.md). Idempotent: if the user already holds an active coupon it
 * returns that one instead of minting another.
 */
export async function POST() {
    const userId = await getUserId();
    if (!userId) {
        return apiError(401, "no_session", "No session — reload the page.");
    }
    ensureSession(userId);

    const now = Date.now();
    const reward = rewardCouponIfEligible(userId, store.orders.length, now);
    if (!reward.ok) {
        return apiError(
            400,
            "not_eligible",
            "No discount available right now — keep shopping.",
        );
    }

    return Response.json({ coupon: reward.coupon });
}
