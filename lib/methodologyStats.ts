import "server-only";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Numbers for the methodology page, computed at build time from the versioned tables, so the page stays
 * right when the data is regenerated: where each value comes from, what is missing, and how much the
 * result moves under other reasonable rules.
 */

const ROOT = process.cwd();

/** Minimal CSV reader (quoted fields, commas inside quotes). */
function readCsv(path: string): Record<string, string>[] {
  const text = readFileSync(path, "utf-8").replace(/^﻿/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field || row.length) rows.push([...row, field]);
  const [header, ...body] = rows;
  return body.filter((r) => r.length === header.length).map((r) => Object.fromEntries(header.map((h, i) => [h, r[i]])));
}

const num = (v: string | undefined) => (v == null || v === "" ? null : Number(v));

type SourceCount = { label: string; n: number };

export type MethodologyStats = {
  total: number;
  pass: number;
  esgSources: SourceCount[];
  aguaSources: SourceCount[];
  esgNone: number;
  aguaNone: number;
  idebMissing: number;
  /** Municipalities without Ideb that meet the other four criteria. */
  idebMissingOtherwisePass: string[];
  apsMissing: string[];
  popMissing: string[];
  favelasMapped: number;
  /** Pass count if a missing value counted as meeting the target. */
  passIfMissingMeets: number;
  /** Extra municipalities that would pass if only that criterion's missing values counted as met. */
  gainIfMissingMeets: { esg: number; agua: number; aps: number };
  /** Municipalities with sewage from SINISA/SNIS and also in the 2022 Census. */
  both: { n: number; medianAbsDiff: number; flips: number; passSinisa: number; passCenso: number };
  /** Pass count with sewage from the 2022 Census for every municipality, and how many of them also pass today. */
  censoForAll: { pass: number; common: number };
  /** Sources of the sewage value among the municipalities that pass. */
  passBySource: SourceCount[];
  /** Municipalities whose sewage comes from the 2022 Census: how many, their share of the population, how many reach 90%. */
  censoBased: { n: number; popShare: number; at90: number };
};

const SOURCE_LABEL: Record<string, string> = {
  "2024": "SINISA 2024",
  "2023": "SINISA 2023",
  "2022": "SNIS 2022",
  censo: "Censo 2022 (IBGE)",
};

function sources(values: (string | undefined)[]): SourceCount[] {
  const counts = new Map<string, number>();
  for (const v of values) if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
  return ["2024", "2023", "2022", "censo"]
    .filter((k) => counts.has(k))
    .map((k) => ({ label: SOURCE_LABEL[k], n: counts.get(k)! }));
}

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

let cached: MethodologyStats | null = null;

