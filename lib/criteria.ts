/**
 * A "scenario": which criteria count and the minimum each one requires.
 * The default scenario is the one in PL 5870/2026.
 */

export type ThresholdKey = "esg" | "agua" | "aps" | "ideb";
export type CriterionKey = ThresholdKey | "fav";

export type Criteria = {
  esg: { on: boolean; min: number };
  agua: { on: boolean; min: number };
  aps: { on: boolean; min: number };
  ideb: { on: boolean; min: number };
  /** Favelas: only on/off. The bill fixes the limit at 5% of the population. */
  fav: { on: boolean };
};

/** Max share of population living in favelas, fixed by the bill. */
export const FAVELA_MAX = 5;

export const PL_CRITERIA: Criteria = {
  esg: { on: true, min: 90 },
  agua: { on: true, min: 90 },
  aps: { on: true, min: 80 },
  ideb: { on: true, min: 7.0 },
  fav: { on: true },
};

export type SliderSpec = {
  key: ThresholdKey;
  name: string;
  unit: "%" | "";
  min: number;
  max: number;
  step: number;
  /** Lowest value painted on the threshold color ramp. */
  floor: number;
  note: string;
};

export const SLIDERS: SliderSpec[] = [
  {
    key: "esg",
    name: "Esgoto coletado",
    unit: "%",
    min: 0,
    max: 100,
    step: 5,
    floor: 0,
    note: "mínimo da população com rede de esgoto",
  },
  {
    key: "ideb",
    name: "Ideb anos iniciais",
    unit: "",
    min: 3,
    max: 9,
    step: 0.1,
    floor: 3.5,
    note: "nota mínima na rede pública",
  },
  {
    key: "agua",
    name: "Água potável",
    unit: "%",
    min: 0,
    max: 100,
    step: 5,
    floor: 30,
    note: "mínimo da população com rede de água",
  },
  { key: "aps", name: "Atenção Primária", unit: "%", min: 0, max: 100, step: 5, floor: 30, note: "cobertura mínima" },
];

export const CRITERION_LABEL: Record<CriterionKey, string> = {
  esg: "esgoto",
  agua: "água",
  aps: "Atenção Primária",
  ideb: "Ideb",
  fav: "favelas",
};

export function formatThreshold(key: ThresholdKey, v: number): string {
  return key === "ideb" ? v.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : `${v}%`;
}

export function isDefault(c: Criteria): boolean {
  return (
    (["esg", "agua", "aps", "ideb"] as const).every(
      (k) => c[k].on === PL_CRITERIA[k].on && c[k].min === PL_CRITERIA[k].min,
    ) && c.fav.on === PL_CRITERIA.fav.on
  );
}

export function enabledCount(c: Criteria): number {
  return [c.esg.on, c.agua.on, c.aps.on, c.ideb.on, c.fav.on].filter(Boolean).length;
}

/* ---------- URL (query string) round-trip ---------- */

/** Query keys owned by the scenario. */
export const SCENARIO_KEYS = ["esg", "agua", "aps", "ideb", "off"] as const;

// ?esg=80&ideb=6.5&off=aps,fav  — only what differs from the bill is written.
export function toQuery(c: Criteria): string {
  const p = new URLSearchParams();
  const off: CriterionKey[] = [];
  for (const k of ["esg", "agua", "aps", "ideb"] as const) {
    if (c[k].min !== PL_CRITERIA[k].min) p.set(k, String(c[k].min));
    if (!c[k].on) off.push(k);
  }
  if (!c.fav.on) off.push("fav");
  if (off.length) p.set("off", off.join(","));
  const s = p.toString();
  return s ? `?${s}` : "";
}

export function fromQuery(search: string): Criteria {
  const p = new URLSearchParams(search);
  const off = new Set((p.get("off") ?? "").split(",").filter(Boolean));
  const out: Criteria = structuredClone(PL_CRITERIA);
  for (const s of SLIDERS) {
    const raw = p.get(s.key);
    const v = raw == null ? NaN : Number(raw);
    if (Number.isFinite(v)) out[s.key].min = Math.min(s.max, Math.max(s.min, v));
    out[s.key].on = !off.has(s.key);
  }
  out.fav.on = !off.has("fav");
  return out;
}
