"use client";

import { useMemo } from "react";
import { fmt } from "@/lib/format";
import { useShowsSummary } from "@/lib/shows";
import { brl, brlShort } from "@/lib/showsFormat";
import { replaceQuery } from "@/lib/url";
import { tabHref, TabLink } from "../SiteTabs";
import { useScenario } from "../ScenarioContext";
import { PanelSection } from "./shared";

/**
 * What the open state or city spent on shows over every collected year (PNCP), with a link that opens
 * the same place in the "Gasto com shows" view. Renders nothing until that data exists.
 */
export function ShowsSpending({ uf, cityId = null }: { uf: string; cityId?: number | null }) {
  const summary = useShowsSummary();
  const { municipalities, byId } = useScenario();

  const data = useMemo(() => {
    if (!summary) return null;
    const series = cityId != null ? summary.cidades[String(cityId)] : summary.estados[uf];
    const perYear = summary.anos.map((ano, i) => ({ ano, n: series?.[i]?.[0] ?? 0, valor: series?.[i]?.[1] ?? 0 }));
    const inState = municipalities.filter((m) => m.uf === uf);
    const pop = cityId != null ? (byId.get(cityId)?.pop ?? 0) : inState.reduce((s, m) => s + (m.pop ?? 0), 0);
    const withRecord = cityId == null ? inState.filter((m) => summary.cidades[String(m.id)]).length : 0;
    const n = perYear.reduce((s, y) => s + y.n, 0);
    const valor = perYear.reduce((s, y) => s + y.valor, 0);
    return { perYear, n, valor, perCapita: pop > 0 ? valor / pop : 0, withRecord, cities: inState.length };
  }, [summary, municipalities, byId, uf, cityId]);

  if (!summary || !data) return null;

  const period = `${summary.anos[0]}–${summary.anos.at(-1)}`;
  const place = String(cityId ?? uf);

  return (
    <PanelSection title={`Gastos com shows · ${period}`}>
      {data.n > 0 ? (
        <>
          <div>
            <b className="block font-display text-[24px] leading-none font-semibold text-shows tabular-nums">
              {cityId != null ? brl(data.valor) : brlShort(data.valor)}
            </b>
            <small className="mt-1 block text-[12px] text-muted tabular-nums">
              {fmt(data.n)} contratos · {brl(data.perCapita)} por habitante
              {cityId == null && ` · ${fmt(data.withRecord)} de ${fmt(data.cities)} cidades com contrato`}
            </small>
          </div>
          <dl className="m-0 grid grid-cols-3 gap-2 text-[12px]">
            {data.perYear.map((y) => (
              <div key={y.ano} className="rounded-lg border border-line px-2 py-1.5">
                <dt className="text-muted">
                  {y.ano}
                  {y.ano === summary.ano_parcial && "*"}
                </dt>
                <dd className="m-0 font-semibold tabular-nums">{y.n > 0 ? brlShort(y.valor) : "—"}</dd>
              </div>
            ))}
          </dl>
          {summary.ano_parcial != null && (
            <small className="-mt-1 text-[11px] text-muted">
              * {summary.ano_parcial} até {new Date(`${summary.atualizado_em}T12:00:00`).toLocaleDateString("pt-BR")}
            </small>
          )}
        </>
      ) : (
        <p className="m-0 text-[12.5px] leading-[1.5] text-muted">
          Nenhum contrato de show publicado no PNCP entre {summary.anos[0]} e {summary.anos.at(-1)}. Isso não quer dizer
          que não houve gasto: muitas prefeituras pequenas ainda não publicam no portal.
        </p>
      )}
      <TabLink
        tab="gastos"
        href={`${tabHref("gastos")}&gasto=${place}`}
        before={() => replaceQuery(["gasto"], new URLSearchParams({ gasto: place }))}
        className="w-fit text-[12.5px] text-soft underline underline-offset-[3px] hover:text-ink"
      >
        Ver no mapa de gastos com shows ›
      </TabLink>
    </PanelSection>
  );
}
