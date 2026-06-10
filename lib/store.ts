import type { Cart, Coupon, Order, Session } from "@/lib/types";

/**
 * The entire application state lives here, in memory. There is no database —
 * the assignment explicitly allows an in-memory store. Route handlers read from
 * and write to this single object.
 *
 * Caveats (also noted in DECISIONS.md):
 *  - All state is lost when the server process restarts.
 *  - This only works because `next start` runs a single, long-lived Node
 *    process that every request shares. A per-request serverless deployment
 *    would NOT share this memory.
 */
export interface Store {
    /** Sessions keyed by `userId` (the opaque value in the identity cookie). */
    sessions: Map<string, Session>;

    /** Carts keyed by `userId` — one cart per shopper/session. */
    carts: Map<string, Cart>;

    /** Every successfully placed order, in creation order. Its length is the order count. */
    orders: Order[];

    /**
     * Every coupon ever minted. A coupon is bound to a `userId` and carries its
     * own expiry; multiple may be outstanding at once (no single global slot).
     * Its lifecycle (active / used / expired) is derived from its fields.
     */
    coupons: Coupon[];
}

function createStore(): Store {
    return {
        sessions: new Map(),
        carts: new Map(),
        orders: [],
        coupons: [],
    };
}

/**
 * Why `globalThis`: in development Next.js hot-reloads modules whenever a file
 * changes, which would otherwise re-run this module and wipe the store on every
 * edit. Stashing the instance on the global object keeps it alive across reloads.
 */
const globalForStore = globalThis as unknown as { __store?: Store };

export const store: Store = globalForStore.__store ?? createStore();
globalForStore.__store = store;

/**
 * Reset all state back to empty. Used by tests so each test starts from a clean
 * slate; not called by application code.
 */
export function resetStore(): void {
    const fresh = createStore();
    store.sessions = fresh.sessions;
    store.carts = fresh.carts;
    store.orders = fresh.orders;
    store.coupons = fresh.coupons;
}
