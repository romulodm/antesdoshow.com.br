"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { worldShade, type Domain } from "@/lib/colors";
import {
  displayValue,
  INDICATOR_KEYS,
  INDICATORS,
  MIN_FOR_AVERAGE,
  PEERS,
  rankOf,
  scoreDomain,
  scoreOf,
  WORLD_MODES,
  type CountryData,
  type WorldMode,
} from "@/lib/world";
import { cardClass, CardTitle, Hint, ToggleGroup } from "../ui";
import { CountryFlag } from "./CountryFlag";
import { WorldMap, type HoverInfo } from "./WorldMap";

function describeMode(mode: WorldMode): string {
  if (mode === "media") {
    return `média dos quatro indicadores, cada um levado a uma escala de 0 a 100 (países com pelo menos ${MIN_FOR_AVERAGE} deles)`;
  }
  return INDICATORS[mode].description;
}

/** Brazil's value and position in the selected mode. */
function BrazilSummary({
  countries,
  brazil,
  mode,
}: {
  countries: CountryData[];
  brazil: CountryData;
  mode: WorldMode;
}) {
  const rank = rankOf(countries, "BRA", mode);
  return (
    <div>
      <div className="flex items-center gap-2 text-[13px] text-muted">
        <CountryFlag iso3="BRA" name="Brasil" size={18} />
        Brasil
      </div>
      <div className="flex items-baseline gap-2.5">
        <b className="text-[34px] leading-tight font-bold tracking-[-0.02em] text-world tabular-nums">
          {displayValue(brazil, mode)}
        </b>
        {rank && (
          <span className="text-[13px] leading-tight">
            {rank.position}º de {rank.total}
            <small className="block text-[11.5px] text-muted">países com dado</small>
          </span>
        )}
      </div>
      <Hint className="mt-1.5 mb-0">{describeMode(mode)}</Hint>
    </div>
  );
}

/** Brazil next to selected countries, sorted by the selected mode ("—" = no data). */
function PeerBars({ byIso, mode, domain }: { byIso: Map<string, CountryData>; mode: WorldMode; domain: Domain }) {
  const rows = PEERS.flatMap((iso3) => {
    const c = byIso.get(iso3);
    return c ? [{ c, score: scoreOf(c, mode) }] : [];
  }).sort((a, b) => (b.score ?? -1) - (a.score ?? -1));

  return (
    <>
      <h3 className="mb-2.5 text-[13px] font-medium text-muted">Ao lado de outros países</h3>
      <div className="grid gap-x-8 gap-y-1.5 lg:grid-flow-col lg:grid-cols-2 lg:grid-rows-8">
        {rows.map(({ c, score }) => {
          const isBrazil = c.iso3 === "BRA";
          return (
            <div key={c.iso3} className="grid grid-cols-[128px_1fr_64px] items-center gap-2 text-[12.5px]">
              <span
                className={cn("flex min-w-0 items-center gap-2", isBrazil ? "font-semibold text-ink" : "text-soft")}
              >
                <CountryFlag iso3={c.iso3} name={c.nome} size={16} />
                <span className="truncate">{c.nome}</span>
              </span>
              <span className="h-2 overflow-hidden rounded-[3px] bg-track">
                <i
                  className={cn("block h-full", isBrazil && "outline outline-1 outline-white")}
                  style={{ width: `${score ?? 0}%`, background: worldShade(score, domain) }}
                />
              </span>
              <span className={cn("text-right tabular-nums", isBrazil ? "font-semibold text-ink" : "text-muted")}>
                {score == null ? "—" : displayValue(c, mode)}
              </span>
            </div>
          );
        })}
      </div>
    </>
  );
}

