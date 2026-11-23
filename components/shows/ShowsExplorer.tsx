"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { STATE_NAME, UF_BY_CODE } from "@/lib/constants";
import { fmt, pct } from "@/lib/format";
import { batchFills, type MapHover } from "@/lib/mapDraw";
import { onShowsFocus, useShowsSummary } from "@/lib/shows";
import { brl, brlShort, shadeFor, SHOWS_NO_RECORD } from "@/lib/showsFormat";
import { replaceQuery } from "@/lib/url";
import { CitySearch } from "../map/CitySearch";
import { TooltipCard, TooltipHeader, usePlacement } from "../map/Tooltip";
import { MapStage, useCanvasMap, useMapGeometry, type MapFocus } from "../map/useCanvasMap";
import { useScenario } from "../ScenarioContext";
import { cardClass, ToggleGroup } from "../ui";
import { ShowsPanel } from "./ShowsPanel";
import { TopContracts } from "./TopContracts";
import { useShowsTotals, type Measure, type ShowsTotals, type YearPick } from "./useShowsTotals";

const MEASURES: { id: Measure; label: string }[] = [
  { id: "hab", label: "Por habitante" },
  { id: "total", label: "Total" },
];

/** Query key for what is open in this map: ?gasto=PE (state) or ?gasto=2611606 (city). */
const QUERY_KEY = "gasto";

const EMPTY: MapFocus = { uf: null, cityId: null, nonce: 0 };

function useShowsFocus() {
  const [focus, setFocus] = useState<MapFocus>(EMPTY);
  const hydrated = useRef(false);

  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get(QUERY_KEY)?.toUpperCase() ?? "";
    const id = Number(raw);
    const cityUf = Number.isInteger(id) && id > 0 ? UF_BY_CODE[Math.floor(id / 1e5)] : undefined;
    const shared = cityUf
      ? { uf: cityUf, cityId: id, nonce: Date.now() }
      : STATE_NAME[raw]
        ? { uf: raw, cityId: null, nonce: Date.now() }
        : null;
    if (shared) {
      setFocus(shared);
      requestAnimationFrame(() => document.getElementById("shows")?.scrollIntoView({ block: "start" }));
    }
    hydrated.current = true;
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    const p = new URLSearchParams();
    if (focus.cityId != null) p.set(QUERY_KEY, String(focus.cityId));
    else if (focus.uf) p.set(QUERY_KEY, focus.uf);
    replaceQuery([QUERY_KEY], p);
  }, [focus]);

  const selectState = useCallback((uf: string | null) => setFocus({ uf, cityId: null, nonce: Date.now() }), []);
  const selectCity = useCallback((id: number, uf: string) => setFocus({ uf, cityId: id, nonce: Date.now() }), []);
  const back = useCallback(
    () => setFocus((f) => (f.cityId != null ? { ...f, cityId: null } : { uf: null, cityId: null, nonce: Date.now() })),
    [],
  );
  return { focus, selectState, selectCity, back, clear: () => selectState(null) };
}

/* ---------- legend & tooltip ---------- */

function ShowsLegend({
  steps,
  ramp,
  measure,
  level,
}: {
  steps: number[];
  ramp: string[];
  measure: Measure;
  level: string;
}) {
  const label = (v: number) => (measure === "hab" ? brl(v) : brlShort(v));
  return (
    <div className="absolute bottom-2 left-2 grid max-w-[260px] gap-1 rounded-[10px] border border-line bg-[rgb(14_14_16/0.92)] px-[11px] py-[9px] text-xs">
      <b>
        {measure === "hab" ? "Gasto por habitante" : "Gasto total"}{" "}
        <span className="font-normal text-muted">· {level}</span>
      </b>
      <div className="mt-0.5 flex h-[9px] overflow-hidden rounded-sm">
        {ramp.map((c) => (
          <i key={c} className="flex-1" style={{ background: c }} />
        ))}
      </div>
      {steps.length > 0 && (
        <div className="flex justify-between text-[11px] text-muted tabular-nums">
          <span>até {label(steps[0])}</span>
          <span>{label(steps.at(-1)!)} ou mais</span>
        </div>
      )}
      <div className="mt-0.5 flex items-center gap-[7px] text-muted">
        <span
          className="size-[11px] shrink-0 rounded-sm border border-line-strong"
          style={{ background: SHOWS_NO_RECORD }}
        />
        sem contrato no PNCP
      </div>
    </div>
  );
}

