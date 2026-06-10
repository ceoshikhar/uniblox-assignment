import type { Product } from "@/lib/types";
import { formatCents } from "@/lib/money";
import { AddToCart } from "@/components/add-to-cart";
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

/**
 * A single catalogue product, rendered as a card.
 *
 * Server-rendered shell (emoji, name, description, price); the interactive
 * add-to-cart control is the only client island, isolated in `<AddToCart>`.
 */
export function ProductCard({ product }: { product: Product }) {
    return (
        <Card className="gap-4">
            <CardHeader>
                <div className="mb-2 text-5xl" aria-hidden>
                    {product.emoji}
                </div>
                <CardTitle>{product.name}</CardTitle>
                <CardDescription>{product.description}</CardDescription>
            </CardHeader>
            <CardContent className="mt-auto">
                <span className="text-2xl font-semibold tabular-nums">
                    {formatCents(product.priceCents)}
                </span>
            </CardContent>
            <CardFooter>
                <AddToCart productId={product.id} />
            </CardFooter>
        </Card>
    );
}
