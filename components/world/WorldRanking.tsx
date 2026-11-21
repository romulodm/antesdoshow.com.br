"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { domainPosition, worldShade, type Domain } from "@/lib/colors";
import {
  COMPARISON_PEERS,
  displayValue,
  formatScore,
  INDICATORS,
  rankCountries,
  type RankedCountry,
  type WorldMode,
} from "@/lib/world";
import type { CountryData } from "@/lib/world";
import { Dialog } from "../Dialog";
import { CountryFlag } from "./CountryFlag";

const TOP = 10;
const BOTTOM = 3;
/** Countries in the right column before the last three: Brazil plus its peers. */
const MIDDLE = 7;

function modeLabel(mode: WorldMode): string {
  return mode === "media" ? "média geral" : INDICATORS[mode].label.toLowerCase();
}

/** Position, flag and name, a bar in the map's color and the value. Brazil is highlighted. */
function RankRow({ item, mode, domain }: { item: RankedCountry; mode: WorldMode; domain: Domain }) {
  const { country, score, position } = item;
  const isBrazil = country.iso3 === "BRA";
  return (
    <div
      data-iso={country.iso3}
      className={cn(
        "grid grid-cols-[34px_minmax(0,1.3fr)_minmax(40px,1fr)_52px] items-center gap-2 rounded-md px-1 py-[3px] text-[12.5px]",
        isBrazil && "bg-white/[0.06]",
      )}
    >
      <span className={cn("text-right tabular-nums", isBrazil ? "font-semibold text-ink" : "text-muted")}>
        {position}º
      </span>
      <span className={cn("flex min-w-0 items-center gap-2", isBrazil ? "font-semibold text-ink" : "text-soft")}>
        <CountryFlag iso3={country.iso3} name={country.nome} size={16} />
        <span className="truncate">{country.nome}</span>
      </span>
      <span className="h-2 overflow-hidden rounded-[3px] bg-track">
        <i className="block h-full" style={{ width: `${score}%`, background: worldShade(score, domain) }} />
      </span>
      <span className={cn("text-right tabular-nums", isBrazil ? "font-semibold text-ink" : "text-muted")}>
        {displayValue(country, mode)}
      </span>
    </div>
  );
}

function ColumnTitle({ children }: { children: string }) {
  return <h4 className="mb-1.5 text-[11px] font-semibold tracking-[0.06em] text-muted uppercase">{children}</h4>;
}

/**
 * Every country as a tick on one line, from the lowest to the highest score (same scale as the
 * map), with Brazil and the world median marked.
 */
function Distribution({ ranked, mode, domain }: { ranked: RankedCountry[]; mode: WorldMode; domain: Domain }) {
  const brazil = ranked.find((r) => r.country.iso3 === "BRA");
  if (!brazil) return null;

  const scores = ranked.map((r) => r.score).sort((a, b) => a - b);
  const mid = Math.floor(scores.length / 2);
  const median = scores.length % 2 ? scores[mid] : (scores[mid - 1] + scores[mid]) / 2;
  const ahead = ranked.filter((r) => r.score > brazil.score).length;
  const behind = ranked.filter((r) => r.score < brazil.score).length;
  const x = (score: number) => `${domainPosition(score, domain) * 100}%`;
  const format = (score: number) => formatScore(score, mode);

  return (
    <div className="mt-4 border-t border-line pt-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <ColumnTitle>{`Onde o Brasil está entre os ${ranked.length} países`}</ColumnTitle>
        <span className="text-[12px] text-soft">
          {ahead} à frente, {behind} atrás · {brazil.score >= median ? "acima" : "abaixo"} da mediana mundial
        </span>
      </div>
      <div className="mt-1 flex items-center gap-3 text-[11px] text-muted tabular-nums">
        <span className="w-8 text-right">{format(domain[0])}</span>
        <div className="relative mt-5 mb-4 h-5 flex-1" aria-hidden="true">
          <div className="absolute inset-x-0 top-1/2 h-px bg-line" />
          {ranked.map((r) =>
            r.country.iso3 === "BRA" ? null : (
              <i
                key={r.country.iso3}
                title={`${r.country.nome}: ${displayValue(r.country, mode)}`}
                className="absolute top-0.5 h-4 w-[3px] -translate-x-1/2 rounded-[1px] opacity-90"
                style={{ left: x(r.score), background: worldShade(r.score, domain) }}
              />
            ),
          )}
          {/* world median */}
          <span className="absolute -top-1 -bottom-1 w-px -translate-x-1/2 bg-muted" style={{ left: x(median) }} />
          <span
            className="absolute top-[calc(100%+3px)] -translate-x-1/2 whitespace-nowrap"
            style={{ left: x(median) }}
          >
            mediana {format(median)}
          </span>
          {/* Brazil */}
          <span
            className="absolute -top-1.5 -bottom-1.5 w-[3px] -translate-x-1/2 rounded-sm bg-white"
            style={{ left: x(brazil.score) }}
          />
          <span
            className="absolute bottom-[calc(100%+5px)] flex -translate-x-1/2 items-center gap-1 text-[11.5px] font-semibold whitespace-nowrap text-ink"
            style={{ left: x(brazil.score) }}
          >
            <CountryFlag iso3="BRA" name="Brasil" size={12} />
            Brasil {displayValue(brazil.country, mode)}
          </span>
        </div>
        <span className="w-8">{format(domain[1])}</span>
      </div>
    </div>
  );
}

