/**
 * Canvas map geometry:
 * an equirectangular projection in degree units (x = lon, y = -lat), one Path2D per
 * municipality and per state, bounding boxes for fast hit-testing.
 *
 * Browser-only (Path2D).
 */
import { feature, merge } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import type { Feature, FeatureCollection, Geometry, MultiPolygon, Polygon, Position } from "geojson";
import { UF_BY_CODE } from "./constants";

export type BBox = [number, number, number, number];

export type GeoMun = { id: number; uf: string; path: Path2D; bbox: BBox; cx: number; cy: number };
export type GeoState = { uf: string; path: Path2D; bbox: BBox; lx: number; ly: number };

export type GeoData = {
  muns: GeoMun[];
  munById: Map<number, GeoMun>;
  munsByUf: Map<string, GeoMun[]>;
  states: GeoState[];
  stateByUf: Map<string, GeoState>;
  /** All municipality outlines in one path (thin borders). */
  munBorders: Path2D;
  /** All state outlines in one path. */
  stateBorders: Path2D;
  bbox: BBox;
};

type Props = { id: number };
export type MunTopology = Topology<{ br_mun: GeometryCollection<Props> }>;

export const project = (lon: number, lat: number): [number, number] => [lon, -lat];

const stateOf = (id: number) => UF_BY_CODE[Math.floor(id / 1e5)] ?? "??";

function emptyBox(): BBox {
  return [Infinity, Infinity, -Infinity, -Infinity];
}

function grow(b: BBox, x: number, y: number) {
  if (x < b[0]) b[0] = x;
  if (y < b[1]) b[1] = y;
  if (x > b[2]) b[2] = x;
  if (y > b[3]) b[3] = y;
}

function polygonsOf(g: Geometry): Position[][][] {
  if (g.type === "Polygon") return [(g as Polygon).coordinates];
  if (g.type === "MultiPolygon") return (g as MultiPolygon).coordinates;
  return [];
}

/** Adds every ring to `path`, grows `box`; returns the area-weighted centroid of the largest ring. */
function addGeometry(path: Path2D, g: Geometry, box: BBox): [number, number] {
  let best = { area: -1, cx: 0, cy: 0 };
  for (const poly of polygonsOf(g)) {
    poly.forEach((ring, ri) => {
      // Shoelace formula: signed area and centroid of the ring.
      let a = 0;
      let cx = 0;
      let cy = 0;
      ring.forEach(([lon, lat], i) => {
        const [x, y] = project(lon, lat);
        if (i === 0) path.moveTo(x, y);
        else path.lineTo(x, y);
        grow(box, x, y);
        const [nx, ny] = project(...(ring[(i + 1) % ring.length] as [number, number]));
        const cross = x * ny - nx * y;
        a += cross;
        cx += (x + nx) * cross;
        cy += (y + ny) * cross;
      });
      path.closePath();
      if (ri === 0 && Math.abs(a) > best.area && a !== 0)
        best = { area: Math.abs(a), cx: cx / (3 * a), cy: cy / (3 * a) };
    });
  }
  return best.area > 0 ? [best.cx, best.cy] : [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
}

export function buildGeo(topo: MunTopology): GeoData {
  const obj = topo.objects.br_mun;
  const fc = feature(topo, obj) as FeatureCollection<Geometry, Props>;

  const munBorders = new Path2D();
  const all = emptyBox();
  const muns: GeoMun[] = fc.features.map((f: Feature<Geometry, Props>) => {
    const path = new Path2D();
    const bbox = emptyBox();
    const [cx, cy] = addGeometry(path, f.geometry, bbox);
    munBorders.addPath(path);
    grow(all, bbox[0], bbox[1]);
    grow(all, bbox[2], bbox[3]);
    return { id: f.properties.id, uf: stateOf(f.properties.id), path, bbox, cx, cy };
  });

  const byUf = new Map<string, typeof obj.geometries>();
  for (const g of obj.geometries) {
    const uf = stateOf((g.properties as Props).id);
    byUf.set(uf, [...(byUf.get(uf) ?? []), g]);
  }

  const stateBorders = new Path2D();
  const states: GeoState[] = [...byUf.entries()].map(([uf, geoms]) => {
    const geo = merge(topo, geoms as Parameters<typeof merge>[1]) as Geometry;
    const path = new Path2D();
    const bbox = emptyBox();
    const [lx, ly] = addGeometry(path, geo, bbox);
    stateBorders.addPath(path);
    return { uf, path, bbox, lx, ly };
  });

  const munsByUf = new Map<string, GeoMun[]>();
  for (const m of muns) munsByUf.set(m.uf, [...(munsByUf.get(m.uf) ?? []), m]);

  return {
    muns,
    munById: new Map(muns.map((m) => [m.id, m])),
    munsByUf,
    states,
    stateByUf: new Map(states.map((s) => [s.uf, s])),
    munBorders,
    stateBorders,
    bbox: all,
  };
}

/* ---------- hit testing ---------- */

function inBox([x0, y0, x1, y1]: BBox, x: number, y: number): boolean {
  return x >= x0 && x <= x1 && y >= y0 && y <= y1;
}

/** State under a point (base units). `ctx` is any 2D context, used only for isPointInPath. */
export function stateAt(geo: GeoData, ctx: CanvasRenderingContext2D, x: number, y: number): string | null {
  const hit = geo.states.find((st) => inBox(st.bbox, x, y) && ctx.isPointInPath(st.path, x, y));
  return hit?.uf ?? null;
}

/** Municipality of state `uf` under a point (base units). */
export function cityAt(geo: GeoData, ctx: CanvasRenderingContext2D, x: number, y: number, uf: string): number | null {
  const hit = geo.munsByUf.get(uf)?.find((m) => inBox(m.bbox, x, y) && ctx.isPointInPath(m.path, x, y));
  return hit?.id ?? null;
}

/* ---------- view transform ---------- */

/** Screen transform: screen = base * k + t. */
export type ViewT = { k: number; tx: number; ty: number };

export const easeOut = (t: number) => 1 - Math.pow(1 - t, 4);

/** View that fits `b` (base units) into a w×h box with `pad` px of margin. */
export function fitBox(b: BBox, w: number, h: number, pad: number, maxK = Infinity): ViewT {
  const bw = Math.max(b[2] - b[0], 1e-3);
  const bh = Math.max(b[3] - b[1], 1e-3);
  const k = Math.min(maxK, (w - 2 * pad) / bw, (h - 2 * pad) / bh);
  return { k, tx: w / 2 - ((b[0] + b[2]) / 2) * k, ty: h / 2 - ((b[1] + b[3]) / 2) * k };
}
