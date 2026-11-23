"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { STATE_NAME, stateDe } from "@/lib/constants";
import { fmt, pct } from "@/lib/format";
import type { Municipality } from "@/lib/municipality";
import { useCityContracts, type ShowContract, type ShowsSummary } from "@/lib/shows";
import { brl, brlShort } from "@/lib/showsFormat";
import type { MapFocus } from "../map/useCanvasMap";
import { useScenario } from "../ScenarioContext";
import { StateFlag } from "../StateFlag";
import { BackButton, cardClass } from "../ui";
import type { Measure, Place, ShowsTotals, YearPick } from "./useShowsTotals";

/** How many places a ranking shows before "ver todos". */
const TOP = 10;

type Props = {
  summary: ShowsSummary;
  totals: ShowsTotals;
  focus: MapFocus;
  year: YearPick;
  yearLabel: string;
  measure: Measure;
  city: Municipality | null;
  onState: (uf: string | null) => void;
  onCity: (id: number, uf: string) => void;
  onBack: () => void;
  /** List contracts above the suspicious limit in the city (dimmed, out of the sum). */
  showSuspicious: boolean;
};

const valueOf = (p: Place, measure: Measure) => (measure === "hab" ? brl(p.perCapita) : brlShort(p.valor));

function Big({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <b className="block font-display text-[28px] leading-none font-semibold tracking-[-0.01em] text-shows tabular-nums">
        {value}
      </b>
      <small className="mt-1 block text-[12.5px] text-muted">{label}</small>
    </div>
  );
}

