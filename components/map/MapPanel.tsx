"use client";

import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import { feature, merge, mesh } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import { BASE_PATH, COLORS, UF_BY_CODE } from "@/lib/constants";
import { fillFor, MAP_MODES, type MapMode } from "@/lib/colors";
import type { Municipality } from "@/lib/municipality";
import type { Stats } from "@/lib/stats";
import { useView } from "../ViewContext";
import { Legend } from "./Legend";
import { Tooltip, type TipState } from "./Tooltip";
import { CitySearch } from "./CitySearch";

type Props = { id: number };
type MunFeature = Feature<Geometry, Props>;
type MunTopology = Topology<{ br_mun: GeometryCollection<Props> }>;
type StateShape = { code: number; geo: ReturnType<typeof merge> };

type MapHandles = {
  svg: d3.Selection<SVGSVGElement, unknown, null, undefined>;
  paths: d3.Selection<SVGPathElement, MunFeature, SVGGElement, unknown>;
  border: d3.Selection<SVGPathElement, unknown, null, undefined>;
  labels: d3.Selection<SVGTextElement, StateShape, SVGGElement, unknown>;
  zoom: d3.ZoomBehavior<SVGSVGElement, unknown>;
  path: d3.GeoPath;
  feats: MunFeature[];
  wrap: HTMLDivElement;
};

const stateOf = (id: number) => Math.floor(id / 1e5);
// IBGE code -> state code, for a TopoJSON geometry whose properties are { id }.
const stateOfGeom = (g: { properties?: unknown }) => stateOf((g.properties as Props).id);

