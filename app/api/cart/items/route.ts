import { addToCart, buildCartView } from "@/lib/cart";
import { apiError } from "@/lib/http";
import { getProducts } from "@/lib/products";
import { ensureSession, getUserId } from "@/lib/session";
import { store } from "@/lib/store";

/** Human-readable messages for the failure reasons `addToCart` can return. */
const ADD_ERRORS = {
    unknown_product: {
        status: 404,
        message: "No product exists with that id.",
    },
    invalid_quantity: {
        status: 400,
        message: "`quantity` must be a positive integer.",
    },
} as const;

/**
 * POST /api/cart/items — add a product to the cart.
 *
 * Body: `{ productId: string, quantity?: number }` (quantity defaults to 1).
 * Merges into any existing line and returns the updated cart read model. The
 * business rules (merge, clamp, validation) live in `addToCart`; this handler
 * just adapts HTTP <-> store. Identity (`userId`) is minted by the proxy on
 * first visit, so this only reads it.
 */
export async function POST(request: Request) {
    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return apiError(
            400,
            "invalid_body",
            "Request body must be valid JSON.",
        );
    }

    const { productId, quantity } = (body ?? {}) as {
        productId?: unknown;
        quantity?: unknown;
    };

    if (typeof productId !== "string") {
        return apiError(
            400,
            "invalid_body",
            "`productId` (string) is required.",
        );
    }
    const qty = quantity === undefined ? 1 : quantity;
    if (typeof qty !== "number") {
        return apiError(
            400,
            "invalid_quantity",
            "`quantity` must be a number.",
        );
    }

    const userId = await getUserId();
    if (!userId) {
        return apiError(401, "no_session", "No session — reload the page.");
    }
    ensureSession(userId);

    const cart = store.carts.get(userId) ?? { id: userId, items: [] };
    const products = await getProducts();

    const result = addToCart(cart, productId, qty, products);
    if (!result.ok) {
        const { status, message } = ADD_ERRORS[result.error];
        return apiError(status, result.error, message);
    }

    store.carts.set(userId, result.cart);
    return Response.json({ cart: buildCartView(result.cart, products) });
}
