import { connection } from "next/server";

/**
 * The current time (epoch ms), read at request time.
 *
 * Under Cache Components, `Date.now()` is non-deterministic, so Next.js forbids
 * calling it during a Server Component render — it would bake a wrong value into
 * a prerendered/cached result, and you get "Cannot call impure function during
 * render". `connection()` defers the rest of the render to request time, after
 * which reading the clock is allowed. Use this anywhere a Server Component needs
 * "now". (Route handlers run at request time already, so they can use
 * `Date.now()` directly.)
 */
export async function getNow(): Promise<number> {
    await connection();
    return Date.now();
}
