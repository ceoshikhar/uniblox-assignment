import { cookies } from "next/headers";

/**
 * Cart identity via an HTTP cookie.
 *
 * A shopper is identified only by an opaque `cartId` stored in a cookie — there
 * is no login. The customer's *name* is captured later, at checkout; until then
 * the cookie is all the identity we need to keep a cart attached to a browser.
 *
 * This module is the only place that touches the cookie, so the route handlers
 * stay out of cookie mechanics. It is a thin adapter over Next's async
 * `cookies()` and is intentionally not unit-tested (it has no logic of its own).
 */

export const CART_COOKIE = "cartId";

/** Cookie lifetime: 7 days. Long enough to survive a return visit during the demo. */
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

/** Read the current cart id, or `undefined` if this browser has no cart yet. */
export async function getCartId(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(CART_COOKIE)?.value;
}

/**
 * Return the cart id, minting and setting one if this is the browser's first
 * cart interaction. Must be called from a Route Handler (or Server Function),
 * since it may write a `Set-Cookie` header.
 *
 * The cookie is `httpOnly` (no client JS needs it) and `sameSite=lax`.
 */
export async function getOrCreateCartId(): Promise<string> {
  const existing = await getCartId();
  if (existing) return existing;

  const id = crypto.randomUUID();
  const store = await cookies();
  store.set(CART_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: COOKIE_MAX_AGE_SECONDS,
  });
  return id;
}
