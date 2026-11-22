"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  domainPosition,
  WORLD_GRADIENT,
  WORLD_GRID,
  WORLD_NO_DATA,
  WORLD_SEA,
  worldShade,
  type Domain,
} from "@/lib/colors";
import { BASE_PATH } from "@/lib/constants";
import { formatScore, INDICATORS, scoreOf, type CountryData, type WorldMode } from "@/lib/world";
import { buildWorldShapes, type WorldShapes, type WorldTopology } from "@/lib/worldGeo";
import { useSvgZoom } from "./useSvgZoom";

/** Loads the country shapes once and projects them. */
function useWorldShapes() {
  const [shapes, setShapes] = useState<WorldShapes | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch(`${BASE_PATH}/data/world.topo.json`)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<WorldTopology>;
      })
      .then((topo) => alive && setShapes(buildWorldShapes(topo)))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);
  return { shapes, failed };
}

/** Gradient from the lowest to the highest country, with a tick where Brazil is. */
function Legend({ mode, domain, brazilScore }: { mode: WorldMode; domain: Domain; brazilScore: number | null }) {
  const title = mode === "media" ? "Média (0 a 100)" : INDICATORS[mode].label;
  return (
    <div className="flex flex-wrap items-end gap-x-5 gap-y-2 text-[11.5px] text-muted">
      <div className="w-full max-w-[370px]">
        <div className="mb-1">{title}: do país mais baixo ao mais alto</div>
        <div className="relative">
          <i className="block h-2 rounded-sm" style={{ background: WORLD_GRADIENT }} />
          {brazilScore != null && (
            <span
              className="absolute -top-[3px] h-[14px] w-0.5 -translate-x-1/2 bg-white"
              style={{ left: `${domainPosition(brazilScore, domain) * 100}%` }}
              title="Brasil"
            />
          )}
        </div>
        <div className="mt-1 flex justify-between tabular-nums">
          <span>{formatScore(domain[0], mode)}</span>
          {brazilScore != null && <span className="text-ink">Brasil: {formatScore(brazilScore, mode)}</span>}
          <span>{formatScore(domain[1], mode)}</span>
        </div>
      </div>
      <span className="flex items-center gap-1.5 pb-[18px]">
        <svg width="14" height="10" aria-hidden="true">
          <rect width="14" height="10" fill="url(#no-data-hatch)" />
        </svg>
        sem dado
      </span>
    </div>
  );
}

export type HoverInfo = { iso3: string; x: number; y: number } | null;

type MapProps = {
  byIso: Map<string, CountryData>;
  mode: WorldMode;
  domain: Domain;
  hovered: string | null;
  onHover: (info: HoverInfo) => void;
  /** Country picked with a click or a tap (its card stays open under the map). */
  selected: string | null;
  onSelect: (iso3: string | null) => void;
};

/** Below this width (px) the map shows a taller window that pans sideways, so countries stay tappable. */
const NARROW = 640;
/** Width / height of that window. */
const NARROW_ASPECT = 1.2;

/** Choropleth of the selected indicator; Brazil is always outlined. Loads the shapes first. */
export function WorldMap(props: MapProps) {
  const { shapes, failed } = useWorldShapes();
  if (!shapes) {
    return (
      <div className="grid aspect-[2.1] place-items-center text-muted">
        {failed ? "Não foi possível carregar o mapa." : "Carregando mapa…"}
      </div>
    );
  }
  return <ZoomableWorld shapes={shapes} {...props} />;
}

const zoomButton = "grid size-[34px] place-items-center rounded-full border border-line bg-panel text-[17px]";

function ResetIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

/**
 * The map itself. Wheel or +/− zoom, drag pans, a click on a country zooms to it.
 * Strokes keep their width at any zoom (vector-effect: non-scaling-stroke).
 */
