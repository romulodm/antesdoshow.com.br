import { interpolateRgb } from "d3";
import { COLORS, RED_RAMP, THRESHOLDS } from "./constants";
import type { Municipality } from "./municipality";

export type MapMode = "res" | "esg" | "agua" | "aps" | "ideb" | "n";

export const MAP_MODES: { id: MapMode; label: string }[] = [
  { id: "res", label: "Resultado" },
  { id: "esg", label: "Esgoto" },
  { id: "agua", label: "Água" },
  { id: "aps", label: "Atenção Primária" },
  { id: "ideb", label: "Ideb" },
  { id: "n", label: "Nº de critérios" },
];

export const belowRamp = interpolateRgb("#4a0f0f", "#f39a9a");

/** Below the threshold: red, lighter the closer to it. At or above: green. */
function threshold(v: number | null, th: number, floor: number): string {
  if (v == null) return COLORS.noData;
  if (v >= th) return COLORS.yes;
  const t = Math.max(0, Math.min(1, (v - floor) / (th - floor)));
  return belowRamp(t);
}

const byCriteria = (m: Municipality) => (m.pass ? COLORS.yes : RED_RAMP[Math.min(m.met, 4)]);

export function fillFor(mode: MapMode, m: Municipality): string {
  switch (mode) {
    case "res":
    case "n":
      return byCriteria(m);
    case "esg":
      return threshold(m.esg ?? 0, THRESHOLDS.esgoto, 0); // no declared network = 0%
    case "agua":
      return threshold(m.agua, THRESHOLDS.agua, 30);
    case "aps":
      return threshold(m.aps, THRESHOLDS.aps, 30);
    case "ideb":
      return threshold(m.ideb, THRESHOLDS.ideb, 3.5);
  }
}
