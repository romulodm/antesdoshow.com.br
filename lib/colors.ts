/**
 * Map and chart colors.
 *
 * The same hex values are exposed to CSS as theme tokens in app/globals.css
 * (--color-yes, --color-no, --color-nodata). Change both places together.
 */
import { SLIDERS, type Criteria, type ThresholdKey } from "./criteria";
import type { Municipality } from "./municipality";

/** Cities that pass: leaf green. */
export const PASS_COLOR = "#4ade80";

/**
 * Cities that fail, darkest = fewest criteria met. One warm-graphite hue (OKLab hue 55°) with evenly
 * spaced lightness, L = 0.33 → 0.81 in steps of 0.12, so neighbouring steps (2, 3, 4 criteria met)
 * stay apart: about 1.6:1 contrast between each pair. Map labels keep a black halo for the light steps.
 */
export const FAIL_RAMP = ["#3c332e", "#5e534b", "#82746b", "#a69890", "#cabeb7"] as const;

/** The "fails" color used outside the map (scoreboard bar, badges, counts); same as --color-no. */
export const FAIL_COLOR = "#867e7a";

/** Municipalities without data for the selected indicator. */
export const NO_DATA_COLOR = "#2e2e33";

export type MapMode = "res" | ThresholdKey | "n";

export const MAP_MODES: { id: MapMode; label: string }[] = [
  { id: "res", label: "Resultado" },
  { id: "esg", label: "Esgoto" },
  { id: "agua", label: "Água" },
  { id: "aps", label: "Atenção Primária" },
  { id: "ideb", label: "Ideb" },
  { id: "n", label: "Nº de critérios" },
];

/* ---------- color helpers ---------- */

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Linear blend between two hex colors, t in [0, 1]. */
function mix(from: string, to: string, t: number): string {
  const a = hexToRgb(from);
  const b = hexToRgb(to);
  const channel = (i: number) => Math.round(a[i] + (b[i] - a[i]) * t);
  return `rgb(${channel(0)}, ${channel(1)}, ${channel(2)})`;
}

/** Continuous version of the fail ramp, from darkest (t = 0) to lightest (t = 1). */
export function failShade(t: number): string {
  return mix(FAIL_RAMP[0], FAIL_RAMP[FAIL_RAMP.length - 1], Math.max(0, Math.min(1, t)));
}

/* ---------- fills ---------- */

/** Green if every enabled criterion is met; otherwise a ramp step, darker the fewer are met. */
export function shadeForMet(met: number, total: number): string {
  if (met >= total) return PASS_COLOR;
  const step = Math.floor((met / total) * FAIL_RAMP.length);
  return FAIL_RAMP[Math.min(FAIL_RAMP.length - 1, step)];
}

const RAMP_FLOOR = Object.fromEntries(SLIDERS.map((s) => [s.key, s.floor])) as Record<ThresholdKey, number>;

/** Single-indicator view: green at or above the minimum, below it lighter the closer it gets. */
function thresholdShade(value: number | null, min: number, floor: number): string {
  if (value == null) return NO_DATA_COLOR;
  if (value >= min) return PASS_COLOR;
  return failShade((value - floor) / Math.max(min - floor, 1e-6));
}

export function fillFor(mode: MapMode, m: Municipality, c: Criteria): string {
  switch (mode) {
    case "res":
    case "n":
      return shadeForMet(m.met, m.total);
    case "esg":
      // No sewage data counts as 0% (same rule as the criterion itself).
      return thresholdShade(m.esg ?? 0, c.esg.min, RAMP_FLOOR.esg);
    case "agua":
      return thresholdShade(m.agua, c.agua.min, RAMP_FLOOR.agua);
    case "aps":
      return thresholdShade(m.aps, c.aps.min, RAMP_FLOOR.aps);
    case "ideb":
      return thresholdShade(m.ideb, c.ideb.min, RAMP_FLOOR.ideb);
  }
}

/* ---------- world map ---------- */

/**
 * Color stops of a continuous scale: the stronger the blue, the better, from a greyish blue
 * (lowest value among the countries) to a vivid one (highest). The scale is stretched over the
 * range of each indicator, so close values (84 vs 88) still get different shades. Blue keeps the world map apart from the green/graphite of
 * the Brazilian map. Validated as an ordinal ramp on the card surface (#141416): single hue,
 * lightness rising step by step, weakest step above 2:1 contrast.
 */
export const WORLD_RAMP = ["#464e58", "#4d6180", "#5075ac", "#5089dc", "#539dff"] as const;

/** Accent for the world section (text and highlights): the strongest step. */
export const WORLD_ACCENT = WORLD_RAMP[4];

/** Countries without data: neutral grey, drawn with a hatch so it never reads as a low value. */
export const WORLD_NO_DATA = "#2a2a2f";

/** Sea and graticule behind the countries. */
export const WORLD_SEA = "#101013";
export const WORLD_GRID = "#1c1c21";

/** Lowest and highest score among the countries, for the selected indicator. */
export type Domain = [min: number, max: number];

/** Position of a score in its domain, 0 to 1. */
export function domainPosition(score: number, [min, max]: Domain): number {
  return max > min ? Math.max(0, Math.min(1, (score - min) / (max - min))) : 0.5;
}

export function worldShade(score: number | null, domain: Domain): string {
  if (score == null) return WORLD_NO_DATA;
  const pos = domainPosition(score, domain) * (WORLD_RAMP.length - 1);
  const i = Math.min(Math.floor(pos), WORLD_RAMP.length - 2);
  return mix(WORLD_RAMP[i], WORLD_RAMP[i + 1], pos - i);
}

/** CSS gradient of the scale, for the legend. */
export const WORLD_GRADIENT = `linear-gradient(to right, ${WORLD_RAMP.join(", ")})`;
