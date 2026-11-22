"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { STATE_NAME, UF_BY_CODE } from "@/lib/constants";
import { replaceQuery } from "@/lib/url";

export type View = "mun" | "uf";

/**
 * What the map and the side panel are focused on.
 * - uf only: a state is open (map zoomed to it, state panel on the right)
 * - uf + cityId: a city inside that state is open (city panel on the right)
 * `nonce` changes on every pick so the map re-runs its zoom even for the same target.
 */
export type Focus = { uf: string | null; cityId: number | null; nonce: number };

type Ctx = {
  view: View;
  setView: (v: View) => void;
  focus: Focus;
  selectState: (uf: string | null) => void;
  selectCity: (id: number, uf: string) => void;
  /** One level up: city → state → Brazil. */
  back: () => void;
  clearFocus: () => void;
};

const ViewContext = createContext<Ctx | null>(null);

const EMPTY: Focus = { uf: null, cityId: null, nonce: 0 };

/** Query keys owned by the view: ?uf=MG for a state, ?cidade=3169703 (IBGE code) for a city. */
const VIEW_KEYS = ["uf", "cidade"] as const;

function focusFromQuery(search: string): Focus | null {
  const p = new URLSearchParams(search);
  const id = Number(p.get("cidade"));
  const cityUf = Number.isInteger(id) ? UF_BY_CODE[Math.floor(id / 100000)] : undefined;
  if (cityUf) return { uf: cityUf, cityId: id, nonce: Date.now() };
  const uf = p.get("uf")?.toUpperCase();
  if (uf && STATE_NAME[uf]) return { uf, cityId: null, nonce: Date.now() };
  return null;
}

function focusToQuery(f: Focus): URLSearchParams {
  const p = new URLSearchParams();
  if (f.cityId != null) p.set("cidade", String(f.cityId));
  else if (f.uf) p.set("uf", f.uf);
  return p;
}

export function ViewProvider({ children }: { children: ReactNode }) {
  const [view, setView] = useState<View>("mun");
  const [focus, setFocus] = useState<Focus>(EMPTY);
  const hydrated = useRef(false);

  // Open the state or city of a shared link, once, on the client.
  useEffect(() => {
    const shared = focusFromQuery(window.location.search);
    if (shared) {
      setFocus(shared);
      // A shared link is about that place: bring the map and its panel into view.
      requestAnimationFrame(() => document.getElementById("mapa")?.scrollIntoView({ block: "start" }));
    }
    hydrated.current = true;
  }, []);

  // Keep what is open in the URL, so the link can be shared.
  useEffect(() => {
    if (hydrated.current) replaceQuery(VIEW_KEYS, focusToQuery(focus));
  }, [focus]);

  const selectState = useCallback((uf: string | null) => {
    setFocus({ uf, cityId: null, nonce: Date.now() });
  }, []);

  const selectCity = useCallback((id: number, uf: string) => {
    setFocus({ uf, cityId: id, nonce: Date.now() });
  }, []);

  const back = useCallback(() => {
    setFocus((f) =>
      f.cityId != null ? { uf: f.uf, cityId: null, nonce: Date.now() } : { ...EMPTY, nonce: Date.now() },
    );
  }, []);

  const clearFocus = useCallback(() => setFocus({ ...EMPTY, nonce: Date.now() }), []);

  const value = useMemo(
    () => ({ view, setView, focus, selectState, selectCity, back, clearFocus }),
    [view, focus, selectState, selectCity, back, clearFocus],
  );
  return <ViewContext.Provider value={value}>{children}</ViewContext.Provider>;
}

export function useView(): Ctx {
  const ctx = useContext(ViewContext);
  if (!ctx) throw new Error("useView must be used inside <ViewProvider>");
  return ctx;
}