/** Full ranking in a dialog, scrolled to Brazil when it opens. */
function FullRanking({
  open,
  onClose,
  ranked,
  mode,
  domain,
}: {
  open: boolean;
  onClose: () => void;
  ranked: RankedCountry[];
  mode: WorldMode;
  domain: Domain;
}) {
  useEffect(() => {
    if (!open) return;
    // Wait a frame for the dialog to render, then scroll its list (not the page) to Brazil.
    const id = requestAnimationFrame(() => {
      const row = document.querySelector<HTMLElement>('[role="dialog"] [data-iso="BRA"]');
      const list = row?.closest<HTMLElement>(".overflow-auto");
      if (!row || !list) return;
      const offset = row.getBoundingClientRect().top - list.getBoundingClientRect().top;
      list.scrollTop += offset - list.clientHeight / 2 + row.offsetHeight / 2;
    });
    return () => cancelAnimationFrame(id);
  }, [open]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      titleId="h-world-ranking"
      title={`Ranking completo: ${modeLabel(mode)}`}
      description={`${ranked.length} países com dado, do melhor para o pior. Empates dividem a posição.`}
    >
      <div className="grid gap-0.5">
        {ranked.map((item) => (
          <RankRow key={item.country.iso3} item={item} mode={mode} domain={domain} />
        ))}
      </div>
    </Dialog>
  );
}

/**
 * Short ranking under the world map: the top 10 on the left; on the right Brazil and some peers,
 * then the last 3. A link opens the full ranking.
 */
export function WorldRanking({
  countries,
  mode,
  domain,
}: {
  countries: CountryData[];
  mode: WorldMode;
  domain: Domain;
}) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const ranked = useMemo(() => rankCountries(countries, mode), [countries, mode]);

  const top = ranked.slice(0, TOP);
  const bottom = ranked.slice(-BOTTOM);
  const middle = useMemo(() => {
    const excluded = new Set([...top, ...bottom].map((r) => r.country.iso3));
    const byIso = new Map(ranked.map((r) => [r.country.iso3, r]));
    const picks = ["BRA", ...COMPARISON_PEERS]
      .filter((iso3) => byIso.has(iso3) && !excluded.has(iso3))
      .slice(0, MIDDLE)
      .map((iso3) => byIso.get(iso3)!);
    return picks.sort((a, b) => a.position - b.position);
  }, [ranked, top, bottom]);

  return (
    <>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-[13px] font-medium text-muted">
          Ranking de {modeLabel(mode)}: {ranked.length} países com dado
        </h3>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="text-[12.5px] text-ink underline decoration-muted underline-offset-[3px] hover:decoration-ink"
        >
          Ver ranking completo
        </button>
      </div>

      <div className="grid gap-x-8 gap-y-4 lg:grid-cols-2">
        <div>
          <ColumnTitle>Os 10 primeiros</ColumnTitle>
          <div className="grid gap-0.5">
            {top.map((item) => (
              <RankRow key={item.country.iso3} item={item} mode={mode} domain={domain} />
            ))}
          </div>
        </div>
        <div>
          <ColumnTitle>O Brasil e vizinhos de comparação</ColumnTitle>
          <div className="grid gap-0.5">
            {middle.map((item) => (
              <RankRow key={item.country.iso3} item={item} mode={mode} domain={domain} />
            ))}
          </div>
          <div className="mt-2.5">
            <ColumnTitle>Os 3 últimos</ColumnTitle>
            <div className="grid gap-0.5">
              {bottom.map((item) => (
                <RankRow key={item.country.iso3} item={item} mode={mode} domain={domain} />
              ))}
            </div>
          </div>
        </div>
      </div>

      <Distribution ranked={ranked} mode={mode} domain={domain} />

      <FullRanking open={open} onClose={close} ranked={ranked} mode={mode} domain={domain} />
    </>
  );
}
