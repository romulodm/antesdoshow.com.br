import type { ReactNode } from "react";
import { BASE_PATH } from "@/lib/constants";
import { Kicker, pillClass } from "./ui";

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

const COPY: Record<"criterios" | "shows", { title: string; body: ReactNode }> = {
  criterios: {
    title: "Dado oficial, regra fixa, conta aberta.",
    body: (
      <>
        Nenhum número deste site foi inventado ou estimado à mão. Cada indicador vem de uma base pública oficial,
        baixada da própria fonte, e os 5.571 municípios passam pela mesma regra, a do PL 5870/2026. Quando uma cidade
        não tem o dado, o site mostra que falta, e ela não conta como se cumprisse a meta. As projeções, onde aparecem,
        vêm marcadas e usam só a série histórica oficial.
      </>
    ),
  },
  shows: {
    title: "Contrato publicado, soma sem ajuste.",
    body: (
      <>
        Nenhum valor desta página foi inventado ou estimado. São os contratos que as próprias prefeituras publicaram no
        Portal Nacional de Contratações Públicas, somados sem ajuste, e cada um tem link para o registro original. O
        total é um piso: o que não foi publicado no portal não aparece. O gasto por habitante usa a população do Censo
        2022.
      </>
    ),
  },
};

/** "Metodologia" section at the end of the criteria and shows pages: where every number comes from. */
export function DataDisclaimer({ page }: { page: "criterios" | "shows" }) {
  const { title, body } = COPY[page];
  const id = `h-fontes-${page}`;
  return (
    <section aria-labelledby={id} className="mx-auto mt-14 max-w-[1180px] px-[18px]">
      <Kicker tone="alert">Metodologia</Kicker>
      <h2
        id={id}
        className="mb-4 font-display text-[clamp(26px,3.2vw,40px)] leading-[1.1] font-semibold tracking-[-0.02em] text-balance"
      >
        {title}
      </h2>
      <p className="max-w-[68ch] text-[17px] leading-[1.6] text-body">{body}</p>
      <a
        className={pillClass("md", "mt-5 inline-flex whitespace-normal no-underline")}
        href={`${BASE_PATH}/metodologia`}
      >
        Ler a metodologia completa: fontes, dados que faltam e outras regras ›
      </a>

      <div className="mt-10 border-t border-line pt-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="m-0 text-[12px] font-semibold tracking-[0.08em] text-ink uppercase">Fontes</h3>
          <a className={pillClass("md", "no-underline")} href={`${BASE_PATH}/dados`}>
            Baixar todos os dados usados ›
          </a>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {PAGE_SOURCES[page].map((g) => (
            <div key={g.group}>
              <h4 className="mb-2 text-[14px] font-medium text-ink">{g.group}</h4>
              <ul className="grid list-none gap-1.5 p-0 text-[13.5px] leading-[1.45]">
                {g.items.map((s) => (
                  <li key={s.href + s.label}>
                    <a
                      href={s.href}
                      {...EXTERNAL}
                      className="text-muted underline decoration-muted underline-offset-[3px] hover:text-ink"
                    >
                      {s.label}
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
