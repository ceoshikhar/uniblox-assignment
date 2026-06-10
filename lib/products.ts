import type { Product } from "@/lib/types";

/**
 * The store's catalogue, behind a small data-access layer.
 *
 * It is a fixed list of gaming peripherals defined in code — there is no product
 * CRUD, inventory, or stock tracking, as none of that is in scope (the brief is
 * cart + checkout + discounts). Prices are integer cents (see `lib/money.ts`).
 *
 * Callers go through the async `getProducts` / `getProduct` accessors below
 * rather than touching this constant, which is deliberately not exported. Today
 * they just resolve the array; if the catalogue ever moved to a database, only
 * these two functions would change — their call sites already `await`, so the
 * swap stays invisible to the API route and the UI.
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

/**
 * Look up a single product by id. Resolves to `undefined` for an unknown id so
 * callers (e.g. the cart's add-item logic) can reject invalid product ids
 * rather than trusting client input.
 */
export async function getProduct(id: string): Promise<Product | undefined> {
    return PRODUCTS.find((p) => p.id === id);
}
