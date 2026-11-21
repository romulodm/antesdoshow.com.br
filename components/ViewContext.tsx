"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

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

export function ViewProvider({ children }: { children: ReactNode }) {
  const [view, setView] = useState<View>("mun");
  const [focus, setFocus] = useState<Focus>(EMPTY);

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
