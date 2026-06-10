import type { Product } from "@/lib/types";

/**
 * The store's catalogue: a fixed list of gaming peripherals defined in code.
 * No product CRUD, inventory, or stock tracking — out of scope (the brief is
 * cart + checkout + discounts). Prices are integer cents (see `lib/money.ts`).
 *
 * Callers go through the async `getProducts` accessor rather than the unexported
 * constant, so moving the catalogue to a database later would touch only this
 * file — call sites already `await`.
 */
const PRODUCTS: readonly Product[] = [
    {
        id: "mouse",
        name: "Pro Gaming Mouse",
        priceCents: 5000,
        description: "Lightweight 26K-DPI wireless mouse with 70-hour battery.",
        emoji: "🖱️",
    },
    {
        id: "keyboard",
        name: "Mechanical Keyboard",
        priceCents: 9000,
        description:
            "Hot-swappable TKL board with linear switches and PBT keycaps.",
        emoji: "⌨️",
    },
    {
        id: "monitor",
        name: '27" 144Hz Monitor',
        priceCents: 25000,
        description: "QHD IPS gaming monitor, 1ms response, FreeSync + G-Sync.",
        emoji: "🖥️",
    },
];

/** Return the full catalogue. */
export async function getProducts(): Promise<readonly Product[]> {
    return PRODUCTS;
}
