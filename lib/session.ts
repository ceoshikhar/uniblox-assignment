import { cookies } from "next/headers";

import { USER_COOKIE } from "@/lib/config";
import { store } from "@/lib/store";

/**
 * Shopper identity — a single opaque `userId` cookie, no auth.
 *
 * The cookie is *minted* in `proxy.ts` on the first visit (a Server Component
 * can't set cookies, so it has to happen before the request reaches the app).
 * By the time any of this runs, the cookie already exists, so the server side
 * only ever *reads* it here. The customer's name is captured later, at checkout.
 */

/** Read the current `userId`, or `undefined` if the request carries no cookie. */
export async function getUserId(): Promise<string | undefined> {
    const jar = await cookies();
    return jar.get(USER_COOKIE)?.value;
}

/**
 * Record a server-side session for this user the first time we see them. This is
 * the "store the cookie on the backend" half of identity: the cookie is the
 * token, this map is the server's record of it. Idempotent.
 */
export function ensureSession(userId: string): void {
    if (!store.sessions.has(userId)) {
        store.sessions.set(userId, { userId, createdAt: Date.now() });
    }
}

/** Remember the name this user checked out with, to pre-fill their next checkout. */
export function setSessionName(userId: string, name: string): void {
    const session = store.sessions.get(userId);
    if (session) session.name = name;
}

/** The name saved from this user's last order, if any. */
export function getSavedName(userId: string): string | undefined {
    return store.sessions.get(userId)?.name;
}
