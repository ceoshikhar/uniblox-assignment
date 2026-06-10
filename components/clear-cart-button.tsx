"use client";

import { clearCart } from "@/lib/cart-api";
import { useRefreshAction } from "@/hooks/use-refresh-action";
import { Button } from "@/components/ui/button";

/** Empties the cart, then refreshes the page and header from the server. */
export function ClearCartButton() {
    const { pending, run } = useRefreshAction();

    return (
        <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
            disabled={pending}
            onClick={() => run(() => clearCart())}
        >
            Clear cart
        </Button>
    );
}
