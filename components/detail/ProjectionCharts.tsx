"use client";

import { useState, type PointerEvent } from "react";
import { cn } from "@/lib/cn";
import { formatThreshold, type ThresholdKey } from "@/lib/criteria";
import { dec1, pct } from "@/lib/format";
import type { Municipality } from "@/lib/municipality";
import { MARCO_LEGAL_YEAR, trendOf, useHistory, type Projection, type Series, type Trends } from "@/lib/projection";
import { useScenario } from "../ScenarioContext";
import { INDICATORS } from "./shared";

/* Chart geometry, in viewBox units (the SVG scales with the panel width). */
const W = 300;
const H = 104;
const M = { top: 12, right: 10, bottom: 16, left: 24 };
const PLOT_W = W - M.left - M.right;
const PLOT_H = H - M.top - M.bottom;

const X_START = 2015;
const X_MIN_END = 2035;
const X_MAX_END = 2060;

/** Where the chart's x axis ends: just past the latest projected year, within bounds. Shared by all four. */
function xEnd(projections: Projection[]): number {
  let end = X_MIN_END;
  for (const p of projections) {
    if (p.kind === "year") end = Math.max(end, p.year + 2);
    if (p.kind === "never") end = Math.max(end, 2050);
  }
  return Math.min(X_MAX_END, Math.ceil(end / 5) * 5);
}

function fmtValue(key: ThresholdKey, v: number): string {
  return key === "ideb" ? dec1(v) : pct(v);
}

type Point = { x: number; y: number; projected: boolean; label: string };

/** Small multiples under the city panel: history, current value and the projection at the current pace. */
export function ProjectionCharts({
  m,
  projections,
  trends,
}: {
  m: Municipality;
  projections: Record<ThresholdKey, Projection>;
  trends: Trends;
}) {
  const history = useHistory(m.uf, m.id);
  const end = xEnd(Object.values(projections));
  if (!history) return <div className="h-[120px]" aria-hidden="true" />;

  return (
    <div className="grid gap-4">
      {INDICATORS.map((ind) => (
        <IndicatorChart
          key={ind.key}
          indicator={ind.key}
          label={ind.label}
          scale={ind.scale}
          value={ind.value(m)}
          series={history[ind.key]}
          projection={projections[ind.key]}
          trend={trendOf(ind.key, m, trends)}
          end={end}
        />
      ))}
      <p className="m-0 text-[11px] leading-[1.45] text-muted">
        Linha contínua: dados oficiais. Ponto maior: valor atual. Tracejado: onde chega se mantiver o ritmo do período
        indicado. Esgoto e água: SNIS até 2022, depois o dado atual (SINISA ou Censo), que usa outra definição e pode
        dar um salto.
      </p>
    </div>
  );
}

