"use client";

import { cn } from "@/lib/cn";
import { useMemo } from "react";
import { UFS_BY_NAME } from "@/lib/constants";
import { formatThreshold } from "@/lib/criteria";
import { dec1, fmt, habitantes, pct } from "@/lib/format";
import { byPopulation, populationOf } from "@/lib/municipality";
import { weightedMean } from "@/lib/stats";
import { countByMet, MetDistribution } from "../MetDistribution";
import { useScenario } from "../ScenarioContext";
import { BackButton, Hint, IconButton } from "../ui";
import { useView } from "../ViewContext";
import { ShowsSpending } from "./ShowsSpending";
import {
  CityLinks,
  formatIndicator,
  IndicatorRow,
  INDICATORS,
  MeterBar,
  PanelSection,
  PanelTitle,
  PassChip,
  stateName,
} from "./shared";

// A state can have hundreds of passing cities in lenient scenarios.
const MAX_PASSING_LISTED = 40;

/** Neighbors in alphabetical order of state name, wrapping around. */
function neighbors(uf: string): [string, string] {
  const i = UFS_BY_NAME.indexOf(uf);
  const n = UFS_BY_NAME.length;
  return [UFS_BY_NAME[(i - 1 + n) % n], UFS_BY_NAME[(i + 1) % n]];
}

/** Side panel for an open state: share that passes, averages, largest cities and who passes. */
export function StatePanel({ uf }: { uf: string }) {
  const { municipalities, applied } = useScenario();
  const { selectState, selectCity, clearFocus } = useView();

  const state = useMemo(() => {
    const cities = municipalities.filter((m) => m.uf === uf).sort(byPopulation);
    const passing = cities.filter((m) => m.pass);
    const closest = [...cities].sort((a, b) => b.met - a.met || byPopulation(a, b)).slice(0, 3);
    return { cities, passing, closest, pop: populationOf(cities), popPassing: populationOf(passing) };
  }, [municipalities, uf]);

  const [prev, next] = neighbors(uf);
  const share = state.cities.length ? (state.passing.length / state.cities.length) * 100 : 0;
  const openCity = (id: number) => selectCity(id, uf);

  return (
    <>
      <div className="mb-2 flex items-center justify-between">
        <BackButton onClick={clearFocus}>‹ Brasil</BackButton>
        <div className="flex gap-0.5">
          <IconButton aria-label={`Estado anterior: ${stateName(prev)}`} onClick={() => selectState(prev)}>
            ‹
          </IconButton>
          <IconButton aria-label={`Próximo estado: ${stateName(next)}`} onClick={() => selectState(next)}>
            ›
          </IconButton>
          <IconButton aria-label="Fechar e voltar ao Brasil" onClick={clearFocus}>
            ✕
          </IconButton>
        </div>
      </div>

      <PanelTitle
        uf={uf}
        title={stateName(uf)}
        subtitle={`${uf} · ${habitantes(state.pop)} · ${fmt(state.cities.length)} municípios`}
      />

      <div className="-mx-1.5 flex-1 overflow-auto px-1.5">
        {/* Share of cities that pass */}
        <div className="border-b border-line py-3.5">
          <div className="mb-2.5 flex items-center gap-2.5">
            <b className={cn("text-[22px] font-bold tabular-nums", state.passing.length ? "text-yes" : "text-no")}>
              {pct(share)}
            </b>
            <span className="text-[13px] leading-[1.3]">
              das cidades podem pagar show
              <small className="block text-[11.5px] text-muted tabular-nums">
                {fmt(state.passing.length)} de {fmt(state.cities.length)}
                {state.passing.length > 0 && ` · ${pct((state.popPassing / state.pop) * 100)} da população`}
              </small>
            </span>
          </div>
          <div className="h-[7px] overflow-hidden rounded bg-no/25">
            <i className="block h-full min-w-0.5 bg-yes" style={{ width: `${share}%` }} />
          </div>
        </div>

        <PanelSection title="Cidades por número de critérios cumpridos">
          <MetDistribution counts={countByMet(state.cities)} barHeight={44} />
        </PanelSection>

        <PanelSection title="No estado">
          <Hint className="-mt-1.5 mb-0">Média ponderada pela população · cidades que cumprem cada meta</Hint>
          {INDICATORS.map((ind) => {
            const avg = weightedMean(state.cities, ind.value);
            const target = applied[ind.key];
            const meeting = state.cities.filter(ind.meets).length;
            return (
              <IndicatorRow key={ind.key} label={ind.label} value={formatIndicator(ind.key, avg)} off={!target.on}>
                <MeterBar
                  value={avg}
                  min={target.min}
                  scale={ind.scale}
                  meets={avg != null && avg >= target.min}
                  on={target.on}
                />
                <small className="text-[11.5px] text-muted tabular-nums">
                  {fmt(meeting)} de {fmt(state.cities.length)} cidades chegam a {formatThreshold(ind.key, target.min)}
                  {!target.on && " · critério desligado"}
                </small>
              </IndicatorRow>
            );
          })}
        </PanelSection>

        <ShowsSpending uf={uf} />

        <PanelSection title="As 3 maiores cidades">
          <div className="grid gap-1.5">
            {state.cities.slice(0, 3).map((m, i) => (
              <button
                type="button"
                key={m.id}
                onClick={() => openCity(m.id)}
                className="grid w-full grid-cols-[22px_1fr_auto] items-center gap-2.5 rounded-[10px] border border-line bg-[#18181b] p-2.5 text-left text-ink hover:border-line-strong hover:bg-raised"
              >
                <span className="text-center font-display text-xl text-muted tabular-nums">{i + 1}</span>
                <span>
                  <b className="block text-sm font-semibold">{m.nome}</b>
                  <small className="text-[11.5px] text-muted tabular-nums">
                    {habitantes(m.pop ?? 0)} · esgoto {pct(m.esg ?? 0, 0)} · Ideb {dec1(m.ideb)}
                  </small>
                </span>
                <PassChip m={m} />
              </button>
            ))}
          </div>
        </PanelSection>

        {state.passing.length > 0 ? (
          <PanelSection
            title={
              <>
                Cidades que passam <span className="ml-1 tabular-nums">{fmt(state.passing.length)}</span>
              </>
            }
          >
            <CityLinks
              items={state.passing.slice(0, MAX_PASSING_LISTED).map((m) => ({ m, detail: `${fmt(m.pop)} hab.` }))}
              onPick={(m) => openCity(m.id)}
            />
            {state.passing.length > MAX_PASSING_LISTED && (
              <Hint>e mais {fmt(state.passing.length - MAX_PASSING_LISTED)}</Hint>
            )}
          </PanelSection>
        ) : (
          <PanelSection title="Nenhuma cidade passa">
            <Hint className="-mt-1.5 mb-0">As que chegam mais perto:</Hint>
            <CityLinks
              items={state.closest.map((m) => ({ m, detail: `falta: ${m.missing.join(", ")}` }))}
              onPick={(m) => openCity(m.id)}
            />
          </PanelSection>
        )}
      </div>
    </>
  );
}
