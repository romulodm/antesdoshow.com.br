import type { ReactNode } from "react";
import { BASE_PATH } from "@/lib/constants";
import { pillClass } from "./ui";

type Source = { label: string; href: string };

const EXTERNAL = { target: "_blank", rel: "noopener noreferrer" } as const;

/** Sources behind each page, linked to where the data was downloaded. */
export const PAGE_SOURCES: Record<"criterios" | "shows", { group: string; items: Source[] }[]> = {
  criterios: [
    {
      group: "Municípios",
      items: [
        {
          label: "SINISA e SNIS, Ministério das Cidades (esgoto e água)",
          href: "https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa",
        },
        {
          label: "IBGE, Censo 2022 (esgoto e água onde falta o SINISA)",
          href: "https://sidra.ibge.gov.br/tabela/6805",
        },
        { label: "Ministério da Saúde, e-Gestor APS (Atenção Primária)", href: "https://relatorioaps.saude.gov.br/" },
        {
          label: "Inep, resultados do Ideb 2025",
          href: "https://www.gov.br/inep/pt-br/areas-de-atuacao/pesquisas-estatisticas-e-indicadores/ideb/resultados",
        },
        { label: "IBGE, Censo 2022 (favelas e população)", href: "https://sidra.ibge.gov.br/tabela/9884" },
      ],
    },
    {
      group: "Países",
      items: [
        { label: "OMS/Unicef, Joint Monitoring Programme (esgoto e água)", href: "https://washdata.org/data" },
        { label: "Banco Mundial, Índice de Capital Humano", href: "https://data.worldbank.org/indicator/HD.HCI.HLOS" },
        {
          label: "OMS, cobertura de serviços de saúde",
          href: "https://www.who.int/data/gho/data/themes/topics/service-coverage",
        },
      ],
    },
  ],
  shows: [
    {
      group: "Contratos",
      items: [
        { label: "PNCP, Portal Nacional de Contratações Públicas", href: "https://pncp.gov.br/app/contratos" },
        {
          label: "Lei 14.133/2021, art. 74, II (contratação de artista sem licitação)",
          href: "https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2021/lei/l14133.htm",
        },
      ],
    },
    {
      group: "População",
      items: [{ label: "IBGE, Censo 2022 (população por município)", href: "https://sidra.ibge.gov.br/tabela/9514" }],
    },
  ],
};

const TEXT: Record<"criterios" | "shows", ReactNode> = {
  criterios: (
    <>
      Nenhum número deste site foi inventado ou estimado à mão. Cada indicador vem de uma base pública oficial, baixada
      da própria fonte e aplicada do mesmo jeito aos 5.571 municípios, com as regras do PL 5870/2026. Quando uma cidade
      não tem o dado, o site mostra que falta, e ela não conta como se cumprisse a meta. As projeções, onde aparecem,
      vêm marcadas e são calculadas só com a série histórica oficial.
    </>
  ),
  shows: (
    <>
      Nenhum valor desta página foi inventado ou estimado. São os contratos que as próprias prefeituras publicaram no
      Portal Nacional de Contratações Públicas, somados sem ajuste, e cada um tem link para o registro original. O total
      é um piso: o que não foi publicado no portal não aparece. A população de cada cidade, usada no gasto por
      habitante, é a do Censo 2022.
    </>
  ),
};

/** "Sobre os dados" box at the end of the criteria and shows pages: where every number comes from. */
export function DataDisclaimer({ page }: { page: "criterios" | "shows" }) {
  return (
    <section
      aria-labelledby={`h-fontes-${page}`}
      className="mx-3 mt-14 rounded-[14px] border border-line bg-panel px-5 py-6 sm:mx-[18px] sm:px-7"
    >
      <div className="mx-auto grid max-w-[1180px] gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div>
          <h2 id={`h-fontes-${page}`} className="mb-2.5 text-[15px] font-semibold">
            De onde vêm os números
          </h2>
          <p className="mb-5 max-w-[62ch] text-[14.5px] leading-[1.6] text-body">{TEXT[page]}</p>
          <div className="flex flex-wrap gap-2">
            <a className={pillClass("md", "no-underline")} href={`${BASE_PATH}/metodologia`}>
              Como cada número foi calculado ›
            </a>
            <a className={pillClass("md", "no-underline")} href={`${BASE_PATH}/dados`}>
              Baixar os dados ›
            </a>
          </div>
        </div>
        <div className="grid content-start gap-5 sm:grid-cols-2">
          {PAGE_SOURCES[page].map((g) => (
            <div key={g.group}>
              <h3 className="mb-2 text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">
                Fontes: {g.group}
              </h3>
              <ul className="grid list-none gap-1.5 p-0 text-[13px] leading-[1.45]">
                {g.items.map((s) => (
                  <li key={s.href + s.label}>
                    <a
                      href={s.href}
                      {...EXTERNAL}
                      className="text-soft underline decoration-muted underline-offset-[3px] hover:text-ink"
                    >
                      {s.label} ↗
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
