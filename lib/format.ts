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

/** Population in words: "11,5 milhões de habitantes", "409 mil habitantes", "8.231 habitantes". */
export function habitantes(n: number): string {
  if (n >= 1e6) return `${(n / 1e6).toLocaleString(LOCALE, { maximumFractionDigits: 1 })} milhões de habitantes`;
  if (n >= 1e4) return `${Math.round(n / 1e3).toLocaleString(LOCALE)} mil habitantes`;
  return `${fmt(n)} habitantes`;
}
