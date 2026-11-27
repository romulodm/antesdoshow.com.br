/** Colours and money formatting for the shows map. Pure: usable on the server and in the browser. */

/* ---------- color scale ---------- */

/**
 * One muted gold hue, darkest = least spent, brightest = most (OKLCH hue 85°, L 0.36 → 0.90, chroma at
 * most 0.105). Kept less saturated than the yellow that marks an edited scenario (--color-custom), and
 * apart from the green of the criteria map and the blue of the world map.
 */
export const SHOWS_RAMP = ["#483b20", "#6c582d", "#91763b", "#b8964e", "#ddb96b", "#fbda94"] as const;

/** Municipalities with no contract in PNCP: not "R$ 0", just no record. */
export const SHOWS_NO_RECORD = "#26262a";

/** Rounds to 1 significant digit below 10, 2 above (5, 12, 45, 180, 2.300 …). */
function nice(v: number): number {
  if (v <= 0) return 0;
  const p = Math.pow(10, Math.floor(Math.log10(v)) - (v >= 10 ? 1 : 0));
  return Math.round(v / p) * p;
}

/**
 * Upper bounds of the color steps: the sextiles of the values, rounded to readable numbers, so each color
 * holds about the same number of places whatever the year, the level or the measure. Duplicates (few
 * places, very equal values) are dropped, which leaves fewer colors rather than empty ones.
 */
export function colorSteps(values: number[]): number[] {
  const sorted = values.filter((v) => v > 0).sort((a, b) => a - b);
  if (sorted.length === 0) return [];
  const steps: number[] = [];
  for (let i = 1; i < SHOWS_RAMP.length; i++) {
    const q = nice(sorted[Math.min(sorted.length - 1, Math.floor((i * sorted.length) / SHOWS_RAMP.length))]);
    if (q > 0 && q > (steps.at(-1) ?? 0) && q < sorted.at(-1)!) steps.push(q);
  }
  return steps;
}

/** Colors for `steps.length + 1` classes, spread over the whole ramp. */
export function rampFor(steps: number[]): string[] {
  const n = steps.length + 1;
  if (n === 1) return [SHOWS_RAMP[3]];
  return Array.from({ length: n }, (_, i) => SHOWS_RAMP[Math.round((i * (SHOWS_RAMP.length - 1)) / (n - 1))]);
}

export function shadeFor(value: number, steps: number[], ramp: string[]): string {
  const i = steps.findIndex((limit) => value < limit);
  return ramp[i === -1 ? ramp.length - 1 : i];
}

/* ---------- formatting ---------- */

const LOCALE = "pt-BR";

/** "R$ 3,1 bi", "R$ 486 mi", "R$ 52 mil", "R$ 800". */
export function brlShort(v: number): string {
  const n = (x: number, d = 0) => x.toLocaleString(LOCALE, { maximumFractionDigits: d });
  if (v >= 1e9) return `R$ ${n(v / 1e9, 1)} bi`;
  if (v >= 1e6) return `R$ ${n(v / 1e6, v >= 1e8 ? 0 : 1)} mi`;
  if (v >= 1e3) return `R$ ${n(v / 1e3)} mil`;
  return `R$ ${n(v)}`;
}

export function brl(v: number): string {
  return v.toLocaleString(LOCALE, { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
}
