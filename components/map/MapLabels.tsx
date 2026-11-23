"use client";

import { cn } from "@/lib/cn";
import { useMemo, type ReactNode } from "react";
import { FAIL_COLOR, PASS_COLOR } from "@/lib/colors";
import { fmt } from "@/lib/format";
import { placeLabels } from "@/lib/mapDraw";
import type { GeoData, ViewT } from "@/lib/mapGeo";
import { byPopulation } from "@/lib/municipality";
import { useScenario } from "../ScenarioContext";

/** Largest cities named on the map when a state is open. */
const CITY_LABELS = 8;

/**
 * HTML labels positioned over the canvas: at the Brazil level, each state with how many of its
 * cities pass (or `stateDetail`, when given); inside a state, the names of its largest cities.
 */
export function MapLabels({
  geo,
  view,
  focusUf,
  hoveredUf,
  stateDetail,
}: {
  geo: GeoData;
  view: ViewT;
  focusUf: string | null;
  hoveredUf: string | null;
  /** Second line under each state's abbreviation; defaults to its number of passing cities. */
  stateDetail?: (uf: string) => ReactNode;
}) {
  const { municipalities, stats } = useScenario();
  const toScreen = (x: number, y: number) => ({ x: x * view.k + view.tx, y: y * view.k + view.ty });

  const passingByUf = useMemo(() => new Map(stats.byUf.map((u) => [u.key, u.pass])), [stats.byUf]);

  const largestCities = useMemo(() => {
    if (!focusUf) return [];
    return municipalities
      .filter((m) => m.uf === focusUf)
      .sort(byPopulation)
      .slice(0, CITY_LABELS)
      .flatMap((m) => {
        const shape = geo.munById.get(m.id);
        return shape ? [{ id: m.id, name: m.nome, cx: shape.cx, cy: shape.cy }] : [];
      });
  }, [geo, focusUf, municipalities]);

  if (focusUf) {
    const positioned = placeLabels(largestCities.map((c) => ({ ...c, ...toScreen(c.cx, c.cy) })));
    return (
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {positioned.map((c) => (
          <span
            key={c.id}
            className="map-label absolute flex -translate-x-1 -translate-y-1/2 items-center gap-1.5 text-xs leading-none font-semibold whitespace-nowrap text-[#fafaf9]"
            style={{ left: c.x, top: c.y }}
          >
            <i className="size-[5px] rounded-full bg-[#fafaf9] shadow-[0_0_0_1.5px_rgb(0_0_0/0.6)]" />
            {c.name}
          </span>
        ))}
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      {geo.states.map((st) => {
        const { x, y } = toScreen(st.lx, st.ly);
        const passing = passingByUf.get(st.uf) ?? 0;
        return (
          <span
            key={st.uf}
            className={cn(
              "map-label absolute flex -translate-1/2 flex-col items-center gap-0.5 rounded px-1 py-0.5 text-[#fafaf9] tabular-nums",
              st.uf === hoveredUf && "bg-[rgb(15_14_13/0.55)]",
            )}
            style={{ left: x, top: y }}
          >
            <b className="text-xs leading-[12.6px] font-semibold tracking-[0.72px]">{st.uf}</b>
            <span className="flex items-center gap-[3px] text-[11px] leading-[11.5px] font-medium">
              {stateDetail ? (
                stateDetail(st.uf)
              ) : (
                <>
                  <i
                    className="size-[7px] rounded-sm shadow-[0_0_0_1px_rgb(15_14_13/0.4)]"
                    style={{ background: passing > 0 ? PASS_COLOR : FAIL_COLOR }}
                  />
                  {fmt(passing)}
                </>
              )}
            </span>
          </span>
        );
      })}
    </div>
  );
}
