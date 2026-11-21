"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

export type View = "mun" | "uf";

/** A city picked from the map, the list or the search. `zoom` asks the map to fly to it. */
export type Selection = { id: number; zoom: boolean; nonce: number } | null;

type Ctx = {
  view: View;
  setView: (v: View) => void;
  selection: Selection;
  select: (id: number | null, zoom?: boolean) => void;
};

const ViewContext = createContext<Ctx | null>(null);

export function ViewProvider({ children }: { children: ReactNode }) {
  const [view, setView] = useState<View>("mun");
  const [selection, setSelection] = useState<Selection>(null);

  const select = useCallback((id: number | null, zoom = false) => {
    setSelection(id == null ? null : { id, zoom, nonce: Date.now() });
  }, []);

  const value = useMemo(() => ({ view, setView, selection, select }), [view, selection, select]);
  return <ViewContext.Provider value={value}>{children}</ViewContext.Provider>;
}

export function useView(): Ctx {
  const ctx = useContext(ViewContext);
  if (!ctx) throw new Error("useView must be used inside <ViewProvider>");
  return ctx;
}
