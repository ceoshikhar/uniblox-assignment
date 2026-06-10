import type { Product } from "@/lib/types";
import { formatCents } from "@/lib/money";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/**
 * A single catalogue product, rendered as a card.
 *
 * Purely presentational and server-rendered: it takes a `Product` and shows the
 * emoji, name, description, and formatted price. The "add to cart" action is
 * deliberately not here yet — that interaction arrives in the cart ticket, when
 * it can actually do something.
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
      <CardFooter className="mt-auto">
        <span className="text-2xl font-semibold tabular-nums">
          {formatCents(product.priceCents)}
        </span>
      </CardFooter>
    </Card>
  );
}