function ZoomableWorld({
  shapes,
  byIso,
  mode,
  domain,
  hovered,
  onHover,
  selected,
  onSelect,
}: MapProps & { shapes: WorldShapes }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const shapeByIso = useMemo(() => new Map(shapes.countries.map((c) => [c.iso3, c])), [shapes]);
  const brazil = shapeByIso.get("BRA");

  // Phones get a taller window centred on Brazil instead of a 160 px strip of the whole world.
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setNarrow(e.contentRect.width < NARROW));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const viewportWidth = narrow ? Math.round(shapes.height * NARROW_ASPECT) : shapes.width;
  const initial = useMemo(() => {
    if (!narrow || !brazil) return { k: 1, x: 0, y: 0 };
    const x = Math.max(viewportWidth - shapes.width, Math.min(0, viewportWidth / 2 - brazil.cx));
    return { k: 1, x: Math.round(x), y: 0 };
  }, [narrow, brazil, viewportWidth, shapes.width]);

  const { view, dragging, zoomIn, zoomOut, reset, zoomToBox, pointerHandlers } = useSvgZoom(
    svgRef,
    shapes.width,
    shapes.height,
    (target) => {
      const iso3 = target.getAttribute("data-iso");
      const shape = iso3 ? shapeByIso.get(iso3) : undefined;
      if (shape && iso3 && byIso.has(iso3)) {
        onSelect(iso3);
        zoomToBox(shape.box);
      } else {
        onSelect(null);
      }
    },
    { viewportWidth, initial },
  );

  const fills = useMemo(() => {
    const out = new Map<string, string>();
    for (const [iso3, c] of byIso) out.set(iso3, worldShade(scoreOf(c, mode), domain));
    return out;
  }, [byIso, mode, domain]);

  const outlined = hovered ?? selected;
  const hoveredShape = outlined && outlined !== "BRA" ? shapeByIso.get(outlined) : undefined;
  const zoomed = view.k > 1.001;

  return (
    <>
      <div ref={boxRef} className="relative">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${viewportWidth} ${shapes.height}`}
          className="block h-auto w-full select-none"
          // Vertical swipes scroll the page and sideways ones pan the map; once zoomed, every drag pans.
          style={{
            touchAction: zoomed ? "none" : "pan-y",
            cursor: dragging ? "grabbing" : hovered ? "pointer" : zoomed ? "grab" : "default",
          }}
          role="img"
          aria-label="Mapa-múndi com os países coloridos pelo indicador selecionado"
          onPointerDown={pointerHandlers.onPointerDown}
          onPointerUp={pointerHandlers.onPointerUp}
          onPointerMove={(e) => {
            if (pointerHandlers.onPointerMove(e)) return onHover(null); // panning
            if (e.pointerType === "touch") return;
            const iso3 = (e.target as Element).getAttribute("data-iso");
            onHover(iso3 && byIso.has(iso3) ? { iso3, x: e.clientX, y: e.clientY } : null);
          }}
          onPointerLeave={() => onHover(null)}
        >
          <defs>
            {/* Hatch for countries without data, so they never read as a low value. */}
            <pattern
              id="no-data-hatch"
              width="5"
              height="5"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="5" height="5" fill={WORLD_NO_DATA} />
              <line x1="0" y1="0" x2="0" y2="5" stroke="#3a3a40" strokeWidth="1.6" />
            </pattern>
          </defs>

          <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
            <path
              d={shapes.frame}
              fill={WORLD_SEA}
              stroke="#26262a"
              strokeWidth={0.8}
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={shapes.graticule}
              fill="none"
              stroke={WORLD_GRID}
              strokeWidth={0.6}
              vectorEffect="non-scaling-stroke"
            />

            {shapes.countries.map((c) => {
              const hasData = byIso.has(c.iso3) && scoreOf(byIso.get(c.iso3)!, mode) != null;
              return (
                <path
                  key={c.iso3}
                  data-iso={c.iso3}
                  d={c.d}
                  fill={hasData ? fills.get(c.iso3) : "url(#no-data-hatch)"}
                  stroke={WORLD_SEA}
                  strokeWidth={0.5}
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              );
            })}

            {/* Outlines drawn last so they sit above the neighbors' borders. */}
            {hoveredShape && (
              <path
                d={hoveredShape.d}
                fill="none"
                stroke="#fafaf9"
                strokeWidth={1.2}
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                pointerEvents="none"
              />
            )}
            {brazil && (
              <g pointerEvents="none">
                <path
                  d={brazil.d}
                  fill="none"
                  stroke="#fafaf9"
                  strokeWidth={1.5}
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
                <text
                  x={brazil.cx}
                  y={brazil.cy + 4 / view.k}
                  textAnchor="middle"
                  fontSize={12 / view.k}
                  className="map-label fill-[#fafaf9] font-semibold"
                >
                  Brasil
                </text>
              </g>
            )}
          </g>
        </svg>

        <div className="absolute right-2 bottom-2 grid gap-1.5">
          <button type="button" className={zoomButton} aria-label="Aproximar" onClick={zoomIn}>
            +
          </button>
          <button type="button" className={zoomButton} aria-label="Afastar" onClick={zoomOut}>
            −
          </button>
          <button
            type="button"
            className={zoomButton}
            aria-label="Ver o mundo inteiro"
            title="Ver o mundo inteiro"
            onClick={() => {
              reset();
              onSelect(null);
            }}
          >
            <ResetIcon />
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <Legend mode={mode} domain={domain} brazilScore={byIso.has("BRA") ? scoreOf(byIso.get("BRA")!, mode) : null} />
        <p className="text-[11.5px] text-muted">
          <span className="hidden sm:inline">
            Role para aproximar, arraste para mover, clique num país para ver os dados dele.
          </span>
          <span className="sm:hidden">Toque num país para ver os dados. Arraste para os lados para mover.</span>
        </p>
      </div>
    </>
  );
}
