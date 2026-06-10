import { describe, it, expect } from "vitest";
import { formatCents, percentOff } from "@/lib/money";

describe("formatCents", () => {
    it("formats whole and fractional dollar amounts", () => {
        expect(formatCents(1299)).toBe("$12.99");
        expect(formatCents(100)).toBe("$1.00");
        expect(formatCents(5)).toBe("$0.05");
        expect(formatCents(0)).toBe("$0.00");
    });
});

describe("percentOff", () => {
    it("computes a simple percentage", () => {
        expect(percentOff(1000, 10)).toBe(100); // 10% of $10.00 = $1.00
    });

    it("rounds fractional-cent results to the nearest cent", () => {
        // 10% of 999 cents is 99.9 -> rounds to 100. This is exactly the kind of
        // fractional result that would drift if we used floats for the total.
        expect(percentOff(999, 10)).toBe(100);
    });

    it("returns 0 for a 0% discount", () => {
        expect(percentOff(1299, 0)).toBe(0);
    });
});
