// Thresholds set by PL 5870/2026 (Kim Kataguiri, Missão-SP).
export const THRESHOLDS = {
  esgoto: 90, // % of population with sewage collection
  agua: 90, // % of population with drinking water
  aps: 80, // % Primary Care (Atenção Primária) coverage
  ideb: 7.0, // Ideb, early years of elementary school
  favelas: 5, // max % of population living in favelas
} as const;

export const COLORS = {
  no: "#ef3b3b",
  yes: "#2fbf71",
  noData: "#2e2e33",
} as const;

// Fill shades for municipalities that fail, indexed by how many criteria they meet (0..4).
export const RED_RAMP = ["#5a1414", "#8a1d1d", "#b92828", "#e04545", "#f07d7d"] as const;

export const UF_BY_CODE: Record<number, string> = {
  11: "RO", 12: "AC", 13: "AM", 14: "RR", 15: "PA", 16: "AP", 17: "TO",
  21: "MA", 22: "PI", 23: "CE", 24: "RN", 25: "PB", 26: "PE", 27: "AL", 28: "SE", 29: "BA",
  31: "MG", 32: "ES", 33: "RJ", 35: "SP",
  41: "PR", 42: "SC", 43: "RS",
  50: "MS", 51: "MT", 52: "GO", 53: "DF",
};

export const REGION_BY_UF: Record<string, string> = {
  RO: "Norte", AC: "Norte", AM: "Norte", RR: "Norte", PA: "Norte", AP: "Norte", TO: "Norte",
  MA: "Nordeste", PI: "Nordeste", CE: "Nordeste", RN: "Nordeste", PB: "Nordeste",
  PE: "Nordeste", AL: "Nordeste", SE: "Nordeste", BA: "Nordeste",
  MG: "Sudeste", ES: "Sudeste", RJ: "Sudeste", SP: "Sudeste",
  PR: "Sul", SC: "Sul", RS: "Sul",
  MS: "Centro-Oeste", MT: "Centro-Oeste", GO: "Centro-Oeste", DF: "Centro-Oeste",
};

// IBGE codes of the 26 state capitals plus Brasília.
export const CAPITALS = [
  1100205, 1302603, 1200401, 5002704, 1600303, 5300108, 1400100, 5103403, 1721000,
  3550308, 2211001, 3304557, 1501402, 5208707, 2927408, 4205407, 2111300, 2704302,
  4314902, 4106902, 3106200, 2304400, 2611606, 2507507, 2800308, 2408102, 3205309,
];

export const DATA_EDITIONS = "SINISA 2024 · e-Gestor APS 08/2026 · INEP Ideb 2025 · IBGE Censo 2022";

export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
