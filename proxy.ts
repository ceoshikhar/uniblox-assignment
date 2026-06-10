import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { USER_COOKIE, USER_COOKIE_MAX_AGE_SECONDS } from "@/lib/config";

/**
 * Proxy — runs before every (matched) request. In Next.js 16 this is the file
 * formerly known as `middleware.ts` (it was renamed; see the bundled
 * `proxy.md`). The functionality is the same.
 *
 * Its one job: give every visitor an opaque `userId` cookie on their first
 * visit, so identity exists from the very first page — before they touch the
 * cart — which is what the discount system (coupons bound to a user) needs. A
 * Server Component can't set a cookie, so it has to happen out here.
 *
 * The proxy deliberately does NOT touch the in-memory store: per the docs it may
 * run on a separate runtime/CDN and must not rely on app globals. It only sets
 * the cookie; the server-side session record is created lazily in the app.
 */
export function proxy(request: NextRequest) {
    if (request.cookies.has(USER_COOKIE)) {
        return NextResponse.next();
    }

    const userId = crypto.randomUUID();

    // Set it on the *request* too, so this very render already sees the new id
    // when it reads cookies() — otherwise the first page would see no user.
    request.cookies.set(USER_COOKIE, userId);
    const response = NextResponse.next({
        request: { headers: request.headers },
    });

    // And on the response, so the browser persists it for subsequent requests.
    response.cookies.set(USER_COOKIE, userId, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: USER_COOKIE_MAX_AGE_SECONDS,
    });

    return response;
}

export const config = {
    // Run on everything except static assets — we want a userId on any first page.
    matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
