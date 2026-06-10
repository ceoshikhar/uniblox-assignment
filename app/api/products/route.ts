import { getProducts } from "@/lib/products";

/**
 * GET /api/products — return the full catalogue.
 *
 * A thin adapter over the `getProducts` data-access function: fetch, serialise
 * to JSON. All product data (including prices) is public, so there is nothing to
 * filter or authorise here.
 *
 * Route Handlers are not cached by default in this version of Next.js; we keep
 * the default so the endpoint always reflects the current catalogue.
 */
export async function GET() {
    const products = await getProducts();
    return Response.json({ products });
}
