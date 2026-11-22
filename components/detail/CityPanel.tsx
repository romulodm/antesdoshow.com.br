"use client";

import { cn } from "@/lib/cn";
import { useMemo } from "react";
import { stateDe } from "@/lib/constants";
import { formatThreshold, type ThresholdKey } from "@/lib/criteria";
import { fmt, habitantes, pct } from "@/lib/format";
import { byPopulation, type Municipality } from "@/lib/municipality";
import { allMetBy, MARCO_LEGAL_YEAR, project, useTrends, type Projection } from "@/lib/projection";
import { weightedMean } from "@/lib/stats";
import { useScenario } from "../ScenarioContext";
import { BackButton, IconButton, pillClass } from "../ui";
import { useView } from "../ViewContext";
import { ProjectionCharts } from "./ProjectionCharts";
import { formatIndicator, IndicatorRow, INDICATORS, MeterBar, PanelSection, PanelTitle, stateName } from "./shared";

/** Side panel for an open city: verdict, each criterion against the state average. */
export function CityPanel({ id, uf }: { id: number; uf: string }) {
  const { municipalities, byId, applied } = useScenario();
  const { selectState, clearFocus } = useView();
  const m = byId.get(id);

  // Rank by population inside the state and the state averages, for comparison.
  const context = useMemo(() => {
    const cities = municipalities.filter((x) => x.uf === uf).sort(byPopulation);
    const stateAverage = Object.fromEntries(INDICATORS.map((ind) => [ind.key, weightedMean(cities, ind.value)]));
    return {
      rank: cities.findIndex((x) => x.id === id) + 1,
      count: cities.length,
      stateAverage: stateAverage as Record<ThresholdKey, number | null>,
    };
  }, [municipalities, uf, id]);

  const trends = useTrends();

  if (!m) return null;

  const projections = trends
    ? (Object.fromEntries(
        INDICATORS.map((ind) => [ind.key, project(ind.key, ind.value(m), applied[ind.key].min, m, trends)]),
      ) as Record<ThresholdKey, Projection>)
    : null;
  const outlook = projections && !m.pass ? <Outlook m={m} projections={projections} /> : null;

  const verdict = m.pass
    ? `cumpre ${m.total === 1 ? "o critério" : `os ${m.total} critérios`} do cenário`
    : `por ${m.missing.join(", ")}`;

  return (
    <>
      <div className="mb-2 flex items-center justify-between">
        <BackButton onClick={() => selectState(uf)}>‹ {stateName(uf)}</BackButton>
        <IconButton aria-label="Fechar e voltar ao Brasil" onClick={clearFocus}>
          ✕
        </IconButton>
      </div>

      <PanelTitle
        uf={uf}
        title={m.nome}
        subtitle={`${uf} · ${habitantes(m.pop ?? 0)} · ${context.rank}ª maior de ${fmt(context.count)}`}
      />

      <div className="-mx-1.5 flex-1 overflow-auto px-1.5">
        <div className={cn("mt-3.5 grid gap-0.5 rounded-[10px] p-3", m.pass ? "bg-yes/15" : "bg-no/15")}>
          <b className={cn("text-base", m.pass ? "text-yes" : "text-no")}>{m.pass ? "Pode pagar show" : "Barrada"}</b>
          <span className="text-[12.5px] text-[#d0d0cd]">{verdict}</span>
          {outlook}
        </div>

        <PanelSection title="Critérios">
          {INDICATORS.map((ind) => {
            const target = applied[ind.key];
            const meets = ind.meets(m);
            const shown = ind.key === "esg" && m.esg == null ? "sem dado" : formatIndicator(ind.key, ind.value(m));
            return (
              <IndicatorRow
                key={ind.key}
                off={!target.on}
                label={
                  <>
                    {ind.label}{" "}
                    <em className="ml-1 text-[11.5px] text-muted not-italic">
                      meta {formatThreshold(ind.key, target.min)}
                    </em>
                  </>
                }
                value={shown}
                valueClass={target.on ? (meets ? "text-yes" : "text-no") : undefined}
              >
                <MeterBar value={ind.value(m)} min={target.min} scale={ind.scale} meets={meets} on={target.on} />
                <small className="text-[11.5px] text-muted tabular-nums">
                  média {stateDe(uf)}: {formatIndicator(ind.key, context.stateAverage[ind.key])}
                  {((ind.key === "esg" && m.esgCenso) || (ind.key === "agua" && m.aguaCenso)) &&
                    " · Censo 2022 (sem dado no SINISA)"}
                  {!target.on && " · critério desligado"}
                </small>
                {projections && target.on && (
                  <ProjectionLine indicator={ind.key} projection={projections[ind.key]} target={target.min} />
                )}
              </IndicatorRow>
            );
          })}

          <IndicatorRow
            off={!applied.fav.on}
            label={
              <>
                Favelas <em className="ml-1 text-[11.5px] text-muted not-italic">máx. 5%</em>
              </>
            }
            value={pct(m.fav)}
            valueClass={applied.fav.on ? (m.okFav ? "text-yes" : "text-no") : undefined}
          >
            <small className="text-[11.5px] text-muted">
              {m.nfcu === 0
                ? "nenhuma favela mapeada pelo IBGE"
                : `${fmt(m.nfcu)} favela${m.nfcu > 1 ? "s" : ""} mapeada${m.nfcu > 1 ? "s" : ""} pelo IBGE (Censo 2022)`}
            </small>
          </IndicatorRow>
        </PanelSection>

        {projections && trends && (
          <PanelSection title="Previsão no ritmo atual">
            <ProjectionCharts m={m} projections={projections} trends={trends} />
          </PanelSection>
        )}

        <button
          type="button"
          onClick={() => selectState(uf)}
          className={pillClass("md", "mt-1.5 mb-1 w-full justify-center py-[9px]")}
        >
          Ver o estado {stateDe(uf)}
        </button>
      </div>
    </>
  );
}

