import type { AdminStats } from "@/lib/stats";

/**
 * Browser-side client for the admin API. Mirrors the other API clients: one
 * named function returning typed data, throwing an `Error` with the server
 * message on failure.
 */

/** Fetch the latest store stats snapshot. `cache: "no-store"` so polling always re-reads. */
export async function fetchStats(): Promise<AdminStats> {
    const res = await fetch("/api/admin/stats", { cache: "no-store" });
    if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
            error?: { message?: string };
        } | null;
        throw new Error(data?.error?.message ?? "Failed to load stats.");
    }
    return (await res.json()) as AdminStats;
}
