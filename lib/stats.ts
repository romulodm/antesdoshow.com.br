import { CAPITALS, REGION_BY_UF } from "./constants";
import type { Municipality } from "./municipality";

/** Counts for a group of municipalities (a state or a region). */
export type GroupStat = { key: string; total: number; pass: number; esgOk: number };

export type Stats = {
  total: number;
  pass: number;
  popPass: number;
  popTotal: number;
  failEsg: number;
  failAgua: number;
  failAps: number;
  failIdeb: number;
  /** Municipalities with no sewage data in any edition of SINISA/SNIS (most then use the Censo 2022). */
  esgNoData: number;
  /** Of those, municipalities with no sewage data in the Censo 2022 either (count as 0%). */
  esgNone: number;
  /** Municipalities below 50% sewage collection (no data counts as 0%). */
  esgBelow50: number;
  /** Municipalities with at least one favela mapped by IBGE. */
  withFavelas: number;
  /** Municipalities with 5% or more of the population in favelas (Censo 2022). */
  failFav: number;
  /** Municipalities failing only because of sewage. */
  onlySewage: number;
  /** Number of municipalities by criteria met (index = criteria met, last = all). */
  distribution: number[];
  byUf: GroupStat[];
  byRegion: GroupStat[];
  capitals: Municipality[];
};

function group(ms: Municipality[], keyOf: (m: Municipality) => string): GroupStat[] {
  const map = new Map<string, GroupStat>();
  for (const m of ms) {
    const k = keyOf(m);
    const g = map.get(k) ?? { key: k, total: 0, pass: 0, esgOk: 0 };
    g.total += 1;
    if (m.pass) g.pass += 1;
    if (m.okEsg) g.esgOk += 1;
    map.set(k, g);
  }
  return [...map.values()];
}

export function computeStats(ms: Municipality[]): Stats {
  const count = (f: (m: Municipality) => boolean) => ms.reduce((n, m) => n + (f(m) ? 1 : 0), 0);
  const sumPop = (f: (m: Municipality) => boolean) => ms.reduce((n, m) => n + (f(m) ? (m.pop ?? 0) : 0), 0);

  const k = ms[0]?.total ?? 5;
  const distribution = Array.from({ length: k + 1 }, () => 0);
  for (const m of ms) distribution[m.met] += 1;

  const byId = new Map(ms.map((m) => [m.id, m]));

  return {
    total: ms.length,
    pass: count((m) => m.pass),
    popPass: sumPop((m) => m.pass),
    popTotal: sumPop(() => true),
    failEsg: count((m) => !m.okEsg),
    failAgua: count((m) => !m.okAgua),
    failAps: count((m) => !m.okAps),
    failIdeb: count((m) => !m.okIdeb),
    esgNoData: count((m) => m.esgCenso || m.esg == null),
    esgNone: count((m) => m.esg == null),
    esgBelow50: count((m) => (m.esg ?? 0) < 50),
    withFavelas: count((m) => m.nfcu > 0),
    failFav: count((m) => !m.okFav),
    onlySewage: count((m) => m.missing.length === 1 && m.missing[0] === "esgoto"),
    distribution,
    byUf: group(ms, (m) => m.uf),
    byRegion: group(ms, (m) => REGION_BY_UF[m.uf] ?? "?"),
    capitals: CAPITALS.map((id) => byId.get(id)).filter((m): m is Municipality => Boolean(m)),
  };
}

/** Population-weighted mean of an indicator, ignoring municipalities without data. */
export function weightedMean(ms: Municipality[], value: (m: Municipality) => number | null): number | null {
  let sum = 0;
  let weight = 0;
  for (const m of ms) {
    const v = value(m);
    if (v == null || !m.pop) continue;
    sum += v * m.pop;
    weight += m.pop;
  }
  return weight ? sum / weight : null;
}
