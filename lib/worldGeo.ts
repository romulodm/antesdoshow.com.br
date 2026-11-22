/**
 * World map geometry: Equal Earth projection (areas are kept in proportion, so large
 * countries don't look bigger than they are) and one SVG path per country.
 */
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import type { FeatureCollection, Geometry, MultiPolygon, Polygon, Position } from "geojson";

export type WorldTopology = Topology<{ countries: GeometryCollection }>;
/** One country: SVG path, and the center and bounding box of its largest piece (for labels and zoom). */
export type CountryShape = { iso3: string; d: string; cx: number; cy: number; box: [number, number, number, number] };
export type WorldShapes = {
  width: number;
  height: number;
  countries: CountryShape[];
  /** Outline of the map (the "sea"), and meridians/parallels every 30°. */
  frame: string;
  graticule: string;
};

/** Latitudes shown: Antarctica is left out, so the map stops just south of Tierra del Fuego. */
const LAT_MIN = -58;
const LAT_MAX = 84;

// Equal Earth (Šavrič, Patterson & Jenny, 2018).
const A1 = 1.340264;
const A2 = -0.081106;
const A3 = 0.000893;
const A4 = 0.003796;
const M = Math.sqrt(3) / 2;

function equalEarth(lon: number, lat: number): [number, number] {
  const lambda = (lon * Math.PI) / 180;
  const theta = Math.asin(M * Math.sin((lat * Math.PI) / 180));
  const t2 = theta * theta;
  const t6 = t2 * t2 * t2;
  const x = (lambda * Math.cos(theta)) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2)));
  const y = theta * (A1 + A2 * t2 + t6 * (A3 + A4 * t2));
  return [x, -y]; // SVG y grows downwards
}

function polygonsOf(g: Geometry): Position[][][] {
  if (g.type === "Polygon") return [(g as Polygon).coordinates];
  if (g.type === "MultiPolygon") return (g as MultiPolygon).coordinates;
  return [];
}

/**
 * Rings that cross the antimeridian (Fiji, the eastern tip of Russia) jump from +180 to -180
 * and would draw a line across the whole map. Points on the minority side are pinned to the
 * edge instead, which only flattens a few small islands.
 */
function fixAntimeridian(ring: Position[]): Position[] {
  const crosses = ring.some(([lon], i) => i > 0 && Math.abs(lon - ring[i - 1][0]) > 180);
  if (!crosses) return ring;
  const mostlyEast = ring.filter(([lon]) => lon > 0).length >= ring.length / 2;
  return ring.map(([lon, lat]) => {
    if (mostlyEast && lon < 0) return [180, lat];
    if (!mostlyEast && lon > 0) return [-180, lat];
    return [lon, lat];
  });
}

/** Projects every country and scales the map to `width` px wide. */
export function buildWorldShapes(topo: WorldTopology, width = 1000): WorldShapes {
  const fc = feature(topo, topo.objects.countries) as FeatureCollection<Geometry>;
  // One shape per country: some come in several features (Australia and its external territories), and the
  // hover outline and zoom look a country up by its code, so they must all live in the same path.
  const byIso = new Map<string, [number, number][][][]>();
  for (const f of fc.features) {
    const iso3 = String(f.id);
    const polys = polygonsOf(f.geometry).map((poly) =>
      poly.map((ring) => fixAntimeridian(ring).map(([lon, lat]) => equalEarth(lon, lat))),
    );
    byIso.set(iso3, [...(byIso.get(iso3) ?? []), ...polys]);
  }
  const projected = [...byIso].map(([iso3, polys]) => ({ iso3, polys }));

  // The frame (lon ±180 between LAT_MIN and LAT_MAX) sets the bounds of the drawing.
  const frameLine: [number, number][] = [];
  for (let lat = LAT_MIN; lat <= LAT_MAX; lat += 2) frameLine.push(equalEarth(-180, lat));
  for (let lon = -180; lon <= 180; lon += 5) frameLine.push(equalEarth(lon, LAT_MAX));
  for (let lat = LAT_MAX; lat >= LAT_MIN; lat -= 2) frameLine.push(equalEarth(180, lat));
  for (let lon = 180; lon >= -180; lon -= 5) frameLine.push(equalEarth(lon, LAT_MIN));
  const xs = frameLine.map((p) => p[0]);
  const ys = frameLine.map((p) => p[1]);
  const [x0, y0, x1, y1] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];

  const k = width / (x1 - x0);
  const round = (n: number) => Math.round(n * 10) / 10;
  const toScreen = ([x, y]: [number, number]): [number, number] => [round((x - x0) * k), round((y - y0) * k)];

  const countries = projected.map(({ iso3, polys }) => {
    let d = "";
    // Label anchor and zoom target: the largest ring (mainland USA, not Alaska; France, not Guiana).
    let best = { size: -1, box: [0, 0, 0, 0] as [number, number, number, number] };
    for (const poly of polys) {
      poly.forEach((ring, ri) => {
        const pts = ring.map(toScreen);
        d += `M${pts.map(([x, y]) => `${x},${y}`).join("L")}Z`;
        if (ri !== 0) return;
        const xs = pts.map((p) => p[0]);
        const ys = pts.map((p) => p[1]);
        const box: [number, number, number, number] = [
          Math.min(...xs),
          Math.min(...ys),
          Math.max(...xs),
          Math.max(...ys),
        ];
        const size = (box[2] - box[0]) * (box[3] - box[1]);
        if (size > best.size) best = { size, box };
      });
    }
    const [bx0, by0, bx1, by1] = best.box;
    return { iso3, d, cx: (bx0 + bx1) / 2, cy: (by0 + by1) / 2, box: best.box };
  });

  const line = (pts: [number, number][]) => `M${pts.map((p) => toScreen(p).join(",")).join("L")}`;
  const meridians = [-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150].map((lon) => {
    const pts: [number, number][] = [];
    for (let lat = LAT_MIN; lat <= LAT_MAX; lat += 2) pts.push(equalEarth(lon, lat));
    return line(pts);
  });
  const parallels = [-30, 0, 30, 60].map((lat) => {
    const pts: [number, number][] = [];
    for (let lon = -180; lon <= 180; lon += 5) pts.push(equalEarth(lon, lat));
    return line(pts);
  });

  return {
    width,
    height: Math.ceil((y1 - y0) * k),
    countries,
    frame: `${line(frameLine)}Z`,
    graticule: [...meridians, ...parallels].join(""),
  };
}
