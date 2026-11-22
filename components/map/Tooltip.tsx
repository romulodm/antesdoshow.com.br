"use client";

import { cn } from "@/lib/cn";
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { STATE_NAME } from "@/lib/constants";
import { formatThreshold, type Criteria } from "@/lib/criteria";
import { dec1, fmt, pct } from "@/lib/format";
import { populationOf, type Municipality } from "@/lib/municipality";
import { shadeForMet } from "@/lib/colors";
import { StateFlag } from "../StateFlag";
import { StatusDot } from "../ui";

export type TipState =
  { kind: "city"; id: number; x: number; y: number } | { kind: "state"; uf: string; x: number; y: number } | null;

const OFFSET = 16;
const MARGIN = 8;

/** Places a floating card next to the pointer, flipping it to stay inside the viewport. */
function usePlacement(tip: TipState) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

  useLayoutEffect(() => {
    if (!tip || !ref.current) return;
    const { offsetWidth: w, offsetHeight: h } = ref.current;
    let left = tip.x + OFFSET;
    let top = tip.y + OFFSET;
    if (left + w > window.innerWidth - MARGIN) left = tip.x - w - OFFSET;
    if (top + h > window.innerHeight - MARGIN) top = Math.max(MARGIN, window.innerHeight - h - MARGIN);
    setPos({ left: Math.max(MARGIN, left), top });
  }, [tip]);

  const style = tip ? { left: pos?.left ?? tip.x + OFFSET, top: pos?.top ?? tip.y + OFFSET } : undefined;
  return { ref, style };
}

function TooltipCard({
  tipRef,
  style,
  children,
}: {
  tipRef: React.RefObject<HTMLDivElement | null>;
  style?: React.CSSProperties;
  children: ReactNode;
}) {
  return (
    <div
      ref={tipRef}
      role="tooltip"
      style={style}
      className="pointer-events-none fixed z-20 w-[280px] rounded-xl border border-[#303036] bg-[#161618] p-3 shadow-[0_12px_32px_rgb(0_0_0/0.5)]"
    >
      {children}
    </div>
  );
}

function TooltipHeader({ uf, title, subtitle }: { uf: string; title: string; subtitle: string }) {
  return (
    <div className="mb-2.5 flex items-center gap-2.5">
      <StateFlag uf={uf} size={30} />
      <div>
        <b className="block text-[15px] leading-tight">{title}</b>
        <small className="text-muted tabular-nums">{subtitle}</small>
      </div>
    </div>
  );
}

/** One criterion line: name and target, the city's value, and a ✓ / ✕ / – mark. */
/** Marks a sanitation figure taken from the Censo 2022 because SINISA/SNIS has none. */
function FromCenso({ on, children }: { on: boolean; children: ReactNode }) {
  return (
    <>
      {on && <span className="mr-1.5 text-[10.5px] font-normal text-muted">Censo 2022</span>}
      {children}
    </>
  );
}

function CriterionLine({
  label,
  target,
  value,
  meets,
  on,
}: {
  label: string;
  target: string;
  value: ReactNode;
  meets: boolean;
  on: boolean;
}) {
  const status = !on ? "não conta neste cenário" : meets ? "cumpre" : "não cumpre";
  return (
    <div className="grid grid-cols-[1fr_auto_20px] items-center gap-2 text-[12.5px]">
      <span className="text-muted">
        {label} <em className="text-[11px] text-[#6a6a70] not-italic">{on ? target : "desligado"}</em>
      </span>
      <span className={cn("font-semibold tabular-nums", !on && "text-muted line-through")}>{value}</span>
      <StatusDot tone={!on ? "neutral" : meets ? "yes" : "no"} label={status}>
        {!on ? "–" : meets ? "✓" : "✕"}
      </StatusDot>
    </div>
  );
}

function Footer({ tone, children }: { tone: "yes" | "no" | "neutral"; children: ReactNode }) {
  return (
    <div
      className={cn(
        "mt-2.5 border-t border-line pt-[9px] text-[12.5px]",
        tone === "yes" && "font-semibold text-yes",
        tone === "no" && "font-semibold text-no",
        tone === "neutral" && "font-medium text-muted",
      )}
    >
      {children}
    </div>
  );
}

