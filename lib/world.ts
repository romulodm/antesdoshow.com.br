/**
 * Country indicators for the "O Brasil no mundo" section (data/world.json, built by
 * scripts/build_world.mjs). Every indicator is also expressed as a 0-100 index so they
 * can be averaged and painted with the same color scale.
 */
import { dec1, fmt, pct } from "./format";

export type CountryData = {
  iso3: string;
  nome: string;
  /** Safely managed sanitation, % of population (WHO/UNICEF JMP). */
  esg: number | null;
  esgAno: number | null;
  /** Safely managed drinking water, % of population (WHO/UNICEF JMP). */
  agua: number | null;
  aguaAno: number | null;
  /** Harmonized test score (World Bank, Human Capital Index 2020): 300 = minimum, 625 = advanced. */
  edu: number | null;
  /** UHC service coverage index, 0-100 (WHO, 2023). */
  saude: number | null;
};

export type WorldCompact = { cols: string[]; rows: (string | number | null)[][] };

export function decodeWorld(data: WorldCompact): CountryData[] {
  return data.rows.map((row) => Object.fromEntries(data.cols.map((c, i) => [c, row[i]])) as CountryData);
}

export type IndicatorKey = "esg" | "agua" | "edu" | "saude";
export type WorldMode = IndicatorKey | "media";

type IndicatorSpec = {
  key: IndicatorKey;
  label: string;
  /** What exactly is measured, for the legend and the methodology. */
  description: string;
  source: string;
  /** Raw value -> 0-100 index. */
  toIndex: (v: number) => number;
  /** 0-100 index -> raw value (for legend ticks). */
  fromIndex: (i: number) => number;
  format: (v: number | null) => string;
};

// Education: the Human Capital Index treats 300 as the minimum and 625 as advanced achievement.
const EDU_MIN = 300;
const EDU_MAX = 625;
const clampIndex = (i: number) => Math.max(0, Math.min(100, i));
const identity = (v: number) => clampIndex(v);

export const INDICATORS: Record<IndicatorKey, IndicatorSpec> = {
  esg: {
    key: "esg",
    label: "Esgoto",
    description:
      "população com saneamento gerido com segurança (esgoto coletado e tratado ou descartado com segurança)",
    source: "OMS/Unicef (JMP), 2024",
    toIndex: identity,
    fromIndex: (i) => i,
    format: (v) => pct(v, 0),
  },
  agua: {
    key: "agua",
    label: "Água",
    description: "população com água potável gerida com segurança (em casa, disponível e sem contaminação)",
    source: "OMS/Unicef (JMP), 2024",
    toIndex: identity,
    fromIndex: (i) => i,
    format: (v) => pct(v, 0),
  },
  edu: {
    key: "edu",
    label: "Educação",
    description: "nota média dos alunos em testes internacionais harmonizados (escala de 300 a 625)",
    source: "Banco Mundial, Índice de Capital Humano 2020",
    toIndex: (v) => clampIndex(((v - EDU_MIN) / (EDU_MAX - EDU_MIN)) * 100),
    fromIndex: (i) => EDU_MIN + (i / 100) * (EDU_MAX - EDU_MIN),
    format: (v) => (v == null ? "—" : `${fmt(Math.round(v))} pts`),
  },
  saude: {
    key: "saude",
    label: "Saúde",
    description: "índice de cobertura de serviços essenciais de saúde (0 a 100)",
    source: "OMS, 2023",
    toIndex: identity,
    fromIndex: (i) => i,
    format: (v) => (v == null ? "—" : fmt(Math.round(v))),
  },
};

export const INDICATOR_KEYS: IndicatorKey[] = ["esg", "agua", "edu", "saude"];

export const WORLD_MODES: { id: WorldMode; label: string }[] = [
  { id: "media", label: "Média" },
  ...INDICATOR_KEYS.map((k) => ({ id: k, label: INDICATORS[k].label })),
];

/** The average needs at least this many of the four indicators. */
export const MIN_FOR_AVERAGE = 3;

/** 0-100 score of a country in a mode, or null without enough data. */
export function scoreOf(c: CountryData, mode: WorldMode): number | null {
  if (mode !== "media") {
    const v = c[mode];
    return v == null ? null : INDICATORS[mode].toIndex(v);
  }
  const indices = INDICATOR_KEYS.flatMap((k) => (c[k] == null ? [] : [INDICATORS[k].toIndex(c[k]!)]));
  if (indices.length < MIN_FOR_AVERAGE) return null;
  return indices.reduce((a, b) => a + b, 0) / indices.length;
}

/** Value as shown to the reader: the raw unit for one indicator, the 0-100 score for the average. */
export function displayValue(c: CountryData, mode: WorldMode): string {
  if (mode === "media") {
    const s = scoreOf(c, "media");
    return s == null ? "—" : dec1(s);
  }
  return INDICATORS[mode].format(c[mode]);
}

/** Lowest and highest score among the countries with data. */
export function scoreDomain(countries: CountryData[], mode: WorldMode): [number, number] {
  const scores = countries.flatMap((c) => {
    const s = scoreOf(c, mode);
    return s == null ? [] : [s];
  });
  return [Math.min(...scores), Math.max(...scores)];
}

/** A 0-100 score written in the unit of the mode (for legend labels). */
export function formatScore(score: number, mode: WorldMode): string {
  if (mode === "media") return fmt(Math.round(score));
  return INDICATORS[mode].format(INDICATORS[mode].fromIndex(score));
}

export type Ranking = { position: number; total: number };

/** Position = 1 + number of countries with a strictly higher score (ties share a position). */
export function rankOf(countries: CountryData[], iso3: string, mode: WorldMode): Ranking | null {
  const scored = countries.flatMap((c) => {
    const s = scoreOf(c, mode);
    return s == null ? [] : [{ iso3: c.iso3, s }];
  });
  const me = scored.find((c) => c.iso3 === iso3);
  if (!me) return null;
  return { position: 1 + scored.filter((c) => c.s > me.s).length, total: scored.length };
}

export type RankedCountry = { country: CountryData; score: number; position: number };

/** Countries with a score in the mode, best first; ties share a position. */
export function rankCountries(countries: CountryData[], mode: WorldMode): RankedCountry[] {
  const scored = countries
    .flatMap((country) => {
      const score = scoreOf(country, mode);
      return score == null ? [] : [{ country, score }];
    })
    .sort((a, b) => b.score - a.score || a.country.nome.localeCompare(b.country.nome, "pt-BR"));
  return scored.map((item, i) => {
    let first = i;
    while (first > 0 && scored[first - 1].score === item.score) first--;
    return { ...item, position: first + 1 };
  });
}

/**
 * Countries shown next to Brazil in the short ranking (when they are not already in the top 10
 * or among the last 3): neighbors and other large emerging economies.
 */
export const COMPARISON_PEERS = ["ARG", "CHL", "MEX", "COL", "CHN", "IND", "ZAF", "RUS", "PER", "URY", "USA", "PRT"];