export function MapPanel({
  municipalities,
  byId,
  stats,
}: {
  municipalities: Municipality[];
  byId: Map<number, Municipality>;
  stats: Stats;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const handles = useRef<MapHandles | null>(null);

  const [topo, setTopo] = useState<MunTopology | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [mode, setMode] = useState<MapMode>("res");
  const [tip, setTip] = useState<TipState>(null);
  const tipRef = useRef<TipState>(null);
  tipRef.current = tip;

  const { selection, select } = useView();

  // 1. Load the municipal mesh.
  useEffect(() => {
    let alive = true;
    fetch(`${BASE_PATH}/data/br_mun.topo.json`)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .then((t: MunTopology) => alive && setTopo(t))
      .catch(() => alive && setLoadError(true));
    return () => {
      alive = false;
    };
  }, []);

  // 2. Build the SVG once the mesh is in.
  useEffect(() => {
    const svgEl = svgRef.current;
    const wrap = wrapRef.current;
    if (!topo || !svgEl || !wrap) return;

    const obj = topo.objects.br_mun;
    const fc = feature(topo, obj) as FeatureCollection<Geometry, Props>;
    const feats = fc.features;
    const borders = mesh(topo, obj, (a, b) => a === b || stateOfGeom(a) !== stateOfGeom(b));
    const states: StateShape[] = d3
      .groups(obj.geometries, stateOfGeom)
      .map(([code, geoms]) => ({ code, geo: merge(topo, geoms as Parameters<typeof merge>[1]) }));

    const svg = d3.select(svgEl);
    svg.selectAll("*").remove();
    const g = svg.append("g");

    // Planar projection: robust to the ring orientation of the source mesh.
    const proj = d3.geoIdentity().reflectY(true);
    const path = d3.geoPath(proj);

    const paths = g
      .selectAll<SVGPathElement, MunFeature>("path.m")
      .data(feats)
      .join("path")
      .attr("class", "m");
    const border = g.append("path").attr("class", "uf") as unknown as MapHandles["border"];
    const labels = g
      .selectAll<SVGTextElement, StateShape>("text.uflab")
      .data(states)
      .join("text")
      .attr("class", "uflab")
      .text((d) => UF_BY_CODE[d.code] ?? "");

    const layout = () => {
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      if (!w || !h) return;
      svg.attr("viewBox", `0 0 ${w} ${h}`);
      proj.fitExtent([[10, 10], [w - 10, h - 10]], fc);
      paths.attr("d", (f) => path(f) ?? "");
      border.attr("d", path(borders) ?? "");
      labels
        .attr("x", (d) => path.centroid(d.geo)[0])
        .attr("y", (d) => path.centroid(d.geo)[1] + 4);
    };
    layout();
    const ro = new ResizeObserver(layout);
    ro.observe(wrap);

    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 24])
      .on("zoom", (e: d3.D3ZoomEvent<SVGSVGElement, unknown>) => {
        g.attr("transform", e.transform.toString());
        labels.style("font-size", `${11 / e.transform.k}px`).style("stroke-width", `${2.5 / e.transform.k}px`);
      });
    svg.call(zoom);

    paths
      .on("mousemove", (e: MouseEvent, f) => {
        if (tipRef.current?.pinned) return;
        setTip({ id: f.properties.id, x: e.clientX, y: e.clientY, pinned: false });
      })
      .on("mouseleave", () => {
        if (!tipRef.current?.pinned) setTip(null);
      })
      .on("click", (e: MouseEvent, f) => {
        e.stopPropagation();
        select(f.properties.id, false);
        setTip({ id: f.properties.id, x: e.clientX, y: e.clientY, pinned: true });
      });
    svg.on("click", () => {
      setTip(null);
      select(null);
    });

    handles.current = { svg, paths, border, labels, zoom, path, feats, wrap };
    return () => {
      ro.disconnect();
      svg.on(".zoom", null).on("click", null);
      handles.current = null;
    };
  }, [topo, select]);

  // 3. Color by the selected layer.
  useEffect(() => {
    handles.current?.paths.attr("fill", (f) => {
      const m = byId.get(f.properties.id);
      return m ? fillFor(mode, m) : COLORS.noData;
    });
  }, [topo, mode, byId]);

  // 4. Highlight (and optionally fly to) the selected city.
  useEffect(() => {
    const h = handles.current;
    if (!h) return;
    const id = selection?.id ?? null;
    h.paths.classed("hl", (f) => f.properties.id === id);
    if (id == null) return;
    h.paths.filter((f) => f.properties.id === id).raise();
    h.border.raise();
    h.labels.raise();

    if (!selection?.zoom) return;
    const f = h.feats.find((x) => x.properties.id === id);
    const w = h.wrap.clientWidth;
    const hh = h.wrap.clientHeight;
    h.wrap.scrollIntoView({ behavior: "smooth", block: "center" });
    if (!f) {
      // Municipality created after the mesh was drawn: show its card without zooming.
      const r = h.wrap.getBoundingClientRect();
      setTip({ id, x: r.left + w / 2, y: r.top + hh / 2, pinned: true });
      return;
    }
    const [[x0, y0], [x1, y1]] = h.path.bounds(f);
    const k = Math.min(12, 0.25 / Math.max((x1 - x0) / w, (y1 - y0) / hh));
    const t = d3.zoomIdentity
      .translate(w / 2, hh / 2)
      .scale(k)
      .translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
    h.svg
      .transition()
      .duration(600)
      .call(h.zoom.transform, t)
      .on("end", () => {
        const r = h.wrap.getBoundingClientRect();
        setTip({ id, x: r.left + w / 2, y: r.top + hh / 2, pinned: true });
      });
  }, [selection, topo]);

  const zoomBy = (factor: number) => {
    const h = handles.current;
    if (h) h.svg.transition().duration(300).call(h.zoom.scaleBy, factor);
  };

  const tipCity = tip ? byId.get(tip.id) ?? null : null;

  return (
    <section className="card mapcard" aria-label="Mapa">
      <div className="modes" role="group" aria-label="Camada do mapa">
        {MAP_MODES.map((m) => (
          <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => setMode(m.id)}>
            {m.label}
          </button>
        ))}
      </div>

      <div className="mapwrap" ref={wrapRef}>
        <svg
          id="map"
          ref={svgRef}
          role="img"
          aria-label="Mapa dos municípios brasileiros colorido pelo critério selecionado"
        />
        {!topo && (
          <p className="mapstatus">{loadError ? "Não foi possível carregar o mapa. Recarregue a página." : "Carregando mapa…"}</p>
        )}
        <Legend mode={mode} stats={stats} />
        <div className="zoom">
          <button type="button" aria-label="Aproximar" onClick={() => zoomBy(1.6)}>
            +
          </button>
          <button type="button" aria-label="Afastar" onClick={() => zoomBy(1 / 1.6)}>
            −
          </button>
        </div>
      </div>

      <CitySearch municipalities={municipalities} onPick={(m) => select(m.id, true)} />
      <Tooltip tip={tip} city={tipCity} />
    </section>
  );
}