function IndicatorChart({
  indicator,
  label,
  scale,
  value,
  series,
  projection: p,
  trend,
  end,
}: {
  indicator: ThresholdKey;
  label: string;
  scale: number;
  value: number | null;
  series: Series;
  projection: Projection;
  trend: ReturnType<typeof trendOf>;
  end: number;
}) {
  const { applied } = useScenario();
  const target = applied[indicator].min;
  const on = applied[indicator].on;
  const [hover, setHover] = useState<Point | null>(null);

  const sx = (x: number) => M.left + ((x - X_START) / (end - X_START)) * PLOT_W;
  const sy = (y: number) => M.top + (1 - Math.max(0, Math.min(scale, y)) / scale) * PLOT_H;

  // Observed points, then the current value at its own year.
  const observed: Point[] = series.x
    .map((x, i) => ({ x, y: series.y[i], projected: false, label: "" }))
    .filter((pt): pt is Point => pt.y != null && pt.x >= X_START)
    .map((pt) => ({ ...pt, label: `${Math.floor(pt.x)}: ${fmtValue(indicator, pt.y)}` }));
  const anchor = trend?.anchor ?? null;
  const current: Point | null =
    value != null && anchor != null
      ? { x: anchor, y: value, projected: false, label: `atual (${Math.floor(anchor)}): ${fmtValue(indicator, value)}` }
      : null;

  // Projection from the current value: up to the year it reaches the target, or to the end of the axis.
  const slope = trend?.slope ?? null;
  let projEnd: { x: number; y: number } | null = null;
  if (current && slope != null && (p.kind === "year" || p.kind === "never")) {
    const x = p.kind === "year" ? Math.min(p.year, end) : end;
    projEnd = { x, y: Math.max(0, Math.min(scale, current.y + slope * (x - current.x))) };
  }
  const reaches = p.kind === "year";
  // The year it gets there falls past the end of the axis: say so at the edge instead of drawing it.
  const beyond = p.kind === "year" && p.year > end;

  const valueAt = (x: number): Point | null => {
    if (current && projEnd && x > current.x) {
      const cx = Math.min(x, projEnd.x);
      const y = Math.max(0, Math.min(scale, current.y + (slope ?? 0) * (cx - current.x)));
      return { x: cx, y, projected: true, label: `${Math.round(cx)} (previsão): ${fmtValue(indicator, y)}` };
    }
    const all = current ? [...observed, current] : observed;
    if (!all.length) return null;
    return all.reduce((best, pt) => (Math.abs(pt.x - x) < Math.abs(best.x - x) ? pt : best));
  };

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = X_START + (((e.clientX - box.left) / box.width) * W - M.left) * ((end - X_START) / PLOT_W);
    setHover(x < X_START - 1 || x > end + 1 ? null : valueAt(x));
  };

  const summary =
    p.kind === "meets"
      ? "cumpre a meta"
      : p.kind === "year"
        ? `chega a ${formatThreshold(indicator, target)} em ${p.year}`
        : p.kind === "never"
          ? `não chega a ${formatThreshold(indicator, target)}`
          : p.kind === "noSeries"
            ? "sem série para prever"
            : "sem dado";

  const yTicks = indicator === "ideb" ? [0, 5, 10] : [0, 50, 100];
  const xTicks: number[] = [];
  for (let y = 2020; y <= end; y += end - X_START > 30 ? 10 : 5) xTicks.push(y);

  const showMarco = indicator === "esg" && target === 90 && MARCO_LEGAL_YEAR <= end;
  const projColor = reaches ? "var(--color-yes)" : "var(--color-no)";

  return (
    <figure className={cn("m-0", !on && "opacity-50")}>
      <figcaption className="mb-1 flex items-baseline justify-between gap-2 text-[12px]">
        <span className="text-ink">{label}</span>
        <span className={cn("text-right tabular-nums", hover ? "text-ink" : "text-muted")}>
          {hover ? hover.label : on ? summary : "critério desligado"}
        </span>
      </figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block w-full touch-none overflow-visible"
        role="img"
        aria-label={`${label}: ${summary}`}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      >
        {/* grid + y labels */}
        {yTicks.map((t) => (
          <g key={t}>
            <line x1={M.left} x2={W - M.right} y1={sy(t)} y2={sy(t)} stroke="var(--color-line)" strokeWidth={1} />
            <text x={M.left - 5} y={sy(t) + 3} textAnchor="end" className="fill-muted text-[8.5px] tabular-nums">
              {t}
            </text>
          </g>
        ))}
        {xTicks.map((t) => (
          <text key={t} x={sx(t)} y={H - 3} textAnchor="middle" className="fill-muted text-[8.5px] tabular-nums">
            {t}
          </text>
        ))}

        {/* Marco Legal deadline */}
        {showMarco && (
          <g>
            <line
              x1={sx(MARCO_LEGAL_YEAR)}
              x2={sx(MARCO_LEGAL_YEAR)}
              y1={M.top - 4}
              y2={M.top + PLOT_H}
              stroke="var(--color-line-strong)"
              strokeWidth={1}
              strokeDasharray="2 2"
            />
            <text x={sx(MARCO_LEGAL_YEAR) + 3} y={M.top - 4} className="fill-muted text-[8px]">
              prazo 2033
            </text>
          </g>
        )}

        {/* target */}
        <line
          x1={M.left}
          x2={W - M.right}
          y1={sy(target)}
          y2={sy(target)}
          stroke="var(--color-soft)"
          strokeWidth={1}
          strokeOpacity={0.55}
        />
        <text x={W - M.right} y={sy(target) - 3} textAnchor="end" className="fill-soft text-[8.5px]">
          meta {formatThreshold(indicator, target)}
        </text>

        {/* history */}
        {observed.length > 1 && (
          <polyline
            points={observed.map((pt) => `${sx(pt.x)},${sy(pt.y)}`).join(" ")}
            fill="none"
            stroke="var(--color-soft)"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}
        {observed.map((pt) => (
          <circle key={pt.x} cx={sx(pt.x)} cy={sy(pt.y)} r={2} fill="var(--color-soft)" />
        ))}

        {/* projection */}
        {current && projEnd && (
          <line
            x1={sx(current.x)}
            y1={sy(current.y)}
            x2={sx(projEnd.x)}
            y2={sy(projEnd.y)}
            stroke={projColor}
            strokeWidth={2}
            strokeDasharray="4 3"
            strokeLinecap="round"
          />
        )}
        {reaches && projEnd && !beyond && (
          <g>
            <circle
              cx={sx(projEnd.x)}
              cy={sy(projEnd.y)}
              r={3.5}
              fill={projColor}
              stroke="var(--color-panel)"
              strokeWidth={2}
            />
            <text
              x={sx(projEnd.x)}
              y={sy(projEnd.y) + 12}
              textAnchor="middle"
              className="fill-ink text-[9px] font-semibold tabular-nums"
            >
              {p.kind === "year" && p.year}
            </text>
          </g>
        )}
        {beyond && projEnd && p.kind === "year" && (
          <text
            x={W - M.right}
            y={sy(projEnd.y) + (projEnd.y > target - scale * 0.15 ? 12 : -5)}
            textAnchor="end"
            className="fill-ink text-[9px] font-semibold tabular-nums"
          >
            {p.year} →
          </text>
        )}

        {/* current value */}
        {current && (
          <circle
            cx={sx(current.x)}
            cy={sy(current.y)}
            r={4}
            fill="var(--color-ink)"
            stroke="var(--color-panel)"
            strokeWidth={2}
          />
        )}

        {/* hover */}
        {hover && (
          <g pointerEvents="none">
            <line
              x1={sx(hover.x)}
              x2={sx(hover.x)}
              y1={M.top}
              y2={M.top + PLOT_H}
              stroke="var(--color-muted)"
              strokeWidth={1}
            />
            <circle
              cx={sx(hover.x)}
              cy={sy(hover.y)}
              r={3.5}
              fill={hover.projected ? projColor : "var(--color-ink)"}
              stroke="var(--color-panel)"
              strokeWidth={2}
            />
          </g>
        )}
      </svg>
    </figure>
  );
}