type Tip = { target: Exclude<MapHover, null>; x: number; y: number } | null;

function ShowsTooltip({ tip, totals, yearLabel }: { tip: Tip; totals: ShowsTotals; yearLabel: string }) {
  const { byId } = useScenario();
  const { ref, style } = usePlacement(tip);
  if (!tip) return null;

  if (tip.target.kind === "state") {
    const st = totals.states.get(tip.target.uf);
    if (!st) return null;
    return (
      <TooltipCard tipRef={ref} style={style}>
        <TooltipHeader uf={st.uf} title={STATE_NAME[st.uf]} subtitle={`shows contratados em ${yearLabel}`} />
        <Lines
          rows={[
            ["Total", brlShort(st.valor)],
            ["Por habitante", brl(st.perCapita)],
            ["Contratos", fmt(st.n)],
            ["Cidades com contrato", `${fmt(st.citiesWithRecord)} de ${fmt(st.cities)}`],
          ]}
        />
        <p className="mt-2.5 mb-0 border-t border-line pt-2 text-[12px] text-muted">
          Clique para ver cidade por cidade
        </p>
      </TooltipCard>
    );
  }

  const m = byId.get(tip.target.id);
  if (!m) return null;
  const c = totals.cities.get(m.id);
  return (
    <TooltipCard tipRef={ref} style={style}>
      <TooltipHeader uf={m.uf} title={m.nome} subtitle={`${fmt(m.pop)} habitantes`} />
      {c ? (
        <Lines
          rows={[
            [`Shows em ${yearLabel}`, brlShort(c.valor)],
            ["Por habitante", brl(c.perCapita)],
            ["Contratos", fmt(c.n)],
            ["Esgoto coletado", m.esg == null ? "sem dado" : pct(m.esg)],
          ]}
        />
      ) : (
        <p className="m-0 text-[12.5px] text-muted">
          Nenhum contrato de show publicado no PNCP em {yearLabel}. Esgoto coletado:{" "}
          <b className="text-ink">{m.esg == null ? "sem dado" : pct(m.esg)}</b>.
        </p>
      )}
    </TooltipCard>
  );
}

function Lines({ rows }: { rows: [string, string][] }) {
  return (
    <div className="grid gap-1 text-[12.5px]">
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-3">
          <span className="text-muted">{k}</span>
          <b className="tabular-nums">{v}</b>
        </div>
      ))}
    </div>
  );
}

/* ---------- the explorer ---------- */

export function yearLabelOf(year: YearPick, anos: number[], partial: number | null): string {
  if (year === "todos") return `${anos[0]}–${anos.at(-1)}`;
  return year === partial ? `${year} (até agora)` : String(year);
}