function Facts({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="m-0 grid grid-cols-2 gap-x-4 gap-y-2 border-y border-line py-3 text-[12.5px]">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt className="text-muted">{k}</dt>
          <dd className="m-0 font-semibold tabular-nums">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Ranked rows with a bar proportional to the value. */
function Ranking<T extends { key: string | number; name: string; place: Place; sub?: string }>({
  title,
  items,
  measure,
  onPick,
}: {
  title: string;
  items: T[];
  measure: Measure;
  onPick: (item: T) => void;
}) {
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, TOP);
  const max = items[0]?.place.value || 1;
  return (
    <div>
      <h3 className="mt-0 mb-2 text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">{title}</h3>
      <ol className="m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-0.5 p-0">
        {shown.map((it, i) => (
          <li key={it.key}>
            <button
              type="button"
              onClick={() => onPick(it)}
              className="grid w-full grid-cols-[22px_minmax(0,1fr)_auto] items-center gap-x-2 rounded-md px-1.5 py-[5px] text-left text-[13px] hover:bg-hover"
            >
              <span className="text-[11px] text-muted tabular-nums">{i + 1}</span>
              <span className="min-w-0">
                <span className="block truncate">
                  {it.name}
                  {it.sub && <span className="text-muted"> · {it.sub}</span>}
                </span>
                <span className="mt-1 block h-[3px] rounded-full bg-track">
                  <span
                    className="block h-full rounded-full bg-shows"
                    style={{ width: `${Math.max(2, (it.place.value / max) * 100)}%` }}
                  />
                </span>
              </span>
              <b className="text-[12.5px] tabular-nums">{valueOf(it.place, measure)}</b>
            </button>
          </li>
        ))}
      </ol>
      {items.length > TOP && (
        <button type="button" onClick={() => setAll(!all)} className="mt-1.5 text-[12.5px] text-soft hover:text-ink">
          {all ? "Mostrar menos" : `Ver todos (${fmt(items.length)})`}
        </button>
      )}
    </div>
  );
}

function SourceNote({ summary }: { summary: ShowsSummary }) {
  const updated = new Date(`${summary.atualizado_em}T12:00:00`).toLocaleDateString("pt-BR");
  return (
    <p className="mt-auto mb-0 border-t border-line pt-2.5 text-[11.5px] leading-[1.5] text-muted">
      Contratos de artistas sem licitação (Lei 14.133/2021, Art. 74, II) publicados pelas prefeituras no PNCP.
      Atualizado em {updated}.
    </p>
  );
}

/* ---------- levels ---------- */

function BrazilView({ summary, totals, yearLabel, measure, onState }: Props) {
  const b = totals.brazil;
  return (
    <>
      <div>
        <h2 className="m-0 text-[15px] font-semibold">Brasil · {yearLabel}</h2>
        <small className="text-[12.5px] text-muted">o que as prefeituras publicaram no PNCP</small>
      </div>
      <Big value={brlShort(b.valor)} label={`em ${fmt(b.n)} contratos de shows`} />
      <Facts
        rows={[
          ["Por habitante", brl(b.perCapita)],
          ["Prefeituras com contrato", fmt(b.withRecord)],
        ]}
      />
      <Ranking
        title={measure === "hab" ? "Estados, por habitante" : "Estados, pelo total"}
        measure={measure}
        items={totals.stateList.filter((s) => s.n > 0).map((s) => ({ key: s.uf, name: STATE_NAME[s.uf], place: s }))}
        onPick={(it) => onState(String(it.key))}
      />
      {totals.suspicious > 0 && (
        <p className="m-0 text-[12px] text-muted">
          {fmt(totals.suspicious)} contratos acima de {brlShort(summary.limite_suspeito)} ficaram fora das somas. A
          maioria é erro de digitação evidente; alguns podem ser o custo de um festival inteiro.
        </p>
      )}
      <SourceNote summary={summary} />
    </>
  );
}

function StateView({ summary, totals, focus, yearLabel, measure, onCity, onState }: Props) {
  const { municipalities } = useScenario();
  const uf = focus.uf!;
  const st = totals.states.get(uf)!;
  const ranked = useMemo(
    () =>
      municipalities
        .filter((m) => m.uf === uf && totals.cities.has(m.id))
        .map((m) => ({ key: m.id, name: m.nome, place: totals.cities.get(m.id)! }))
        .sort((a, b) => b.place.value - a.place.value),
    [municipalities, totals, uf],
  );

  return (
    <>
      <div className="flex items-center gap-2.5">
        <StateFlag uf={uf} size={32} />
        <div className="min-w-0 flex-1">
          <h2 className="m-0 truncate text-[15px] font-semibold">{STATE_NAME[uf]}</h2>
          <small className="text-[12.5px] text-muted">shows contratados em {yearLabel}</small>
        </div>
        <BackButton onClick={() => onState(null)}>‹ Brasil</BackButton>
      </div>
      <Big value={brlShort(st.valor)} label={`em ${fmt(st.n)} contratos`} />
      <Facts
        rows={[
          ["Por habitante", brl(st.perCapita)],
          ["Cidades com contrato", `${fmt(st.citiesWithRecord)} de ${fmt(st.cities)}`],
        ]}
      />
      {ranked.length > 0 ? (
        <Ranking
          title={measure === "hab" ? "Cidades, por habitante" : "Cidades, pelo total"}
          measure={measure}
          items={ranked}
          onPick={(it) => onCity(Number(it.key), uf)}
        />
      ) : (
        <p className="m-0 text-[13px] text-muted">
          Nenhuma prefeitura {stateDe(uf)} publicou contrato de show em {yearLabel}.
        </p>
      )}
      <p className="m-0 text-[12px] leading-[1.5] text-muted">
        Cidade em cinza não publicou contrato de show no PNCP. Isso não quer dizer que não gastou: muitas prefeituras
        pequenas ainda publicam só no próprio site ou no diário oficial.
      </p>
      <SourceNote summary={summary} />
    </>
  );
}

function ContractRow({ c }: { c: ShowContract }) {
  return (
    <li className={cn("min-w-0 rounded-lg border border-line px-3 py-2.5", c.suspeito && "opacity-55")}>
      <div className="flex items-baseline justify-between gap-3">
        <b className={cn("text-[14px] tabular-nums", c.suspeito && "text-soft")}>{brl(c.valor)}</b>
        <small className="text-[11.5px] text-muted tabular-nums">
          {c.data ? new Date(`${c.data}T12:00:00`).toLocaleDateString("pt-BR") : c.ano}
        </small>
      </div>
      {c.suspeito && (
        <small className="block text-[11.5px] text-shows">Possível erro de digitação · fora da soma</small>
      )}
      <p className="mt-1 mb-0 line-clamp-3 text-[12.5px] leading-[1.45] break-words text-body">
        {c.objeto || "Sem descrição"}
      </p>
      <div className="mt-1.5 flex items-center justify-between gap-3 text-[11.5px] text-muted">
        <span className="min-w-0 truncate">{c.fornecedor}</span>
        {c.link && (
          <a href={c.link} target="_blank" rel="noreferrer" className="shrink-0 text-soft hover:text-ink">
            Ver no PNCP ↗
          </a>
        )}
      </div>
    </li>
  );
}

function CityView({ summary, totals, focus, year, yearLabel, city, onState, onBack, showSuspicious }: Props) {
  const uf = focus.uf!;
  const contracts = useCityContracts(uf, focus.cityId!);
  const place = totals.cities.get(focus.cityId!);
  const inPeriod = contracts
    ?.filter((c) => (year === "todos" || c.ano === year) && (showSuspicious || !c.suspeito))
    .sort((a, b) => b.valor - a.valor);
  const hidden =
    contracts?.filter((c) => (year === "todos" || c.ano === year) && c.suspeito && !showSuspicious).length ?? 0;
  const [all, setAll] = useState(false);
  const shown = all ? inPeriod : inPeriod?.slice(0, TOP);

  return (
    <>
      <div className="flex items-center gap-2.5">
        <StateFlag uf={uf} size={32} />
        <div className="min-w-0 flex-1">
          <h2 className="m-0 truncate text-[15px] font-semibold">{city?.nome ?? "Município"}</h2>
          <small className="text-[12.5px] text-muted">
            {city?.pop != null ? `${fmt(city.pop)} habitantes · ` : ""}
            {uf}
          </small>
        </div>
        <BackButton onClick={onBack}>‹ {uf}</BackButton>
      </div>

      {place ? (
        <Big value={brl(place.valor)} label={`em shows em ${yearLabel}, ${fmt(place.n)} contratos`} />
      ) : (
        <p className="m-0 text-[13.5px] leading-[1.5] text-muted">
          Nenhum contrato de show publicado no PNCP em {yearLabel}. Isso não quer dizer que a prefeitura não gastou:
          muitas cidades pequenas ainda não publicam no portal.
        </p>
      )}

      {city && (
        <Facts
          rows={[
            ...(place ? ([["Por habitante", brl(place.perCapita)]] as [string, string][]) : []),
            ["Esgoto coletado", city.esg == null ? "sem dado" : pct(city.esg)],
            ["Água tratada", city.agua == null ? "sem dado" : pct(city.agua)],
            ["Critérios do PL", city.pass ? "cumpre todos" : `cumpre ${city.met} de ${city.total}`],
          ]}
        />
      )}

      {contracts == null ? (
        <p className="m-0 text-[13px] text-muted">Carregando contratos…</p>
      ) : inPeriod && inPeriod.length > 0 ? (
        <div>
          <h3 className="mt-0 mb-2 text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">
            Contratos, do maior para o menor
          </h3>
          <ul className="m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-1.5 p-0">
            {shown!.map((c, i) => (
              <ContractRow key={`${c.link}-${i}`} c={c} />
            ))}
          </ul>
          {inPeriod.length > TOP && (
            <button type="button" onClick={() => setAll(!all)} className="mt-2 text-[12.5px] text-soft hover:text-ink">
              {all ? "Mostrar menos" : `Ver todos (${fmt(inPeriod.length)})`}
            </button>
          )}
        </div>
      ) : null}

      {hidden > 0 && (
        <p className="m-0 text-[12px] leading-[1.5] text-muted">
          {hidden === 1
            ? "1 contrato acima de R$ 3 mi está oculto"
            : `${fmt(hidden)} contratos acima de R$ 3 mi estão ocultos`}{" "}
          (possível erro de digitação). Para ver, ligue &ldquo;Mostrar possíveis erros de digitação&rdquo; na lista dos
          contratos mais caros.
        </p>
      )}

      <button type="button" onClick={() => onState(uf)} className="self-start text-[12.5px] text-soft hover:text-ink">
        Ver as outras cidades {stateDe(uf)}
      </button>
      <SourceNote summary={summary} />
    </>
  );
}

export function ShowsPanel({ className, ...props }: Props & { className?: string }) {
  const { focus } = props;
  return (
    <aside
      id="shows-detalhes"
      aria-label="Detalhes dos gastos com shows"
      className={cn(cardClass, "flex flex-col gap-4 xl:max-h-[calc(100vh-40px)] xl:overflow-y-auto", className)}
    >
      {focus.cityId != null ? (
        <CityView key={focus.cityId} {...props} />
      ) : focus.uf ? (
        <StateView key={focus.uf} {...props} />
      ) : (
        <BrazilView {...props} />
      )}
    </aside>
  );
}