export function methodologyStats(): MethodologyStats {
  if (cached) return cached;
  const rows = readCsv(join(ROOT, "data", "municipios.csv"));
  const censoPath = join(ROOT, "data", "censo_saneamento_2022.json");
  const censoEsg: Record<string, number> = existsSync(censoPath)
    ? JSON.parse(readFileSync(censoPath, "utf-8")).esgoto
    : {};

  const m = rows.map((r) => ({
    id: r.cod_ibge,
    name: `${r.nome} (${r.uf})`,
    esg: num(r.esgoto_pct),
    agua: num(r.agua_pct),
    aps: num(r.aps_pct),
    ideb: num(r.ideb_ai_2025),
    fav: num(r.favelas_pct) ?? 0,
    pop: num(r.pop_censo2022),
    nFav: num(r.n_favelas) ?? 0,
    esgAno: r.esg_ano || undefined,
    aguaAno: r.agua_ano || undefined,
    pass: r.passa === "True",
  }));

  // Same rules as lib/municipality.ts (sewage without data = 0%; other missing values fail).
  const rest = (x: (typeof m)[number]) =>
    x.agua != null && x.agua >= 90 && x.aps != null && x.aps >= 80 && x.ideb != null && x.ideb >= 7 && x.fav < 5;
  const otherFour = (x: (typeof m)[number]) =>
    (x.esg ?? 0) >= 90 && x.agua != null && x.agua >= 90 && x.aps != null && x.aps >= 80 && x.fav < 5;
  const meetsOrMissing = (v: number | null, t: number) => v == null || v >= t;

  const withBoth = m.filter((x) => x.esgAno && x.esgAno !== "censo" && x.esg != null && censoEsg[x.id] != null);
  const diffs = withBoth.map((x) => Math.abs(censoEsg[x.id] - x.esg!));
  const censoValue = (x: (typeof m)[number]) => (censoEsg[x.id] != null ? Math.round(censoEsg[x.id] * 10) / 10 : 0);

  cached = {
    total: m.length,
    pass: m.filter((x) => x.pass).length,
    esgSources: sources(m.map((x) => x.esgAno)),
    aguaSources: sources(m.map((x) => x.aguaAno)),
    esgNone: m.filter((x) => x.esg == null).length,
    aguaNone: m.filter((x) => x.agua == null).length,
    idebMissing: m.filter((x) => x.ideb == null).length,
    idebMissingOtherwisePass: m.filter((x) => x.ideb == null && otherFour(x)).map((x) => x.name),
    apsMissing: m.filter((x) => x.aps == null).map((x) => x.name),
    popMissing: m.filter((x) => x.pop == null).map((x) => x.name),
    favelasMapped: m.filter((x) => x.nFav > 0).length,
    passIfMissingMeets: m.filter(
      (x) =>
        meetsOrMissing(x.esg, 90) &&
        meetsOrMissing(x.agua, 90) &&
        meetsOrMissing(x.aps, 80) &&
        meetsOrMissing(x.ideb, 7) &&
        x.fav < 5,
    ).length,
    gainIfMissingMeets: {
      esg: m.filter((x) => !x.pass && x.esg == null && rest(x)).length,
      agua: m.filter(
        (x) =>
          !x.pass &&
          x.agua == null &&
          (x.esg ?? 0) >= 90 &&
          x.aps != null &&
          x.aps >= 80 &&
          x.ideb != null &&
          x.ideb >= 7 &&
          x.fav < 5,
      ).length,
      aps: m.filter(
        (x) =>
          !x.pass &&
          x.aps == null &&
          (x.esg ?? 0) >= 90 &&
          x.agua != null &&
          x.agua >= 90 &&
          x.ideb != null &&
          x.ideb >= 7 &&
          x.fav < 5,
      ).length,
    },
    both: {
      n: withBoth.length,
      medianAbsDiff: diffs.length ? median(diffs) : 0,
      flips: withBoth.filter((x) => x.esg! >= 90 !== censoEsg[x.id] >= 90).length,
      passSinisa: withBoth.filter((x) => x.esg! >= 90).length,
      passCenso: withBoth.filter((x) => censoEsg[x.id] >= 90).length,
    },
    censoForAll: {
      pass: m.filter((x) => censoValue(x) >= 90 && rest(x)).length,
      common: m.filter((x) => censoValue(x) >= 90 && rest(x) && x.pass).length,
    },
    passBySource: sources(m.filter((x) => x.pass).map((x) => x.esgAno)),
    censoBased: (() => {
      const c = m.filter((x) => x.esgAno === "censo");
      const popAll = m.reduce((s, x) => s + (x.pop ?? 0), 0);
      return {
        n: c.length,
        popShare: popAll ? c.reduce((s, x) => s + (x.pop ?? 0), 0) / popAll : 0,
        at90: c.filter((x) => (x.esg ?? 0) >= 90).length,
      };
    })(),
  };
  return cached;
}

/** Suspicious show contracts (above the limit) from maiores.json: how many and how much they add up to. */
export function suspiciousShows(): { n: number; valor: number } | null {
  const path = join(ROOT, "public", "data", "shows", "maiores.json");
  if (!existsSync(path)) return null;
  const file = JSON.parse(readFileSync(path, "utf-8")) as { suspeitos?: (string | number)[][] };
  const rows = file.suspeitos ?? [];
  return { n: rows.length, valor: rows.reduce((s, r) => s + Number(r[2]), 0) };
}

/**
 * Share of municipalities with at least one show contract in PNCP in a year, by population band: the
 * clearest sign of how much of the real spending the portal misses.
 */
export function showsCoverage(year: number): { label: string; withContract: number; total: number }[] | null {
  const path = join(ROOT, "public", "data", "shows", "resumo.json");
  if (!existsSync(path)) return null;
  const resumo = JSON.parse(readFileSync(path, "utf-8")) as {
    anos: number[];
    cidades: Record<string, [number, number][]>;
  };
  const i = resumo.anos.indexOf(year);
  if (i < 0) return null;
  const pop = new Map(
    readCsv(join(ROOT, "data", "municipios.csv")).map((r) => [r.cod_ibge, num(r.pop_censo2022)] as const),
  );
  const bands = [
    { label: "até 20 mil habitantes", min: 0, max: 20_000 },
    { label: "de 20 mil a 100 mil", min: 20_000, max: 100_000 },
    { label: "mais de 100 mil", min: 100_000, max: Infinity },
  ];
  return bands.map((b) => {
    const ids = [...pop].filter(([, p]) => p != null && p >= b.min && p < b.max).map(([id]) => id);
    return {
      label: b.label,
      total: ids.length,
      withContract: ids.filter((id) => (resumo.cidades[id]?.[i]?.[0] ?? 0) > 0).length,
    };
  });
}
