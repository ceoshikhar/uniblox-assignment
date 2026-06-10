import { AdminDashboard } from "@/components/admin-dashboard";

/**
 * Admin dashboard page (Server Component shell).
 *
 * Just frames the page; the live numbers are rendered by `AdminDashboard`,
 * which polls `GET /api/admin/stats` on the client. No auth in the demo — see
 * DECISIONS.md for how this would be gated in production.
 */
export default function AdminPage() {
    return (
        <main className="mx-auto max-w-4xl px-6 py-12">
            <h1 className="mb-1 text-3xl font-bold tracking-tight">
                Store admin
            </h1>
            <p className="text-muted-foreground mb-8 text-sm">
                Live store activity — refreshes automatically.
            </p>
            <AdminDashboard />
        </main>
    );
}
