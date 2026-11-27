"use client";

import { createContext, useContext, useEffect, useRef } from "react";

/** The state and city the tour opens as an example, picked at random when it starts. */
export type TourPlace = { uf: string; ufName: string; cityId: number; cityName: string };

/** What the tour needs from the map that is on screen, to open a place and put things back afterwards. */
export type TourMapActions = {
  getFocus: () => { uf: string | null; cityId: number | null };
  selectState: (uf: string | null) => void;
  selectCity: (id: number, uf: string) => void;
  /** A random state and a random city in it, with data worth showing. */
  pick: () => TourPlace | null;
};

export const TourBridgeContext = createContext<((actions: TourMapActions | null) => void) | null>(null);

/** Called by each map (criteria, spending) so the tour can drive it. No-op outside the tour provider. */
export function useTourMap(actions: TourMapActions) {
  const register = useContext(TourBridgeContext);
  const latest = useRef(actions);
  useEffect(() => {
    latest.current = actions;
  });
  useEffect(() => {
    if (!register) return;
    register({
      getFocus: () => latest.current.getFocus(),
      selectState: (uf) => latest.current.selectState(uf),
      selectCity: (id, uf) => latest.current.selectCity(id, uf),
      pick: () => latest.current.pick(),
    });
    return () => register(null);
  }, [register]);
}

export function randomItem<T>(list: T[]): T | undefined {
  return list[Math.floor(Math.random() * list.length)];
}
