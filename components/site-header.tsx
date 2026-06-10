import Link from "next/link";

import { getCartCount } from "@/lib/cart-server";

/**
 * Global site header (Server Component).
 *
 * Shows the brand and a cart link badged with the current item count. Because
 * it reads the cart (via cookie) on the server, `router.refresh()` after an
 * add-to-cart re-renders it with an updated count — no client cart state needed.
 */
export async function SiteHeader() {
    const count = await getCartCount();

    return (
        <header className="border-b">
            <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
                <Link href="/" className="text-lg font-bold tracking-tight">
                    🎮 Peripherals
                </Link>

                <nav className="flex items-center gap-1">
                    <Link
                        href="/admin"
                        className="hover:bg-accent text-muted-foreground inline-flex items-center rounded-md px-3 py-1.5 text-sm font-medium"
                    >
                        Admin
                    </Link>
                    <Link
                        href="/cart"
                        className="hover:bg-accent inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium"
                    >
                        <span aria-hidden>🛒</span>
                        <span>Cart</span>
                        {count > 0 ? (
                            <span className="bg-primary text-primary-foreground inline-flex min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-semibold tabular-nums">
                                {count}
                            </span>
                        ) : null}
                    </Link>
                </nav>
            </div>
        </header>
    );
}
