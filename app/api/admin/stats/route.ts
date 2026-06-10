import { connection } from "next/server";

import { computeStats } from "@/lib/stats";
import { store } from "@/lib/store";

/**
 * GET /api/admin/stats — admin API #2: a live snapshot of store activity.
 *
 * Returns total items sold, gross/net revenue, total discount given, the full
 * coupon ledger, and the order history (see `AdminStats`). The `/admin`
 * dashboard polls this endpoint.
 *
 * `connection()` forces request-time execution: this reads mutable in-memory
 * state, so it must never be prerendered/cached at build (it would freeze an
 * empty store). Unauthenticated in the demo — in production this would be gated
 * behind admin auth (see DECISIONS.md).
 */
export async function GET() {
    await connection();
    const stats = computeStats(store.orders, store.coupons, Date.now());
    return Response.json(stats);
}
