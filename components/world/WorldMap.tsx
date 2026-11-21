"use client";

import { useEffect, useMemo, useState } from "react";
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
import { cn } from "@/lib/cn";
import { formatScore, INDICATORS, scoreOf, type CountryData, type WorldMode } from "@/lib/world";
import { buildWorldShapes, type WorldShapes, type WorldTopology } from "@/lib/worldGeo";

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

/** Choropleth of the selected indicator; Brazil is always outlined. */
export function WorldMap({
  byIso,
  mode,
  domain,
  hovered,
  onHover,
}: {
  byIso: Map<string, CountryData>;
  mode: WorldMode;
  domain: Domain;
  hovered: string | null;
  onHover: (info: HoverInfo) => void;
}) {
  const { shapes, failed } = useWorldShapes();

  const fills = useMemo(() => {
    const out = new Map<string, string>();
    for (const [iso3, c] of byIso) out.set(iso3, worldShade(scoreOf(c, mode), domain));
    return out;
  }, [byIso, mode, domain]);

  if (!shapes) {
    return (
      <div className="grid aspect-[2.1] place-items-center text-muted">
        {failed ? "Não foi possível carregar o mapa." : "Carregando mapa…"}
      </div>
    );
  }

  const brazil = shapes.countries.find((c) => c.iso3 === "BRA");
  const hoveredShape = hovered && hovered !== "BRA" ? shapes.countries.find((c) => c.iso3 === hovered) : null;

  return (
    <>
      <svg
        viewBox={`0 0 ${shapes.width} ${shapes.height}`}
        className="block h-auto w-full"
        role="img"
        aria-label="Mapa-múndi com os países coloridos pelo indicador selecionado"
        onPointerLeave={() => onHover(null)}
      >
        <defs>
          {/* Hatch for countries without data, so they never read as a low value. */}
          <pattern id="no-data-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="5" height="5" fill={WORLD_NO_DATA} />
            <line x1="0" y1="0" x2="0" y2="5" stroke="#3a3a40" strokeWidth="1.6" />
          </pattern>
        </defs>

        <path d={shapes.frame} fill={WORLD_SEA} stroke="#26262a" strokeWidth={0.8} />
        <path d={shapes.graticule} fill="none" stroke={WORLD_GRID} strokeWidth={0.6} />

        {shapes.countries.map((c) => {
          const hasData = byIso.has(c.iso3) && scoreOf(byIso.get(c.iso3)!, mode) != null;
          return (
            <path
              key={c.iso3}
              d={c.d}
              fill={hasData ? fills.get(c.iso3) : "url(#no-data-hatch)"}
              stroke={WORLD_SEA}
              strokeWidth={0.4}
              strokeLinejoin="round"
              className={cn(byIso.has(c.iso3) && "cursor-pointer")}
              onPointerMove={(e) => byIso.has(c.iso3) && onHover({ iso3: c.iso3, x: e.clientX, y: e.clientY })}
            />
          );
        })}

        {/* Outlines drawn last so they sit above the neighbors' borders. */}
        {hoveredShape && (
          <path
            d={hoveredShape.d}
            fill="none"
            stroke="#fafaf9"
            strokeWidth={1.1}
            strokeLinejoin="round"
            pointerEvents="none"
          />
        )}
        {brazil && (
          <g pointerEvents="none">
            <path d={brazil.d} fill="none" stroke="#fafaf9" strokeWidth={1.4} strokeLinejoin="round" />
            <text
              x={brazil.cx}
              y={brazil.cy + 4}
              textAnchor="middle"
              className="map-label fill-[#fafaf9] text-[12px] font-semibold"
            >
              Brasil
            </text>
          </g>
        )}
      </svg>
      <div className="mt-3">
        <Legend mode={mode} domain={domain} brazilScore={byIso.has("BRA") ? scoreOf(byIso.get("BRA")!, mode) : null} />
      </div>
    </>
  );
}
