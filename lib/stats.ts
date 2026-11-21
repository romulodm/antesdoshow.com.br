import { CAPITALS, REGION_BY_UF } from "./constants";
import type { Municipality } from "./municipality";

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
  esgNoData: number;
  esgBelow50: number;
  withFavelas: number;
  /** Number of municipalities meeting 0..5 criteria (index = criteria met). */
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
  const sumPop = (f: (m: Municipality) => boolean) => ms.reduce((n, m) => n + (f(m) ? m.pop ?? 0 : 0), 0);

  const distribution = [0, 0, 0, 0, 0, 0];
  for (const m of ms) distribution[m.pass ? 5 : Math.min(m.met, 4)] += 1;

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
    esgNoData: count((m) => m.esg == null),
    esgBelow50: count((m) => (m.esg ?? 0) < 50),
    withFavelas: count((m) => m.nfcu > 0),
    distribution,
    byUf: group(ms, (m) => m.uf),
    byRegion: group(ms, (m) => REGION_BY_UF[m.uf] ?? "?"),
    capitals: CAPITALS.map((id) => byId.get(id)).filter((m): m is Municipality => Boolean(m)),
  };
}
