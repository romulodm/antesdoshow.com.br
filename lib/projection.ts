"use client";

import { useEffect, useState } from "react";
import { BASE_PATH } from "./constants";
import type { ThresholdKey } from "./criteria";
import type { Municipality } from "./municipality";

/**
 * Pace of each indicator per municipality (public/data/tendencias.json, written by scripts/build_data.py),
 * in points per year. Loaded on demand, the first time a city panel opens.
 *
 * Sanitation: SNIS 2016-2022 (series 1) or, without it, the change between the 2010 and 2022 censuses (series 2),
 * applied from the current value and its year. Primary care: monthly 2024-2026. Ideb: 2015-2025.
 */
export type Trend = {
  esg: number | null;
  esgAno: number | null;
  esgSerie: number | null;
  agua: number | null;
  aguaAno: number | null;
  aguaSerie: number | null;
  aps: number | null;
  ideb: number | null;
};

type TrendFile = { cols: string[]; apsAno: number; idebAno: number; rows: (number | null)[][] };
export type Trends = { byId: Map<number, Trend>; apsAno: number; idebAno: number };

/** Lei 14.026/2020 (Marco Legal do Saneamento): 90% of the population with sewage collection by 2033. */
export const MARCO_LEGAL_YEAR = 2033;
const LAST_YEAR_SHOWN = 2100;

let loading: Promise<Trends> | null = null;

function load(): Promise<Trends> {
  loading ??= fetch(`${BASE_PATH}/data/tendencias.json`)
    .then((r) => r.json() as Promise<TrendFile>)
    .then((file) => {
      const byId = new Map<number, Trend>();
      for (const row of file.rows) {
        const t = Object.fromEntries(file.cols.map((c, i) => [c, row[i]])) as Trend & { id: number };
        byId.set(t.id, t);
      }
      return { byId, apsAno: file.apsAno, idebAno: file.idebAno };
    })
    .catch((err) => {
      loading = null;
      throw err;
    });
  return loading;
}

/** The trends file, or null while it loads (or if it failed to load). */
export function useTrends(): Trends | null {
  const [trends, setTrends] = useState<Trends | null>(null);
  useEffect(() => {
    let alive = true;
    load()
      .then((t) => alive && setTrends(t))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return trends;
}

export type Projection =
  | { kind: "meets"; slope: number | null; period: string }
  | { kind: "noData" }
  | { kind: "noSeries" }
  | { kind: "never"; slope: number; period: string }
  | { kind: "year"; year: number; slope: number; period: string; lastData: number };

/** Below this pace (per year) a value is treated as flat. */
const FLAT: Record<ThresholdKey, number> = { esg: 0.05, agua: 0.05, aps: 0.05, ideb: 0.005 };

/** Pace, starting year and period of one indicator's trend. */
export function trendOf(key: ThresholdKey, m: Municipality, trends: Trends) {
  const t = trends.byId.get(m.id);
  return t ? source(key, t, trends) : null;
}

function source(key: ThresholdKey, t: Trend, trends: Trends) {
  switch (key) {
    case "esg":
      return { slope: t.esg, anchor: t.esgAno, period: t.esgSerie === 2 ? "Censos 2010–2022" : "SNIS 2016–2022" };
    case "agua":
      return { slope: t.agua, anchor: t.aguaAno, period: t.aguaSerie === 2 ? "Censos 2010–2022" : "SNIS 2016–2022" };
    case "aps":
      return { slope: t.aps, anchor: trends.apsAno, period: "2024–2026" };
    case "ideb":
      return { slope: t.ideb, anchor: trends.idebAno, period: "2015–2025" };
  }
}

/** When `value` reaches `target` if it keeps the pace of its recent history. */
export function project(
  key: ThresholdKey,
  value: number | null,
  target: number,
  m: Municipality,
  trends: Trends,
): Projection {
  const t = trends.byId.get(m.id);
  const s = t ? source(key, t, trends) : null;
  if (value != null && value >= target) return { kind: "meets", slope: s?.slope ?? null, period: s?.period ?? "" };
  if (value == null) return { kind: "noData" };
  if (!s || s.slope == null || s.anchor == null) return { kind: "noSeries" };
  if (s.slope < FLAT[key]) return { kind: "never", slope: s.slope, period: s.period };
  const year = Math.ceil(s.anchor + (target - value) / s.slope);
  if (year > LAST_YEAR_SHOWN) return { kind: "never", slope: s.slope, period: s.period };
  return { kind: "year", year, slope: s.slope, period: s.period, lastData: Math.floor(s.anchor) };
}

/** Year the city meets every enabled criterion at its current pace, or null if some never does. */
export function allMetBy(projections: Projection[], failsFavelas: boolean): number | null {
  if (failsFavelas) return null;
  let latest = 0;
  for (const p of projections) {
    if (p.kind === "meets") continue;
    if (p.kind !== "year") return null;
    latest = Math.max(latest, p.year);
  }
  return latest || null;
}

/* ---------- history behind each trend (public/data/historico/<UF>.json) ---------- */

type HistoryFile = { cols: string[]; x: Record<ThresholdKey, number[]>; rows: (number | (number | null)[])[][] };
export type Series = { x: number[]; y: (number | null)[] };
export type History = Record<ThresholdKey, Series>;

const historyByUf = new Map<string, Promise<HistoryFile>>();

function loadHistory(uf: string): Promise<HistoryFile> {
  let p = historyByUf.get(uf);
  if (!p) {
    p = fetch(`${BASE_PATH}/data/historico/${uf}.json`).then((r) => r.json() as Promise<HistoryFile>);
    p.catch(() => historyByUf.delete(uf));
    historyByUf.set(uf, p);
  }
  return p;
}

/** One city's series, or null while loading. Empty series mean no history. */
export function useHistory(uf: string, id: number): History | null {
  const [history, setHistory] = useState<{ id: number; h: History } | null>(null);
  useEffect(() => {
    let alive = true;
    loadHistory(uf)
      .then((file) => {
        const row = file.rows.find((r) => r[0] === id);
        const keys = ["esg", "agua", "aps", "ideb"] as const;
        const h = Object.fromEntries(
          keys.map((k) => {
            const y = (row?.[file.cols.indexOf(k)] as (number | null)[] | undefined) ?? [];
            return [k, { x: y.length ? file.x[k] : [], y }];
          }),
        ) as History;
        if (alive) setHistory({ id, h });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [uf, id]);
  return history?.id === id ? history.h : null;
}
