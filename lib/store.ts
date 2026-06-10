import type { Cart, Coupon, Order } from "@/lib/types";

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
  /** Carts keyed by cartId (the value held in the browser's cart cookie). */
  carts: Map<string, Cart>;

  /** Every successfully placed order, in creation order. Its length is the order count. */
  orders: Order[];

  /**
   * The single coupon "slot". At most one coupon may be outstanding at a time;
   * this is what serialises coupon issuance so we never hand out two Nth-order
   * discounts at once. `null` means the slot is free.
   */
  activeCoupon: Coupon | null;

  /** History of every coupon ever minted — used by the admin stats screen. */
  coupons: Coupon[];
}

function createStore(): Store {
  return {
    carts: new Map(),
    orders: [],
    activeCoupon: null,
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
  store.carts = fresh.carts;
  store.orders = fresh.orders;
  store.activeCoupon = fresh.activeCoupon;
  store.coupons = fresh.coupons;
}
