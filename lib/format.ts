const LOCALE = "pt-BR";

/** Integer with Brazilian thousands separator, or an em dash when missing. */
export function fmt(n: number | null | undefined): string {
  return n == null ? "—" : n.toLocaleString(LOCALE);
}

/** Percentage with a fixed number of decimals ("40,9%"). */
export function pct(n: number | null | undefined, digits = 1): string {
  if (n == null) return "—";
  return n.toLocaleString(LOCALE, { minimumFractionDigits: digits, maximumFractionDigits: digits }) + "%";
}

/** Decimal with one fixed digit ("7,0"). */
export function dec1(n: number | null | undefined): string {
  return n == null ? "—" : n.toLocaleString(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

/** Lowercase, accent-free key for search. */
export function searchKey(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}