export function ShowsExplorer() {
  const summary = useShowsSummary();
  const { municipalities, byId } = useScenario();
  const { focus, selectState, selectCity, back, clear } = useShowsFocus();
  const { geo, failed } = useMapGeometry();

  const [year, setYear] = useState<YearPick | null>(null);

  // "Ver no mapa de gastos com shows" in the criteria map's side panel: open the same place, all years.
  useEffect(
    () =>
      onShowsFocus(({ uf, cityId }) => {
        setYear("todos");
        if (cityId != null) selectCity(cityId, uf);
        else selectState(uf);
        document.getElementById("shows")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }),
    [selectCity, selectState],
  );
  const [measure, setMeasure] = useState<Measure>("hab");
  const [showSuspicious, setShowSuspicious] = useState(false);
  const [tip, setTip] = useState<Tip>(null);

  // Default year: the last complete one.
  const defaultYear = summary
    ? (summary.anos.filter((y) => y !== summary.ano_parcial).at(-1) ?? summary.anos.at(-1)!)
    : null;
  const picked: YearPick = year ?? defaultYear ?? "todos";
  const totals = useShowsTotals(summary, municipalities, picked, measure);

  const fills = useMemo(() => {
    if (!geo || !totals) return [];
    if (!focus.uf) {
      return batchFills(geo, (id) => {
        const st = totals.states.get(UF_BY_CODE[Math.floor(id / 1e5)]);
        return st && st.n > 0 ? shadeFor(st.value, totals.stateScale.steps, totals.stateScale.ramp) : SHOWS_NO_RECORD;
      });
    }
    return batchFills(geo, (id) => {
      const c = totals.cities.get(id);
      return c ? shadeFor(c.value, totals.cityScale.steps, totals.cityScale.ramp) : SHOWS_NO_RECORD;
    });
  }, [geo, totals, focus.uf]);

  const onHover = useCallback((target: MapHover, x: number, y: number) => setTip(target ? { target, x, y } : null), []);
  const onSelect = (target: MapHover) => {
    if (target?.kind === "city" && focus.uf) selectCity(target.id, focus.uf);
    else if (target?.kind === "state") selectState(target.uf);
    else if (focus.uf) clear();
  };
  const map = useCanvasMap({ geo, fills, focus, onHover, onSelect, onBack: back });

  if (summary === null) {
    return (
      <div className={cn(cardClass, "mt-6 text-[14px] text-muted")}>
        Os contratos ainda estão sendo coletados no PNCP. O mapa aparece aqui na próxima atualização.
      </div>
    );
  }

  const yearOptions = summary
    ? [
        ...summary.anos.map((y) => ({
          id: String(y),
          label: y === summary.ano_parcial ? `${y} (parcial)` : String(y),
        })),
        { id: "todos", label: "Todos" },
      ]
    : [];
  const yearLabel = summary ? yearLabelOf(picked, summary.anos, summary.ano_parcial) : "";
  const focusName = focus.uf ? STATE_NAME[focus.uf] : null;
  const scale = focus.uf ? totals?.cityScale : totals?.stateScale;

  return (
    // Wide screens: top contracts | map | panel. Below 2xl the list moves under the map.
    <div className="mt-6 grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_360px] 2xl:grid-cols-[340px_minmax(0,1fr)_360px]">
      <section
        aria-label="Mapa dos gastos com shows"
        className={cn(cardClass, "flex min-h-[480px] flex-col p-3 sm:min-h-[620px] 2xl:col-start-2 2xl:row-start-1")}
      >
        <div className="flex flex-wrap items-center gap-2">
          <ToggleGroup
            label="Ano"
            options={yearOptions}
            value={String(picked)}
            onChange={(id) => setYear(id === "todos" ? "todos" : Number(id))}
          />
          <div className="ml-auto">
            <ToggleGroup label="Medida" variant="boxed" options={MEASURES} value={measure} onChange={setMeasure} />
          </div>
        </div>

        <MapStage
          map={map}
          geo={geo}
          failed={failed}
          focusUf={focus.uf}
          focusName={focusName}
          onBrazil={clear}
          label={`Mapa ${focusName ? `de ${focusName}` : "do Brasil"} colorido pelo gasto das prefeituras com shows em ${yearLabel}`}
          className="mt-2.5 min-h-[400px] flex-1 sm:min-h-[500px]"
          stateDetail={(uf) => {
            const st = totals?.states.get(uf);
            if (!st || st.n === 0) return "–";
            return measure === "hab" ? brl(st.perCapita) : brlShort(st.valor);
          }}
        >
          {scale && <ShowsLegend {...scale} measure={measure} level={focus.uf ? "por cidade" : "por estado"} />}
          {!summary && (
            <p className="absolute inset-x-0 top-3 m-0 text-center text-[13px] text-muted">Carregando contratos…</p>
          )}
        </MapStage>

        <CitySearch municipalities={municipalities} onPick={(m) => selectCity(m.id, m.uf)} />
      </section>

      {summary && totals ? (
        <ShowsPanel
          className="2xl:col-start-3 2xl:row-start-1"
          summary={summary}
          totals={totals}
          focus={focus}
          year={picked}
          yearLabel={yearLabel}
          measure={measure}
          city={focus.cityId != null ? (byId.get(focus.cityId) ?? null) : null}
          onState={selectState}
          onCity={selectCity}
          onBack={back}
          showSuspicious={showSuspicious}
        />
      ) : (
        <div className={cn(cardClass, "text-muted")}>Carregando…</div>
      )}

      {summary && (
        <TopContracts
          year={picked}
          yearLabel={yearLabel}
          focusUf={focus.uf}
          selectedCity={focus.cityId}
          onCity={selectCity}
          showSuspicious={showSuspicious}
          onShowSuspicious={setShowSuspicious}
          className="max-h-[560px] xl:col-span-2 2xl:col-span-1 2xl:col-start-1 2xl:row-start-1 2xl:max-h-[calc(100vh-40px)]"
        />
      )}

      {summary && totals && <ShowsTooltip tip={tip} totals={totals} yearLabel={yearLabel} />}
    </div>
  );
}
