/**
 * Money is represented as an integer number of **cents** everywhere in the app.
 *
 * Why integers? Doing arithmetic on dollar amounts as floating-point numbers
 * introduces rounding bugs (the classic `0.1 + 0.2 === 0.30000000000000004`).
 * Totals and discounts must be exact, so we keep amounts as whole cents and
 * only convert to a dollar string at the very edge, when we display them.
 */

/** Format an integer cent amount as a US dollar string, e.g. 1299 -> "$12.99". */
export function formatCents(amountCents: number): string {
    return `$${(amountCents / 100).toFixed(2)}`;
}

/**
 * The discount amount (in cents) for a given whole-number percentage off.
 *
 * Rounded to the nearest cent. For example 10% off 999 cents is 99.9, which
 * rounds to 100. This is exactly the kind of fractional-cent result that would
 * silently drift if we used floats for the running total.
 */
export function percentOff(amountCents: number, percent: number): number {
    return Math.round((amountCents * percent) / 100);
}
