"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import {
  displayValue,
  INDICATOR_KEYS,
  INDICATORS,
  MIN_FOR_AVERAGE,
  rankOf,
  scoreDomain,
  scoreOf,
  WORLD_MODES,
  type CountryData,
  type WorldMode,
} from "@/lib/world";
import { cardClass, CardTitle, Hint, IconButton, ToggleGroup } from "../ui";
import { CountryFlag } from "./CountryFlag";
import { WorldMap, type HoverInfo } from "./WorldMap";
import { WorldRanking } from "./WorldRanking";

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
  onModeChange,
}: {
  countries: CountryData[];
  brazil: CountryData;
  mode: WorldMode;
  onModeChange: (mode: WorldMode) => void;
}) {
  const rank = rankOf(countries, "BRA", mode);
  return (
    <div className="flex h-full flex-col">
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

      {/* Brazil in every indicator; a click switches the map to it. */}
      <div className="mt-4 border-t border-line pt-3">
        <h4 className="mb-2 text-[11px] font-semibold tracking-[0.06em] text-muted uppercase">
          O Brasil em cada indicador
        </h4>
        <div className="grid gap-1">
          {WORLD_MODES.map(({ id, label }) => {
            const r = rankOf(countries, "BRA", id);
            const score = scoreOf(brazil, id);
            const active = id === mode;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onModeChange(id)}
                aria-pressed={active}
                className={cn(
                  "grid grid-cols-[72px_1fr_auto] items-center gap-2 rounded-md px-1.5 py-1.5 text-left text-[12.5px] hover:bg-hover",
                  active && "bg-white/[0.06]",
                )}
              >
                <span className={active ? "font-semibold text-ink" : "text-soft"}>{label}</span>
                <span className="h-1.5 overflow-hidden rounded-[3px] bg-track">
                  <i className="block h-full bg-world" style={{ width: `${score ?? 0}%` }} />
                </span>
                <span className="text-right text-muted tabular-nums">
                  <b className={cn("font-semibold", active ? "text-ink" : "text-soft")}>{displayValue(brazil, id)}</b>
                  {r && ` · ${r.position}º`}
                </span>
              </button>
            );
          })}
        </div>
        <Hint className="mt-2 mb-0">Posição entre os países com dado. A barra mostra a escala de 0 a 100.</Hint>
      </div>
    </div>
  );
}

/** Flag, name, rank and every indicator of one country. */
function CountryInfo({
  country,
  countries,
  mode,
}: {
  country: CountryData;
  countries: CountryData[];
  mode: WorldMode;
}) {
  const rank = rankOf(countries, country.iso3, mode);
  const year = (k: "esg" | "agua") => {
    const y = country[k === "esg" ? "esgAno" : "aguaAno"];
    return y && y < 2024 ? ` (${y})` : "";
  };
  return (
    <>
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
    </>
  );
}

/** Floating card that follows the mouse over the map. */
function CountryTooltip({ info, children }: { info: NonNullable<HoverInfo>; children: React.ReactNode }) {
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

  return (
    <div
      ref={ref}
      role="tooltip"
      style={pos}
      className="pointer-events-none fixed z-20 w-[250px] rounded-xl border border-[#303036] bg-[#161618] p-3 shadow-[0_12px_32px_rgb(0_0_0/0.5)]"
    >
      {children}
    </div>
  );
}

/** Interactive part of the world section: indicator switch, map, Brazil's position and peers. */
export function WorldComparison({ countries }: { countries: CountryData[] }) {
  const [mode, setMode] = useState<WorldMode>("media");
  const [hover, setHover] = useState<HoverInfo>(null);
  const [selected, setSelected] = useState<string | null>(null);
  // The country picked before the current one, shown on the right for a three-way comparison.
  const [previous, setPrevious] = useState<string | null>(null);
  const byIso = useMemo(() => new Map(countries.map((c) => [c.iso3, c])), [countries]);
  const brazil = byIso.get("BRA")!;
  const hoveredCountry = hover ? byIso.get(hover.iso3) : undefined;
  const selectedCountry = selected ? byIso.get(selected) : undefined;
  const previousCountry = previous && previous !== selected && previous !== "BRA" ? byIso.get(previous) : undefined;

  const select = (iso3: string | null) => {
    if (selected && selected !== iso3 && selected !== "BRA") setPrevious(selected);
    setSelected(iso3);
  };
  const closeAll = () => {
    setSelected(null);
    setPrevious(null);
  };

  // Picked country · Brazil · the one picked before it.
  const cards: { country: CountryData; role: string; onClose?: () => void }[] = selectedCountry
    ? [
        { country: selectedCountry, role: "Selecionado", onClose: closeAll },
        ...(selected !== "BRA" ? [{ country: brazil, role: "Brasil, para comparar" }] : []),
        ...(previousCountry ? [{ country: previousCountry, role: "Anterior", onClose: () => setPrevious(null) }] : []),
      ]
    : [];
  const domain = useMemo(() => scoreDomain(countries, mode), [countries, mode]);

  return (
    <>
      <div className="mt-6 mb-3">
        <ToggleGroup label="Indicador" options={WORLD_MODES} value={mode} onChange={setMode} />
      </div>

      <div className={cn(cardClass, "p-3 sm:p-4")}>
        <WorldMap
          byIso={byIso}
          mode={mode}
          domain={domain}
          hovered={hover?.iso3 ?? null}
          onHover={setHover}
          selected={selected}
          onSelect={select}
        />
        {/* The picked country stays open here (on phones this is the only way to read a country), next to
            Brazil and to the country picked before it. */}
        {cards.length > 0 && (
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map(({ country, role, onClose }) => (
              <div
                key={role}
                className={cn(
                  "relative rounded-xl border bg-raised p-3",
                  country.iso3 === "BRA" ? "border-world/50" : "border-line-strong",
                )}
              >
                <small
                  className={cn(
                    "mb-2 block text-[10.5px] font-semibold tracking-[0.08em] uppercase",
                    country.iso3 === "BRA" ? "text-world" : "text-muted",
                  )}
                >
                  {role}
                </small>
                {onClose && (
                  <IconButton
                    aria-label={role === "Anterior" ? `Tirar ${country.nome} da comparação` : "Fechar"}
                    className="absolute top-2 right-2"
                    onClick={onClose}
                  >
                    ✕
                  </IconButton>
                )}
                <CountryInfo country={country} countries={countries} mode={mode} />
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-[300px_minmax(0,1fr)]">
        <div className={cardClass + " p-4"}>
          <CardTitle>{mode === "media" ? "Média geral" : INDICATORS[mode].label}</CardTitle>
          <BrazilSummary countries={countries} brazil={brazil} mode={mode} onModeChange={setMode} />
        </div>
        <div className={cardClass + " p-4"}>
          <WorldRanking countries={countries} mode={mode} domain={domain} />
        </div>
      </div>

      {hover && hoveredCountry && hover.iso3 !== selected && (
        <CountryTooltip info={hover}>
          <CountryInfo country={hoveredCountry} countries={countries} mode={mode} />
        </CountryTooltip>
      )}
    </>
  );
}