/** Hover card for a municipality, in the style of an election-night county tooltip. */
export function Tooltip({ tip, city, criteria: c }: { tip: TipState; city: Municipality | null; criteria: Criteria }) {
  const { ref, style } = usePlacement(tip);
  if (!tip || !city) return null;
  const m = city;

  return (
    <TooltipCard tipRef={ref} style={style}>
      <TooltipHeader uf={m.uf} title={m.nome} subtitle={`${fmt(m.pop)} habitantes`} />
      <div className="grid gap-1.5">
        <CriterionLine
          label="Esgoto"
          target={`≥ ${formatThreshold("esg", c.esg.min)}`}
          value={m.esg == null ? "sem dado" : <FromCenso on={m.esgCenso}>{pct(m.esg)}</FromCenso>}
          meets={m.okEsg}
          on={c.esg.on}
        />
        <CriterionLine
          label="Água"
          target={`≥ ${formatThreshold("agua", c.agua.min)}`}
          value={<FromCenso on={m.aguaCenso}>{pct(m.agua)}</FromCenso>}
          meets={m.okAgua}
          on={c.agua.on}
        />
        <CriterionLine
          label="Atenção Primária"
          target={`≥ ${formatThreshold("aps", c.aps.min)}`}
          value={pct(m.aps)}
          meets={m.okAps}
          on={c.aps.on}
        />
        <CriterionLine
          label="Ideb"
          target={`≥ ${formatThreshold("ideb", c.ideb.min)}`}
          value={dec1(m.ideb)}
          meets={m.okIdeb}
          on={c.ideb.on}
        />
        <CriterionLine label="Favelas" target="< 5%" value={pct(m.fav)} meets={m.okFav} on={c.fav.on} />
      </div>
      <Footer tone={m.pass ? "yes" : "no"}>
        {m.pass ? "Pode pagar show" : `Barrada por: ${m.missing.join(", ")}`}
      </Footer>
    </TooltipCard>
  );
}

/** Mini histogram: how many cities meet 0, 1, … of the enabled criteria. */
function MetDistribution({ counts, total }: { counts: number[]; total: number }) {
  const max = Math.max(1, ...counts);
  return (
    <div className="mt-2 border-t border-line pt-2">
      <span className="text-[11px] tracking-[0.05em] text-muted uppercase">Critérios cumpridos</span>
      <div className="mt-1.5 grid items-end gap-1.5" style={{ gridTemplateColumns: `repeat(${counts.length}, 1fr)` }}>
        {counts.map((n, met) => (
          <div key={met} className="grid justify-items-center gap-1">
            <span className={cn("text-[11px] tabular-nums", n > 0 ? "text-ink" : "text-muted/60")}>{fmt(n)}</span>
            <i
              className="block w-full rounded-t-[3px]"
              style={{
                height: n > 0 ? Math.max(2, (n / max) * 32) : 1,
                background: n > 0 ? shadeForMet(met, total) : "var(--color-line)",
              }}
            />
            <span className="text-[10.5px] text-muted tabular-nums">
              {met}
              {met === total && " ✓"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Hover card for a state at the Brazil level. */
export function StateTooltip({ tip, municipalities }: { tip: TipState; municipalities: Municipality[] }) {
  const { ref, style } = usePlacement(tip);
  const uf = tip?.kind === "state" ? tip.uf : null;

  const summary = useMemo(() => {
    if (!uf) return null;
    const cities = municipalities.filter((m) => m.uf === uf);
    const passing = cities.filter((m) => m.pass);
    // The two criteria that knock out the most cities in this state.
    const failures = new Map<string, number>();
    for (const m of cities) for (const k of m.missing) failures.set(k, (failures.get(k) ?? 0) + 1);
    const topFailures = [...failures.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2);
    // Cities by number of criteria met (index = criteria met).
    const total = cities[0]?.total ?? 5;
    const distribution = Array.from({ length: total + 1 }, () => 0);
    for (const m of cities) distribution[m.met] += 1;
    return {
      distribution,
      total,
      count: cities.length,
      pop: populationOf(cities),
      passing: passing.length,
      popPassing: populationOf(passing),
      topFailures,
    };
  }, [uf, municipalities]);

  if (!tip || !uf || !summary) return null;
  const s = summary;

  return (
    <TooltipCard tipRef={ref} style={style}>
      <TooltipHeader uf={uf} title={STATE_NAME[uf]} subtitle={`${fmt(s.count)} municípios · ${fmt(s.pop)} hab.`} />
      <div className="flex items-baseline gap-2 pt-1.5 pb-0.5">
        <b
          className={cn(
            "text-[28px] font-bold tracking-[-0.02em] tabular-nums",
            s.passing > 0 ? "text-yes" : "text-no",
          )}
        >
          {fmt(s.passing)}
        </b>
        <span className="text-[12.5px] text-muted">
          {s.passing === 1 ? "cidade pode" : "cidades podem"} pagar show
          {s.passing > 0 && ` · ${pct((s.popPassing / s.pop) * 100)} da população`}
        </span>
      </div>
      <MetDistribution counts={s.distribution} total={s.total} />
      {s.topFailures.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 border-t border-line pt-2 text-xs text-muted">
          <span className="w-full text-[11px] tracking-[0.05em] uppercase">O que mais barra</span>
          {s.topFailures.map(([criterion, n]) => (
            <span key={criterion} className="tabular-nums">
              {criterion} <b className="text-no">{fmt(n)}</b>
            </span>
          ))}
        </div>
      )}
      <Footer tone="neutral">Clique para abrir o estado</Footer>
    </TooltipCard>
  );
}
