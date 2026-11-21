import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Joins class names and resolves Tailwind conflicts, so a `className` passed by the caller
 * overrides the component's defaults ("p-4" + "p-3" -> "p-3").
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
