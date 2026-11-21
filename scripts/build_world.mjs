/**
 * Builds the data for the "O Brasil no mundo" section.
 *
 * Inputs (versioned in data/world/, downloaded from the official APIs):
 *   wb_raw.txt   World Bank API, most recent non-empty value per country:
 *                  SH.STA.SMSS.ZS  safely managed sanitation (% of population), WHO/UNICEF JMP 2025 update
 *                  SH.H2O.SMDW.ZS  safely managed drinking water (% of population), WHO/UNICEF JMP 2025 update
 *                  HD.HCI.HLOS     harmonized test scores (Human Capital Index 2020)
 *   uhc_raw.txt  WHO Global Health Observatory, UHC_INDEX_REPORTED (UHC service coverage index, 0-100)
 *   Format: one indicator per line, "CODE|ISO3:year:value,ISO3:year:value,..." (uhc_raw.txt has no "CODE|").
 *
 * Outputs:
 *   data/world.json               indicators per country (read by the page at build time)
 *   public/data/world.topo.json   country shapes (world-atlas 1:50m, simplified with mapshaper,
 *                                 Antarctica removed, ids = ISO3)
 *   public/flags/world/{ISO3}.svg round flags of the countries with data (circle-flags, MIT)
 *
 * Usage: npm run world   (needs npx, for mapshaper)
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import countries from "i18n-iso-countries";

const require = createRequire(import.meta.url);
const ROOT = new URL("..", import.meta.url).pathname;
const pt = require("i18n-iso-countries/langs/pt.json");
countries.registerLocale(pt);

// Names that the i18n package gets wrong or writes in European Portuguese.
const NAME_FIX = {
  ARM: "Armênia",
  SVN: "Eslovênia",
  EST: "Estônia",
  GRL: "Groenlândia",
  YEM: "Iêmen",
  KWT: "Kuwait",
  LVA: "Letônia",
  MDG: "Madagascar",
  MUS: "Maurício",
  MCO: "Mônaco",
  NCL: "Nova Caledônia",
  POL: "Polônia",
  KEN: "Quênia",
  ROU: "Romênia",
  MMR: "Mianmar",
  BEN: "Benin",
  QAT: "Catar",
  COD: "Congo (Rep. Democrática)",
  COG: "Congo",
  PSE: "Palestina",
  KOR: "Coreia do Sul",
  PRK: "Coreia do Norte",
  RUS: "Rússia",
  IRN: "Irã",
  SYR: "Síria",
  LAO: "Laos",
  VNM: "Vietnã",
  MDA: "Moldávia",
  MKD: "Macedônia do Norte",
  SWZ: "Essuatíni",
  CZE: "Tchéquia",
  BOL: "Bolívia",
  VEN: "Venezuela",
  TZA: "Tanzânia",
  FSM: "Micronésia",
  HKG: "Hong Kong",
  MAC: "Macau",
  CIV: "Costa do Marfim",
  TLS: "Timor-Leste",
  BRN: "Brunei",
};

const nameOf = (iso3) => NAME_FIX[iso3] ?? countries.getName(iso3, "pt", { select: "official" }) ?? iso3;

/** "ISO3:year:value,..." -> Map(iso3 -> {year, value}) */
function parseSeries(list) {
  const out = new Map();
  for (const item of list.split(",")) {
    const [iso3, year, value] = item.split(":");
    if (!out.has(iso3)) out.set(iso3, { year: Number(year), value: Number(value) });
  }
  return out;
}

const wb = Object.fromEntries(
  readFileSync(`${ROOT}data/world/wb_raw.txt`, "utf8")
    .trim()
    .split("\n")
    .map((line) => {
      const [code, list] = line.split("|");
      return [code, parseSeries(list)];
    }),
);
const uhc = parseSeries(readFileSync(`${ROOT}data/world/uhc_raw.txt`, "utf8").trim());

const series = {
  esg: wb["SH.STA.SMSS.ZS"],
  agua: wb["SH.H2O.SMDW.ZS"],
  edu: wb["HD.HCI.HLOS"],
  saude: uhc,
};

/* ---------- shapes ---------- */

const topo = structuredClone(require("world-atlas/countries-50m.json"));
const geoms = topo.objects.countries.geometries
  .map((g) => {
    // A few disputed areas have no ISO code; they are drawn without data.
    const iso3 = g.id ? countries.numericToAlpha3(g.id) : null;
    return { ...g, id: iso3 ?? `X-${g.properties.name}`, properties: {} };
  })
  .filter((g) => g.id !== "ATA"); // Antarctica: no data, takes a lot of space
topo.objects = { countries: { ...topo.objects.countries, geometries: geoms } };

// The 1:50m mesh keeps small countries (Caribbean, Pacific, Europe) that the 1:110m one drops;
// simplifying it keeps the file small while the coastlines still look natural.
const tmp = `${ROOT}data/world/.countries-50m.json`;
writeFileSync(tmp, JSON.stringify(topo));
execFileSync(
  "npx",
  [
    "-y",
    "mapshaper@0.6",
    tmp,
    "-simplify",
    "12%",
    "keep-shapes",
    "-o",
    `${ROOT}public/data/world.topo.json`,
    "format=topojson",
    "quantization=1e5",
  ],
  { stdio: "inherit" },
);
rmSync(tmp);

/* ---------- indicators ---------- */

const allIso = new Set([...Object.values(series).flatMap((s) => [...s.keys()]), ...geoms.map((g) => g.id)]);
const rows = [...allIso]
  .filter((iso3) => /^[A-Z]{3}$/.test(iso3))
  .map((iso3) => {
    const pick = (k) => series[k].get(iso3) ?? null;
    const [esg, agua, edu, saude] = ["esg", "agua", "edu", "saude"].map(pick);
    return [
      iso3,
      nameOf(iso3),
      esg?.value ?? null,
      esg?.year ?? null,
      agua?.value ?? null,
      agua?.year ?? null,
      edu?.value ?? null,
      saude?.value ?? null,
    ];
  })
  .filter((r) => r.slice(2).some((v) => v != null))
  .sort((a, b) => a[1].localeCompare(b[1], "pt-BR"));

const out = {
  cols: ["iso3", "nome", "esg", "esgAno", "agua", "aguaAno", "edu", "saude"],
  rows,
};
writeFileSync(`${ROOT}data/world.json`, JSON.stringify(out));

/* ---------- flags ---------- */

const flagsDir = `${ROOT}public/flags/world`;
mkdirSync(flagsDir, { recursive: true });
const flagSource = (iso2) => require.resolve(`circle-flags/flags/${iso2.toLowerCase()}.svg`);
let missingFlags = [];
for (const [iso3] of rows) {
  const iso2 = countries.alpha3ToAlpha2(iso3);
  const file = iso2 && flagSource(iso2);
  if (file && existsSync(file)) copyFileSync(file, `${flagsDir}/${iso3}.svg`);
  else missingFlags.push(iso3);
}
copyFileSync(require.resolve("circle-flags/LICENSE.md"), `${flagsDir}/LICENSE-circle-flags.md`);
if (missingFlags.length) console.log("No flag for:", missingFlags.join(", "));

const bra = rows.find((r) => r[0] === "BRA");
console.log(`${rows.length} countries with data, ${geoms.length} shapes. Brazil:`, bra);
