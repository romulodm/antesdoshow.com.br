/**
 * The page keeps two things in its query string, each owned by one context:
 * the scenario (esg, agua, aps, ideb, off) and what is open (uf, cidade).
 * Each writer only touches its own keys, so one never erases the other.
 */
export function replaceQuery(keys: readonly string[], next: URLSearchParams): void {
  const params = new URLSearchParams(window.location.search);
  for (const k of keys) params.delete(k);
  for (const [k, v] of next) params.set(k, v);
  const search = params.toString();
  const url = `${window.location.pathname}${search ? `?${search}` : ""}${window.location.hash}`;
  if (url !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
    window.history.replaceState(null, "", url);
  }
}
