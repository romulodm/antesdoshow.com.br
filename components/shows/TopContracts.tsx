"use client";

import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { STATE_NAME, UF_BY_CODE, stateDe } from "@/lib/constants";
import { fmt } from "@/lib/format";
import { useStateContracts, useTopContracts, type ShowContract } from "@/lib/shows";
import { brl, brlShort } from "@/lib/showsFormat";
import { useScenario } from "../ScenarioContext";
import { cardClass } from "../ui";
import type { YearPick } from "./useShowsTotals";

const TOP = 100;

const ufOf = (ibge: number) => UF_BY_CODE[Math.floor(ibge / 1e5)];

/** A small on/off switch. */
function Switch({ on, onChange, label }: { on: boolean; onChange: (on: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="mt-2.5 flex w-full items-center gap-2.5 text-left text-[12.5px] text-soft hover:text-ink"
    >
      <span
        aria-hidden="true"
        className={cn(
          "relative h-[18px] w-8 shrink-0 rounded-full border transition-colors",
          on ? "border-shows bg-shows/30" : "border-line-strong bg-track",
        )}
      >
        <span
          className={cn(
            "absolute top-[2px] size-3 rounded-full transition-[left,background-color]",
            on ? "left-[15px] bg-shows" : "left-[2px] bg-muted",
          )}
        />
      </span>
      {label}
    </button>
  );
}

/**
 * The most expensive contracts of the country, or of the open state, in the picked period. Suspicious
 * values (above R$ 3 million) only appear when the switch is on, dimmed and never in the sum, otherwise
 * typos would fill the top. A row opens its city.
 */
export function TopContracts({
  year,
  yearLabel,
  focusUf,
  selectedCity,
  onCity,
  showSuspicious,
  onShowSuspicious,
  className,
}: {
  year: YearPick;
  yearLabel: string;
  focusUf: string | null;
  selectedCity: number | null;
  onCity: (ibge: number, uf: string) => void;
  /** Also list contracts above the suspicious limit (dimmed, out of the sum). */
  showSuspicious: boolean;
  onShowSuspicious: (on: boolean) => void;
  className?: string;
}) {
  const { byId } = useScenario();
  const national = useTopContracts();
  const stateRows = useStateContracts(focusUf);

  const list: ShowContract[] | null = useMemo(() => {
    const inYear = (c: ShowContract) => year === "todos" || c.ano === year;
    let rows: ShowContract[];
    if (focusUf) {
      if (!stateRows) return null;
      rows = stateRows.filter((c) => inYear(c) && (showSuspicious || !c.suspeito));
    } else {
      if (!national) return null;
      rows = [...(national.anos[String(year)] ?? []), ...(showSuspicious ? national.suspeitos.filter(inYear) : [])];
    }
    return rows.sort((a, b) => b.valor - a.valor).slice(0, TOP);
  }, [focusUf, stateRows, national, year, showSuspicious]);

  // While another state's contracts load, keep showing the last list (dimmed) instead of a short
  // "Carregando…", so the card doesn't shrink and grow back.
  const [last, setLast] = useState<ShowContract[] | null>(null);
  const place = focusUf ? STATE_NAME[focusUf] : "Brasil";
  const sum = list?.reduce((s, c) => s + (c.suspeito ? 0 : c.valor), 0) ?? 0;
  const suspiciousShown = list?.filter((c) => c.suspeito).length ?? 0;
  useEffect(() => {
    if (list) setLast(list);
  }, [list]);
  const loading = list == null;
  const shown = list ?? last;

  return (
    <section
      aria-labelledby="h-top-shows"
      className={cn(cardClass, "flex min-h-0 flex-col gap-3 overflow-hidden p-0", className)}
    >
      <header className="border-b border-line px-4 pt-4 pb-3">
        <h3 id="h-top-shows" className="m-0 text-[15px] font-semibold">
          Os {TOP} contratos mais caros
        </h3>
        <small className="text-[12.5px] text-muted">
          {place} · {yearLabel}
          {loading && " · carregando…"}
          {list && list.length > 0 && <> · somam {brlShort(sum)}</>}
          {suspiciousShown > 0 && <> sem os {fmt(suspiciousShown)} suspeitos</>}
        </small>
        <Switch on={showSuspicious} onChange={onShowSuspicious} label="Mostrar possíveis erros de digitação" />
      </header>

      {shown == null ? (
        <p className="m-0 px-4 pb-4 text-[13px] text-muted">Carregando…</p>
      ) : shown.length === 0 ? (
        <p className="m-0 px-4 pb-4 text-[13px] text-muted">
          Nenhum contrato {focusUf ? `${stateDe(focusUf)} ` : ""}em {yearLabel}.
        </p>
      ) : (
        <ol
          aria-busy={loading}
          className={cn(
            "m-0 grid min-h-0 flex-1 list-none grid-cols-[minmax(0,1fr)] content-start gap-0.5 overflow-y-auto px-2 pb-3 transition-opacity",
            loading && "pointer-events-none opacity-40",
          )}
        >
          {shown.map((c, i) => {
            const uf = ufOf(c.ibge);
            const city = byId.get(c.ibge);
            return (
              <li key={`${c.link}-${i}`} className={cn("relative", c.suspeito && "opacity-55")}>
                <button
                  type="button"
                  onClick={() => onCity(c.ibge, uf)}
                  className={cn(
                    "grid w-full grid-cols-[26px_minmax(0,1fr)] gap-x-1.5 rounded-lg px-2 py-2 pr-9 text-left hover:bg-hover",
                    selectedCity === c.ibge && "bg-hover",
                  )}
                >
                  <span className="pt-px text-[11px] text-muted tabular-nums">{i + 1}</span>
                  <span className="min-w-0">
                    <span className="flex items-baseline justify-between gap-2">
                      <b className={cn("text-[13.5px] tabular-nums", c.suspeito ? "text-soft" : "text-shows")}>
                        {brl(c.valor)}
                      </b>
                      <small className="shrink-0 text-[11px] text-muted tabular-nums">{c.ano}</small>
                    </span>
                    {c.suspeito && (
                      <span className="block text-[11px] text-shows">Possível erro de digitação · fora da soma</span>
                    )}
                    <span className="block truncate text-[12.5px] font-medium">
                      {city?.nome ?? "Município"} · {uf}
                      {city?.pop != null && <span className="font-normal text-muted"> · {fmt(city.pop)} hab.</span>}
                    </span>
                    <span className="mt-0.5 line-clamp-2 text-[12px] leading-[1.4] break-words text-soft">
                      {c.objeto || "Sem descrição"}
                    </span>
                  </span>
                </button>
                {c.link && (
                  <a
                    href={c.link}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Ver o contrato no PNCP (${brl(c.valor)}, ${city?.nome ?? uf})`}
                    title="Ver no PNCP"
                    className="absolute top-2 right-2 grid size-6 place-items-center rounded-md text-[13px] text-muted hover:bg-panel hover:text-ink"
                  >
                    ↗
                  </a>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
