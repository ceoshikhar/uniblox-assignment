"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/**
 * Run an async action (typically a cart API call), then refresh the route's
 * Server Components so the UI reflects the new server state.
 *
 * Centralises the pending/error bookkeeping every cart mutation needs:
 *  - `pending` is true while the action runs (for disabling controls),
 *  - a thrown error is captured into `error` (the API client throws with the
 *    server's message),
 *  - on success it calls `router.refresh()` — our deliberate alternative to a
 *    client-side cart store: the server re-renders the page and header badge.
 */
export function useRefreshAction() {
    const router = useRouter();
    const [pending, setPending] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function run(action: () => Promise<unknown>) {
        setPending(true);
        setError(null);
        try {
            await action();
            router.refresh();
        } catch (e) {
            setError(e instanceof Error ? e.message : "Something went wrong.");
        } finally {
            setPending(false);
        }
    }

    return { pending, error, run };
}
