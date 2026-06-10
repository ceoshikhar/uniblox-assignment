import { getProducts } from "@/lib/products";
import { ProductCard } from "@/components/product-card";

/**
 * Home / storefront.
 *
 * A Server Component that reads the catalogue directly via the `getProducts`
 * data-access function and renders it as a responsive grid of product cards. It
 * calls `getProducts()` in-process rather than fetching our own `/api/products`
 * endpoint — there's no reason for the server to make an HTTP round-trip to
 * itself. The API route still exists for clients (and the spec); the page just
 * doesn't need it.
 */
export default async function Home() {
    const products = await getProducts();

    return (
        <main className="mx-auto max-w-5xl px-6 py-12">
            <header className="mb-10">
                <h1 className="text-3xl font-bold tracking-tight">Shop</h1>
                <p className="text-muted-foreground mt-1">
                    Gear up — every 2nd order earns a discount code for your
                    next one.
                </p>
            </header>

            <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((product) => (
                    <ProductCard key={product.id} product={product} />
                ))}
            </section>
        </main>
    );
}