/** Floating card with every indicator of the hovered country. */
function CountryTooltip({
  info,
  country,
  countries,
  mode,
}: {
  info: NonNullable<HoverInfo>;
  country: CountryData;
  countries: CountryData[];
  mode: WorldMode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: info.x + 16, top: info.y + 16 });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let left = info.x + 16;
    let top = info.y + 16;
    if (left + el.offsetWidth > window.innerWidth - 8) left = info.x - el.offsetWidth - 16;
    if (top + el.offsetHeight > window.innerHeight - 8) top = window.innerHeight - el.offsetHeight - 8;
    setPos({ left: Math.max(8, left), top: Math.max(8, top) });
  }, [info]);

  const rank = rankOf(countries, country.iso3, mode);
  const year = (k: "esg" | "agua") => {
    const y = country[k === "esg" ? "esgAno" : "aguaAno"];
    return y && y < 2024 ? ` (${y})` : "";
  };

  return (
    <div
      ref={ref}
      role="tooltip"
      style={pos}
      className="pointer-events-none fixed z-20 w-[250px] rounded-xl border border-[#303036] bg-[#161618] p-3 shadow-[0_12px_32px_rgb(0_0_0/0.5)]"
    >
      <div className="flex items-center gap-2.5">
        <CountryFlag iso3={country.iso3} name={country.nome} size={30} />
        <div>
          <b className="block text-[15px] leading-tight">{country.nome}</b>
          {rank && (
            <small className="text-muted tabular-nums">
              {rank.position}º de {rank.total} em{" "}
              {mode === "media" ? "média geral" : INDICATORS[mode].label.toLowerCase()}
            </small>
          )}
        </div>
      </div>
      <div className="mt-2.5 grid gap-1 text-[12.5px]">
        {INDICATOR_KEYS.map((k) => (
          <div key={k} className={cn("flex justify-between gap-2", k === mode && "font-semibold text-ink")}>
            <span className={k === mode ? "" : "text-muted"}>{INDICATORS[k].label}</span>
            <span className="tabular-nums">
              {INDICATORS[k].format(country[k])}
              {(k === "esg" || k === "agua") && country[k] != null && year(k)}
            </span>
          </div>
        ))}
        <div
          className={cn(
            "mt-1 flex justify-between gap-2 border-t border-line pt-1.5",
            mode === "media" && "font-semibold text-ink",
          )}
        >
          <span className={mode === "media" ? "" : "text-muted"}>Média (0–100)</span>
          <span className="tabular-nums">{displayValue(country, "media")}</span>
        </div>
      </div>
    </div>
  );
}

/** Interactive part of the world section: indicator switch, map, Brazil's position and peers. */
export function WorldComparison({ countries }: { countries: CountryData[] }) {
  const [mode, setMode] = useState<WorldMode>("media");
  const [hover, setHover] = useState<HoverInfo>(null);
  const byIso = useMemo(() => new Map(countries.map((c) => [c.iso3, c])), [countries]);
  const brazil = byIso.get("BRA")!;
  const hoveredCountry = hover ? byIso.get(hover.iso3) : undefined;
  const domain = useMemo(() => scoreDomain(countries, mode), [countries, mode]);

  return (
    <>
      <div className="mt-6 mb-3">
        <ToggleGroup label="Indicador" options={WORLD_MODES} value={mode} onChange={setMode} />
      </div>

      <div className={cn(cardClass, "p-3 sm:p-4")}>
        <WorldMap byIso={byIso} mode={mode} domain={domain} hovered={hover?.iso3 ?? null} onHover={setHover} />
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-[300px_minmax(0,1fr)]">
        <div className={cardClass + " p-4"}>
          <CardTitle>{mode === "media" ? "Média geral" : INDICATORS[mode].label}</CardTitle>
          <BrazilSummary countries={countries} brazil={brazil} mode={mode} />
        </div>
        <div className={cardClass + " p-4"}>
          <PeerBars byIso={byIso} mode={mode} domain={domain} />
        </div>
      </div>

      {hover && hoveredCountry && (
        <CountryTooltip info={hover} country={hoveredCountry} countries={countries} mode={mode} />
      )}
    </>
  );
}
