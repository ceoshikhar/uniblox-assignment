import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge class names, resolving Tailwind conflicts (the later class wins).
 *
 * `clsx` handles conditional/array/object class inputs; `twMerge` then
 * de-duplicates conflicting Tailwind utilities (e.g. `px-2 px-4` -> `px-4`).
 * This is the standard shadcn/ui helper used by every UI component.
 */
export function cn(...inputs: ClassValue[]): string {
    return twMerge(clsx(inputs));
}
