import "server-only";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { CAPITALS } from "./constants";
import type { Municipality } from "./municipality";

/**
 * Build-time numbers for /discussao that cross the two datasets: the bill's criteria (per municipality)
 * and what each city hall published in PNCP as shows. Spending sums every collected year, without the
 * contracts flagged as possible typos (the same rule as the shows map).
 */

type ShowsResumo = { anos: number[]; ano_parcial: number | null; cidades: Record<string, [number, number][]> };

function readShowsResumo(): ShowsResumo | null {
  const path = join(process.cwd(), "public", "data", "shows", "resumo.json");
  return existsSync(path) ? (JSON.parse(readFileSync(path, "utf-8")) as ShowsResumo) : null;
}

export type SpendGroup = { cities: number; pop: number; value: number; perCapita: number };

export type SizeBand = { label: string; bySewage: SpendGroup[] };

export type CapitalRow = { m: Municipality; criteriaMet: number; showsPerCapita: number | null };

export type DiscussionStats = {
  /** "2024–2026" */
  period: string;
  partialYear: number | null;
  total: number;
  /** Cities that meet the five targets vs. all the others. */
  passing: SpendGroup;
  failing: SpendGroup;
  /** Spending per inhabitant by city size (rows) and sewage coverage (columns, SEWAGE_BANDS order). */
  sizeBands: SizeBand[];
  capitals: CapitalRow[];
};

export const SEWAGE_BANDS = ["menos de 50%", "de 50% a 90%", "90% ou mais"] as const;
const SIZE_BANDS: [number, number, string][] = [
  [0, 20_000, "Até 20 mil habitantes"],
  [20_000, 100_000, "De 20 mil a 100 mil"],
  [100_000, Infinity, "Mais de 100 mil"],
];

function group(list: { pop: number; value: number }[]): SpendGroup {
  const pop = list.reduce((s, x) => s + x.pop, 0);
  const value = list.reduce((s, x) => s + x.value, 0);
  return { cities: list.length, pop, value, perCapita: pop > 0 ? value / pop : 0 };
}

export function discussionStats(municipalities: Municipality[]): DiscussionStats | null {
  const shows = readShowsResumo();
  if (!shows) return null;

  const rows = municipalities.map((m) => {
    const series = shows.cidades[String(m.id)];
    return { m, pop: m.pop ?? 0, value: series ? series.reduce((s, y) => s + y[1], 0) : 0 };
  });
  const sewageBand = (esg: number | null) => ((esg ?? 0) < 50 ? 0 : (esg ?? 0) < 90 ? 1 : 2);

  const byId = new Map(rows.map((r) => [r.m.id, r]));
  const capitals = CAPITALS.map((id) => byId.get(id))
    .filter((r): r is (typeof rows)[number] => r != null)
    .map((r) => ({
      m: r.m,
      criteriaMet: r.m.met,
      showsPerCapita: r.pop > 0 ? r.value / r.pop : null,
    }))
    .sort((a, b) => b.criteriaMet - a.criteriaMet || (b.m.esg ?? 0) - (a.m.esg ?? 0));

  return {
    period: `${shows.anos[0]}–${shows.anos.at(-1)}`,
    partialYear: shows.ano_parcial,
    total: rows.reduce((s, r) => s + r.value, 0),
    passing: group(rows.filter((r) => r.m.pass)),
    failing: group(rows.filter((r) => !r.m.pass)),
    sizeBands: SIZE_BANDS.map(([lo, hi, label]) => {
      const inBand = rows.filter((r) => r.pop >= lo && r.pop < hi);
      return { label, bySewage: [0, 1, 2].map((b) => group(inBand.filter((r) => sewageBand(r.m.esg) === b))) };
    }),
    capitals,
  };
}
