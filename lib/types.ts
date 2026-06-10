/**
 * The core domain types shared across the app.
 *
 * These are plain data shapes (no behaviour). The business logic that operates
 * on them lives in the service modules; keeping the types separate makes them
 * easy to import from anywhere — route handlers, services, tests, and the UI —
 * without dragging logic along.
 */

/** A product in the (static) catalogue. */
export interface Product {
  id: string;
  name: string;
  /** Price in integer cents. See `lib/money.ts` for why. */
  priceCents: number;
  description: string;
  /** A simple emoji stand-in for a product image. */
  emoji: string;
}

/** A single line in a cart: which product, and how many. */
export interface CartItem {
  productId: string;
  quantity: number;
}

/** A shopper's cart, identified by `id` (also stored in a browser cookie). */
export interface Cart {
  id: string;
  items: CartItem[];
}

/**
 * A discount coupon.
 *
 * At most one coupon is "active" (outstanding) at any time — see `store.ts`.
 * A coupon's lifecycle state is *derived* from these fields rather than stored:
 *  - used    -> `usedAt` is set
 *  - expired -> now is past `expiresAt` (and it was never used)
 *  - active  -> otherwise
 */
export interface Coupon {
  /** The human-visible code, e.g. "SAVE10-AB12CD". */
  code: string;
  /** Discount size copied from config at mint time, so historical coupons keep their value. */
  percent: number;
  /** The cart/session this coupon was minted for; only this session may redeem it. */
  cartId: string;
  /** Epoch milliseconds when the coupon was created. */
  createdAt: number;
  /** Epoch milliseconds when the coupon expires (createdAt + COUPON_TTL_MS). */
  expiresAt: number;
  /** Epoch milliseconds when the coupon was redeemed, or null if not yet used. */
  usedAt: number | null;
}

/**
 * A line item inside a placed order.
 *
 * We snapshot the product `name` and `unitPriceCents` at purchase time so the
 * order history stays correct even if the catalogue changes later.
 */
export interface OrderItem {
  productId: string;
  name: string;
  quantity: number;
  unitPriceCents: number;
}

/** A successfully placed (paid) order. */
export interface Order {
  id: string;
  customerName: string;
  items: OrderItem[];
  /** Sum of line totals before any discount. */
  subtotalCents: number;
  /** Amount knocked off by a coupon (0 if none applied). */
  discountCents: number;
  /** What the customer actually paid: subtotal - discount. */
  totalCents: number;
  /** The coupon code applied, or null if none. */
  couponCode: string | null;
  createdAt: number;
}
