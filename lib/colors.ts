import { interpolateRgb } from "d3";
import { COLORS, RED_RAMP } from "./constants";
import { SLIDERS, type Criteria, type ThresholdKey } from "./criteria";
import type { Municipality } from "./municipality";

export type MapMode = "res" | ThresholdKey | "n";

export const MAP_MODES: { id: MapMode; label: string }[] = [
  { id: "res", label: "Resultado" },
  { id: "esg", label: "Esgoto" },
  { id: "agua", label: "Água" },
  { id: "aps", label: "Atenção Primária" },
  { id: "ideb", label: "Ideb" },
  { id: "n", label: "Nº de critérios" },
];

export const belowRamp = interpolateRgb("#4a0f0f", "#f39a9a");

const FLOOR = Object.fromEntries(SLIDERS.map((s) => [s.key, s.floor])) as Record<ThresholdKey, number>;

/** Below the threshold: red, lighter the closer to it. At or above: green. */
function threshold(v: number | null, th: number, floor: number): string {
  if (v == null) return COLORS.noData;
  if (v >= th) return COLORS.yes;
  const span = Math.max(th - floor, 1e-6);
  const t = Math.max(0, Math.min(1, (v - floor) / span));
  return belowRamp(t);
}

/** Green if every enabled criterion is met; otherwise red, darker the fewer are met. */
export function shadeForMet(met: number, total: number): string {
  if (met >= total) return COLORS.yes;
  return RED_RAMP[Math.min(4, Math.floor((met / total) * 5))];
}

export function criteriaShade(m: Municipality): string {
  return m.pass ? COLORS.yes : shadeForMet(m.met, m.total);
}

export function fillFor(mode: MapMode, m: Municipality, c: Criteria): string {
  switch (mode) {
    case "res":
    case "n":
      return criteriaShade(m);
    case "esg":
      return threshold(m.esg ?? 0, c.esg.min, FLOOR.esg); // no declared network = 0%
    case "agua":
      return threshold(m.agua, c.agua.min, FLOOR.agua);
    case "aps":
      return threshold(m.aps, c.aps.min, FLOOR.aps);
    case "ideb":
      return threshold(m.ideb, c.ideb.min, FLOOR.ideb);
  }
}
