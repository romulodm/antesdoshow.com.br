/**
 * Canvas drawing for the map. Two layers:
 * - base: municipality fills, borders, and the dimming of other states when one is open;
 * - overlay: white outlines for hover and selection (redrawn on every mouse move, so kept cheap).
 *
 * Browser-only (Path2D).
 */
import type { GeoData, ViewT } from "./mapGeo";

const PAGE = "#0b0b0c";
const OUTLINE = "#fafaf9";
const DIM_OTHER_STATES = "rgba(11, 11, 12, 0.74)";
const MUNICIPALITY_BORDER = "rgba(11, 11, 12, 0.42)";
const SELECTED_FILL = "rgba(250, 250, 249, 0.22)";

/** Fills grouped by color: one Path2D per color, so a frame is a handful of fills instead of 5.571. */
export type FillBatches = [color: string, path: Path2D][];

export function batchFills(geo: GeoData, colorOf: (id: number) => string): FillBatches {
  const byColor = new Map<string, Path2D>();
  for (const m of geo.muns) {
    const color = colorOf(m.id);
    let path = byColor.get(color);
    if (!path) byColor.set(color, (path = new Path2D()));
    path.addPath(m.path);
  }
  return [...byColor.entries()];
}

/**
 * Sizes the canvas to its CSS box at device resolution, clears it and applies the view transform.
 * Returns the context and `px`, which converts screen pixels to base units (for line widths).
 */
function prepare(canvas: HTMLCanvasElement | null, width: number, height: number, view: ViewT) {
  if (!canvas) return null;
  const dpr = window.devicePixelRatio || 1;
  const pixelW = Math.round(width * dpr);
  const pixelH = Math.round(height * dpr);
  if (canvas.width !== pixelW || canvas.height !== pixelH) {
    canvas.width = pixelW;
    canvas.height = pixelH;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, pixelW, pixelH);
  ctx.setTransform(view.k * dpr, 0, 0, view.k * dpr, view.tx * dpr, view.ty * dpr);
  ctx.lineJoin = "round";
  return { ctx, px: (n: number) => n / view.k };
}

type Size = { w: number; h: number };

export function drawBase(
  canvas: HTMLCanvasElement | null,
  size: Size,
  view: ViewT,
  geo: GeoData,
  fills: FillBatches,
  focusUf: string | null,
) {
  const prepared = prepare(canvas, size.w, size.h, view);
  if (!prepared) return;
  const { ctx, px } = prepared;

  for (const [color, path] of fills) {
    ctx.fillStyle = color;
    ctx.fill(path);
  }

  ctx.strokeStyle = MUNICIPALITY_BORDER;
  ctx.lineWidth = px(view.k > 40 ? 0.6 : 0.35);
  ctx.stroke(geo.munBorders);

  if (focusUf) {
    ctx.fillStyle = DIM_OTHER_STATES;
    for (const st of geo.states) if (st.uf !== focusUf) ctx.fill(st.path);
  }

  ctx.strokeStyle = PAGE;
  ctx.lineWidth = px(1.1);
  ctx.stroke(geo.stateBorders);
}

export type MapHover = { kind: "state"; uf: string } | { kind: "city"; id: number } | null;

export function drawOverlay(
  canvas: HTMLCanvasElement | null,
  size: Size,
  view: ViewT,
  geo: GeoData,
  focus: { uf: string | null; cityId: number | null },
  hover: MapHover,
) {
  const prepared = prepare(canvas, size.w, size.h, view);
  if (!prepared) return;
  const { ctx, px } = prepared;

  const outline = (path: Path2D | undefined, width: number, color = OUTLINE) => {
    if (!path) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = px(width);
    ctx.stroke(path);
  };

  // The open state keeps a soft outline.
  if (focus.uf) outline(geo.stateByUf.get(focus.uf)?.path, 1.6, "rgba(250, 250, 249, 0.9)");

  if (hover?.kind === "state" && hover.uf !== focus.uf) outline(geo.stateByUf.get(hover.uf)?.path, 2);
  if (hover?.kind === "city" && hover.id !== focus.cityId) outline(geo.munById.get(hover.id)?.path, 1.8);

  if (focus.cityId != null) {
    const selected = geo.munById.get(focus.cityId)?.path;
    if (selected) {
      ctx.fillStyle = SELECTED_FILL;
      ctx.fill(selected);
      outline(selected, 2.4);
    }
  }
}

/** Greedy label placement: biggest cities first, skipping any label that would overlap one already placed. */
export function placeLabels<T extends { name: string; x: number; y: number }>(items: T[]): T[] {
  const placed: { x0: number; y0: number; x1: number; y1: number }[] = [];
  return items.filter(({ name, x, y }) => {
    // Rough text box: dot + ~6.6px per character at 12px.
    const box = { x0: x - 6, y0: y - 9, x1: x + 12 + name.length * 6.6, y1: y + 9 };
    const overlaps = placed.some((p) => box.x0 < p.x1 && box.x1 > p.x0 && box.y0 < p.y1 && box.y1 > p.y0);
    if (!overlaps) placed.push(box);
    return !overlaps;
  });
}