const LOCALE = "pt-BR";

/** Signed pace: "+0,4 p.p. por ano", "−0,02 por ano" (Ideb). */
function formatPace(key: ThresholdKey, slope: number): string {
  const digits = key === "ideb" ? 2 : 1;
  const abs = Math.abs(slope).toLocaleString(LOCALE, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const sign = slope > 0 ? "+" : slope < 0 ? "−" : "";
  return `${sign}${abs}${key === "ideb" ? "" : " p.p."} por ano`;
}

/** One line under a criterion: when it gets to the target at its recent pace. */
function ProjectionLine({
  indicator,
  projection: p,
  target,
}: {
  indicator: ThresholdKey;
  projection: Projection;
  target: number;
}) {
  const goal = formatThreshold(indicator, target);
  let text: React.ReactNode = null;
  switch (p.kind) {
    case "noData":
      return null;
    case "noSeries":
      text = "Sem série histórica para estimar quando chega à meta.";
      break;
    case "meets":
      // Only worth a line when it is clearly slipping back.
      if (p.slope == null || p.slope > (indicator === "ideb" ? -0.03 : -0.3)) return null;
      text = (
        <>
          Em queda no período {p.period}: {formatPace(indicator, p.slope)}.
        </>
      );
      break;
    case "never":
      text = (
        <>
          No ritmo de {p.period} ({formatPace(indicator, p.slope)}),{" "}
          <b className="font-semibold text-ink">não chega a {goal}</b>.
        </>
      );
      break;
    case "year": {
      const marco =
        indicator === "esg" && target === 90
          ? p.year <= MARCO_LEGAL_YEAR
            ? `, dentro do prazo do Marco Legal (${MARCO_LEGAL_YEAR})`
            : `, depois do prazo do Marco Legal (${MARCO_LEGAL_YEAR})`
          : "";
      text = (
        <>
          No ritmo de {p.period} ({formatPace(indicator, p.slope)}), chega a {goal} em{" "}
          <b className="font-semibold text-ink">{p.year}</b>
          {marco}.{p.year <= p.lastData + 1 && ` Último dado: ${p.lastData}.`}
        </>
      );
      break;
    }
  }
  return (
    <small className="flex gap-1.5 text-[11.5px] leading-[1.4] text-muted">
      <span aria-hidden="true">→</span>
      <span>{text}</span>
    </small>
  );
}

/** Verdict box line: when the city would meet every enabled criterion at the current pace. */
function Outlook({ m, projections }: { m: Municipality; projections: Record<ThresholdKey, Projection> }) {
  const { applied } = useScenario();
  const enabled = INDICATORS.filter((ind) => applied[ind.key].on).map((ind) => projections[ind.key]);
  const failsFavelas = applied.fav.on && !m.okFav;
  const year = allMetBy(enabled, failsFavelas);
  return (
    <span className="mt-1.5 border-t border-white/10 pt-1.5 text-[12px] text-[#d0d0cd]">
      {failsFavelas ? (
        "Favelas só têm o dado do Censo 2022, então não dá para estimar quando cumpriria tudo."
      ) : year ? (
        <>
          No ritmo atual, cumpriria tudo em <b className="text-ink">{year}</b>.
        </>
      ) : (
        "No ritmo atual, não chega a cumprir tudo."
      )}
    </span>
  );
}
