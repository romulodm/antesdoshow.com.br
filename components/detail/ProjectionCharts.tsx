"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { formatThreshold, type ThresholdKey } from "@/lib/criteria";
import { dec1, pct } from "@/lib/format";
import type { Municipality } from "@/lib/municipality";
import { MARCO_LEGAL_YEAR, trendOf, useHistory, type Projection, type Series, type Trends } from "@/lib/projection";
import { Dialog } from "../Dialog";
import { useScenario } from "../ScenarioContext";
import { pillClass } from "../ui";
import { INDICATORS } from "./shared";

type Props = { m: Municipality; projections: Record<ThresholdKey, Projection>; trends: Trends };

const LOCALE = "pt-BR";

function fmtValue(key: ThresholdKey, v: number): string {
  return key === "ideb" ? dec1(v) : pct(v);
}

/** Signed pace: "+0,4 p.p. por ano", "−0,02 por ano" (Ideb). */
function formatPace(key: ThresholdKey, slope: number): string {
  const digits = key === "ideb" ? 2 : 1;
  const abs = Math.abs(slope).toLocaleString(LOCALE, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const sign = slope > 0 ? "+" : slope < 0 ? "−" : "";
  return `${sign}${abs}${key === "ideb" ? "" : " p.p."} por ano`;
}

/** Short status for the panel list and the chart headers. */
function shortStatus(p: Projection): { text: string; tone: "yes" | "ink" | "muted" } {
  switch (p.kind) {
    case "meets":
      return { text: "já cumpre", tone: "yes" };
    case "year":
      return { text: String(p.year), tone: "ink" };
    case "never":
      return { text: "não chega", tone: "muted" };
    case "noSeries":
      return { text: "sem série", tone: "muted" };
    case "noData":
      return { text: "sem dado", tone: "muted" };
  }
}

/* ---------- in the side panel: one line per criterion + the button ---------- */

/** Compact summary in the city panel; the charts open in a dialog. */
export function ProjectionSummary(props: Props) {
  const { applied } = useScenario();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <ul className="m-0 grid list-none gap-1.5 p-0 text-[13px]">
        {INDICATORS.map((ind) => {
          const s = shortStatus(props.projections[ind.key]);
          const on = applied[ind.key].on;
          return (
            <li key={ind.key} className={cn("flex items-baseline justify-between gap-3", !on && "opacity-50")}>
              <span className="text-soft">
                {ind.label}{" "}
                <em className="text-[11.5px] text-muted not-italic">
                  meta {formatThreshold(ind.key, applied[ind.key].min)}
                </em>
              </span>
              <b
                className={cn(
                  "font-semibold tabular-nums",
                  s.tone === "yes" ? "text-yes" : s.tone === "ink" ? "text-ink" : "font-normal text-muted",
                )}
              >
                {s.text}
              </b>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={pillClass("md", "mt-1 w-full justify-center py-[9px]")}
      >
        Ver gráficos da previsão
      </button>
      <ProjectionDialog open={open} onClose={close} {...props} />
    </>
  );
}

/* ---------- the dialog ---------- */

const X_START = 2015;

/** Shared x axis: just past the latest projected year, between 2035 and 2060. */
function xEnd(projections: Projection[]): number {
  let end = 2035;
  for (const p of projections) {
    if (p.kind === "year") end = Math.max(end, p.year + 2);
    if (p.kind === "never") end = Math.max(end, 2050);
  }
  return Math.min(2060, Math.ceil(end / 5) * 5);
}

function ProjectionDialog({ open, onClose, m, projections, trends }: Props & { open: boolean; onClose: () => void }) {
  const history = useHistory(m.uf, m.id);
  const end = xEnd(Object.values(projections));
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      titleId="projection-title"
      title={`Previsão no ritmo atual · ${m.nome} (${m.uf})`}
      description="Onde cada indicador chega se mantiver o ritmo dos últimos anos. É uma conta de “se nada mudar”: obra nova ou corte de verba muda tudo."
    >
      <Legend />
      {history ? (
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {INDICATORS.map((ind) => (
            <ChartCard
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
        </div>
      ) : (
        <div className="h-[420px]" aria-hidden="true" />
      )}
      <p className="mt-3 mb-1 text-[12px] leading-[1.5] text-muted">
        Esgoto e água: a linha vai até 2022 (SNIS) e o ponto atual vem do SINISA ou do Censo, que medem de outro jeito;
        por isso pode haver um degrau entre os dois. O ritmo é a mediana das variações entre cada par de anos do
        período.
      </p>
    </Dialog>
  );
}

function Legend() {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-[12px] text-muted">
      <span className="inline-flex items-center gap-1.5">
        <svg width="22" height="8" aria-hidden="true">
          <line x1="1" y1="4" x2="21" y2="4" stroke="var(--color-soft)" strokeWidth="2" strokeLinecap="round" />
        </svg>
        dados oficiais
      </span>
      <span className="inline-flex items-center gap-1.5">
        <svg width="10" height="10" aria-hidden="true">
          <circle cx="5" cy="5" r="4.5" fill="var(--color-ink)" />
        </svg>
        valor atual
      </span>
      <span className="inline-flex items-center gap-1.5">
        <svg width="22" height="8" aria-hidden="true">
          <line x1="1" y1="4" x2="21" y2="4" stroke="var(--color-yes)" strokeWidth="2" strokeDasharray="4 3" />
        </svg>
        previsão que chega à meta
      </span>
      <span className="inline-flex items-center gap-1.5">
        <svg width="22" height="8" aria-hidden="true">
          <line x1="1" y1="4" x2="21" y2="4" stroke="var(--color-no)" strokeWidth="2" strokeDasharray="4 3" />
        </svg>
        previsão que não chega
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="inline-block h-2.5 w-4 rounded-[2px] bg-yes/15" aria-hidden="true" />
        faixa da meta
      </span>
    </div>
  );
}

/** Width of an element in CSS pixels, so the SVG is drawn 1:1 and its text never shrinks. */
function useWidth<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

type Point = { x: number; y: number; projected: boolean; label: string };

const H = 220;
const M = { top: 22, right: 16, bottom: 26, left: 40 };

function ChartCard({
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
  const [wrap, W] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<Point | null>(null);

  const plotW = Math.max(1, W - M.left - M.right);
  const plotH = H - M.top - M.bottom;
  const sx = (x: number) => M.left + ((x - X_START) / (end - X_START)) * plotW;
  const sy = (y: number) => M.top + (1 - Math.max(0, Math.min(scale, y)) / scale) * plotH;

  const observed: Point[] = series.x
    .map((x, i) => ({ x, y: series.y[i], projected: false, label: "" }))
    .filter((pt): pt is Point => pt.y != null && pt.x >= X_START)
    .map((pt) => ({ ...pt, label: `${Math.floor(pt.x)}: ${fmtValue(indicator, pt.y)}` }));
  const anchor = trend?.anchor ?? null;
  const current: Point | null =
    value != null && anchor != null
      ? { x: anchor, y: value, projected: false, label: `atual (${Math.floor(anchor)}): ${fmtValue(indicator, value)}` }
      : null;

  const slope = trend?.slope ?? null;
  let projEnd: { x: number; y: number } | null = null;
  if (current && slope != null && (p.kind === "year" || p.kind === "never")) {
    const x = p.kind === "year" ? Math.min(p.year, end) : end;
    projEnd = { x, y: Math.max(0, Math.min(scale, current.y + slope * (x - current.x))) };
  }
  const reaches = p.kind === "year";
  const beyond = p.kind === "year" && p.year > end;
  const projColor = reaches ? "var(--color-yes)" : "var(--color-no)";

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
    const x = X_START + ((e.clientX - box.left - M.left) / plotW) * (end - X_START);
    setHover(x < X_START - 1 || x > end + 1 ? null : valueAt(x));
  };

  const status = shortStatus(p);
  const yTicks = indicator === "ideb" ? [0, 2, 4, 6, 8, 10] : [0, 25, 50, 75, 100];
  const xTicks: number[] = [];
  for (let y = X_START; y <= end; y += end - X_START > 30 ? 10 : 5) xTicks.push(y);
  const showMarco = indicator === "esg" && target === 90 && MARCO_LEGAL_YEAR <= end;
  const yLabel = (t: number) => (indicator === "ideb" ? String(t) : `${t}%`);

  return (
    <section className={cn("rounded-xl border border-line bg-page/40 p-3.5", !on && "opacity-55")}>
      <header className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <h3 className="m-0 text-[14px] font-semibold whitespace-nowrap text-ink">
          {label} <span className="text-[12px] font-normal text-muted">meta {formatThreshold(indicator, target)}</span>
        </h3>
        <span
          className={cn(
            "text-[13px] tabular-nums",
            hover ? "text-ink" : status.tone === "yes" ? "text-yes" : status.tone === "ink" ? "text-ink" : "text-muted",
          )}
        >
          {hover
            ? hover.label
            : !on
              ? "critério desligado"
              : p.kind === "year"
                ? `chega à meta em ${p.year}`
                : status.text}
        </span>
      </header>

      <div ref={wrap} className="mt-2">
        {W > 0 && (
          <svg
            width={W}
            height={H}
            className="block touch-none"
            role="img"
            aria-label={`${label}: ${status.text}`}
            onPointerMove={onMove}
            onPointerLeave={() => setHover(null)}
          >
            {/* target band */}
            <rect
              x={M.left}
              y={sy(scale)}
              width={plotW}
              height={sy(target) - sy(scale)}
              fill="var(--color-yes)"
              fillOpacity={0.07}
            />

            {yTicks.map((t) => (
              <g key={t}>
                <line x1={M.left} x2={M.left + plotW} y1={sy(t)} y2={sy(t)} stroke="var(--color-line)" />
                <text x={M.left - 6} y={sy(t) + 4} textAnchor="end" className="fill-muted text-[11px] tabular-nums">
                  {yLabel(t)}
                </text>
              </g>
            ))}
            {xTicks.map((t) => (
              <text key={t} x={sx(t)} y={H - 6} textAnchor="middle" className="fill-muted text-[11px] tabular-nums">
                {t}
              </text>
            ))}

            {showMarco && (
              <g>
                <line
                  x1={sx(MARCO_LEGAL_YEAR)}
                  x2={sx(MARCO_LEGAL_YEAR)}
                  y1={M.top}
                  y2={M.top + plotH}
                  stroke="var(--color-line-strong)"
                  strokeDasharray="3 3"
                />
                <text x={sx(MARCO_LEGAL_YEAR) + 4} y={M.top + plotH - 6} className="fill-muted text-[10.5px]">
                  prazo do Marco Legal
                </text>
              </g>
            )}

            <line
              x1={M.left}
              x2={M.left + plotW}
              y1={sy(target)}
              y2={sy(target)}
              stroke="var(--color-yes)"
              strokeOpacity={0.6}
            />
            <text x={M.left + plotW - 4} y={sy(target) - 5} textAnchor="end" className="fill-yes text-[11px]">
              meta {formatThreshold(indicator, target)}
            </text>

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
              <circle key={pt.x} cx={sx(pt.x)} cy={sy(pt.y)} r={3} fill="var(--color-soft)" />
            ))}

            {current && projEnd && (
              <line
                x1={sx(current.x)}
                y1={sy(current.y)}
                x2={sx(projEnd.x)}
                y2={sy(projEnd.y)}
                stroke={projColor}
                strokeWidth={2.5}
                strokeDasharray="6 4"
                strokeLinecap="round"
              />
            )}
            {reaches && projEnd && !beyond && p.kind === "year" && (
              <g>
                <circle
                  cx={sx(projEnd.x)}
                  cy={sy(projEnd.y)}
                  r={5}
                  fill={projColor}
                  stroke="var(--color-panel)"
                  strokeWidth={2}
                />
                <text
                  x={sx(projEnd.x)}
                  y={sy(projEnd.y) + 18}
                  textAnchor="middle"
                  className="fill-ink text-[12px] font-semibold tabular-nums"
                >
                  {p.year}
                </text>
              </g>
            )}
            {beyond && projEnd && p.kind === "year" && (
              <text
                x={M.left + plotW}
                y={sy(projEnd.y) - 10}
                textAnchor="end"
                className="fill-ink text-[12px] font-semibold tabular-nums"
              >
                chega em {p.year} →
              </text>
            )}

            {current && (
              <g>
                <circle
                  cx={sx(current.x)}
                  cy={sy(current.y)}
                  r={5.5}
                  fill="var(--color-ink)"
                  stroke="var(--color-panel)"
                  strokeWidth={2}
                />
                {/* Below-right of the point when the projection rises (the history is to the left), above-right
                    when it falls, and always inside the plot. */}
                <text
                  x={sx(current.x) + 8}
                  y={
                    sy(current.y) +
                    ((slope ?? 0) >= 0 ? (current.y < scale * 0.12 ? -10 : 18) : current.y > scale * 0.88 ? 18 : -10)
                  }
                  textAnchor="start"
                  className="fill-ink text-[11.5px] font-semibold tabular-nums"
                >
                  {fmtValue(indicator, current.y)}
                </text>
              </g>
            )}

            {hover && (
              <g pointerEvents="none">
                <line x1={sx(hover.x)} x2={sx(hover.x)} y1={M.top} y2={M.top + plotH} stroke="var(--color-muted)" />
                <circle
                  cx={sx(hover.x)}
                  cy={sy(hover.y)}
                  r={4.5}
                  fill={hover.projected ? projColor : "var(--color-ink)"}
                  stroke="var(--color-panel)"
                  strokeWidth={2}
                />
              </g>
            )}
          </svg>
        )}
      </div>

      <p className="mt-2 mb-0 text-[12.5px] leading-[1.5] text-muted">
        <Explanation indicator={indicator} projection={p} target={target} hasHistory={observed.length > 0} />
      </p>
    </section>
  );
}

/** The sentence under each chart: period, pace and when it reaches the target. */
function Explanation({
  indicator,
  projection: p,
  target,
  hasHistory,
}: {
  indicator: ThresholdKey;
  projection: Projection;
  target: number;
  hasHistory: boolean;
}): ReactNode {
  const goal = formatThreshold(indicator, target);
  const censoNote =
    !hasHistory && (indicator === "esg" || indicator === "agua")
      ? " Sem série no SNIS: o ritmo vem da variação entre os Censos de 2010 e 2022."
      : "";
  switch (p.kind) {
    case "noData":
      return "Sem dado para este indicador.";
    case "noSeries":
      return "Não há série histórica para estimar quando chega à meta.";
    case "meets":
      return p.slope == null ? (
        "Já cumpre a meta."
      ) : (
        <>
          Já cumpre a meta. Ritmo em {p.period}: {formatPace(indicator, p.slope)}.
        </>
      );
    case "never":
      return (
        <>
          No ritmo de {p.period} ({formatPace(indicator, p.slope)}),{" "}
          <b className="font-semibold text-ink">não chega a {goal}</b>
          {p.slope <= 0 ? ": o indicador está parado ou caindo." : " antes de 2100."}
          {censoNote}
        </>
      );
    case "year": {
      const marco =
        indicator === "esg" && target === 90
          ? p.year <= MARCO_LEGAL_YEAR
            ? `, dentro do prazo do Marco Legal do Saneamento (${MARCO_LEGAL_YEAR})`
            : `, depois do prazo do Marco Legal do Saneamento (${MARCO_LEGAL_YEAR})`
          : "";
      return (
        <>
          No ritmo de {p.period} ({formatPace(indicator, p.slope)}), chega a {goal} em{" "}
          <b className="font-semibold text-ink">{p.year}</b>
          {marco}.{censoNote}
        </>
      );
    }
  }
}
