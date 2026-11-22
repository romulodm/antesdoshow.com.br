import type { ReactNode } from "react";
import { fmt } from "@/lib/format";
import type { Stats } from "@/lib/stats";
import { MIN_FOR_AVERAGE } from "@/lib/world";

type Source = { label: string; href: string };

const SOURCES: { group: string; items: Source[] }[] = [
  {
    group: "Municípios",
    items: [
      {
        label: "SINISA, Ministério das Cidades",
        href: "https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa",
      },
      { label: "Relatórios públicos da APS (e-Gestor)", href: "https://relatorioaps.saude.gov.br/" },
      {
        label: "Inep, resultados do Ideb",
        href: "https://www.gov.br/inep/pt-br/areas-de-atuacao/pesquisas-estatisticas-e-indicadores/ideb/resultados",
      },
      {
        label: "IBGE/SIDRA, tabelas 6805 e 6803 (esgoto e água no Censo 2022)",
        href: "https://sidra.ibge.gov.br/tabela/6805",
      },
      { label: "IBGE/SIDRA, tabela 9884 (favelas por município)", href: "https://sidra.ibge.gov.br/tabela/9884" },
      { label: "IBGE, API de malhas territoriais", href: "https://servicodados.ibge.gov.br/api/docs/malhas?versao=4" },
    ],
  },
  {
    group: "Países",
    items: [
      { label: "OMS/Unicef, Joint Monitoring Programme (esgoto e água)", href: "https://washdata.org/data" },
      {
        label: "Banco Mundial, Índice de Capital Humano (educação)",
        href: "https://data.worldbank.org/indicator/HD.HCI.HLOS",
      },
      {
        label: "OMS, índice de cobertura de serviços de saúde",
        href: "https://www.who.int/data/gho/data/themes/topics/service-coverage",
      },
      {
        label: "Natural Earth, via world-atlas (contornos dos países)",
        href: "https://github.com/topojson/world-atlas",
      },
      { label: "circle-flags (bandeiras dos países)", href: "https://github.com/HatScripts/circle-flags" },
    ],
  },
  {
    group: "O projeto",
    items: [
      {
        label: "Correio da Manhã: PL 5870/2026",
        href: "https://www.correiodamanha.com.br/nacional/sao-paulo/estado-de-sao-paulo/2026/11/335892-projeto-de-lei-na-camara-pode-restringir-shows-pagos-por-prefeituras.html",
      },
    ],
  },
];

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="mb-2.5 text-[11px] font-semibold tracking-[0.08em] text-ink uppercase">{title}</h3>
      {children}
    </div>
  );
}

/** One row of the criteria table; stacks on phones. */
function CriterionRow({
  name,
  target,
  measure,
  source,
}: {
  name: string;
  target: string;
  measure: ReactNode;
  source: ReactNode;
}) {
  return (
    <div className="grid gap-1 border-b border-line py-3 last:border-b-0 md:grid-cols-[150px_90px_minmax(0,1fr)_minmax(0,0.9fr)] md:gap-4">
      <b className="font-semibold text-ink">{name}</b>
      <span className="text-ink tabular-nums">{target}</span>
      <span>{measure}</span>
      <span>{source}</span>
    </div>
  );
}

/** How each criterion was computed, the international comparison, the limits and the sources. */
export function Methodology({ stats }: { stats: Stats }) {
  return (
    <section
      id="metodologia"
      aria-labelledby="h-method"
      className="mx-auto mt-14 max-w-[1180px] border-t border-line px-[18px] pt-8 pb-10 text-[13.5px] leading-[1.55] text-muted"
    >
      <h2 id="h-method" className="mb-6 font-display text-[26px] font-semibold tracking-[-0.01em] text-ink">
        Metodologia
      </h2>

      <div className="grid gap-8 md:grid-cols-2">
        <Block title="Como a conta foi feita">
          <ol className="list-decimal space-y-1.5 pl-5 marker:text-ink">
            <li>Para cada um dos 5.571 municípios, usamos o dado oficial mais recente de cada critério.</li>
            <li>Os valores são arredondados a uma casa decimal e comparados com a meta do PL.</li>
            <li>
              Só passa quem cumpre os cinco critérios ao mesmo tempo. Dado que falta conta como meta não cumprida.
            </li>
            <li>
              Os controles de &quot;Mudar critérios&quot; refazem a mesma conta no navegador, com as metas que você
              escolher.
            </li>
          </ol>
        </Block>

        <Block title="Limites">
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              O texto do PL ainda pode definir fonte e ano de cada indicador. Com o Ideb 2023 no lugar do 2025, sobram
              65 cidades. O retrato não muda: quase ninguém passa, e o esgoto é o que mais derruba.
            </li>
            <li>
              {fmt(stats.esgNoData)} municípios não respondem ao sistema nacional de saneamento. Para eles vale o Censo
              2022, que conta domicílios ligados à rede, enquanto o SINISA conta a população que o prestador diz
              atender. Os dois números são parecidos, mas não iguais.
            </li>
            <li>
              Os indicadores internacionais têm definições e anos próprios e não se comparam aos municipais. A educação,
              por exemplo, é de 2020.
            </li>
            <li>As propostas do manifesto são opinião deste site, apoiada nos dados e fontes citados.</li>
          </ul>
        </Block>
      </div>

      <div className="mt-10">
        <Block title="Os cinco critérios">
          <div className="hidden border-b border-line pb-2 text-[11.5px] tracking-[0.04em] uppercase md:grid md:grid-cols-[150px_90px_minmax(0,1fr)_minmax(0,0.9fr)] md:gap-4">
            <span>Critério</span>
            <span>Meta do PL</span>
            <span>Como medimos</span>
            <span>Fonte</span>
          </div>
          <CriterionRow
            name="Esgoto"
            target="≥ 90%"
            measure="População atendida com rede de esgoto ÷ população total (GTE0023 ÷ DFE0001)."
            source={
              <>
                SINISA 2024. Quem não informou usa o SINISA 2023, depois o SNIS 2022 e, por último, o Censo 2022 do IBGE
                (domicílios ligados à rede geral, pluvial ou fossa ligada à rede), caso de{" "}
                {fmt(stats.esgNoData - stats.esgNone)} municípios. Os {fmt(stats.esgNone)} sem dado nem no Censo contam
                como 0%.
              </>
            }
          />
          <CriterionRow
            name="Água"
            target="≥ 90%"
            measure="População atendida com abastecimento de água ÷ população total (GTA0019 ÷ DFE0001)."
            source="SINISA 2024, com a mesma regra de lacunas do esgoto. No Censo, domicílios ligados à rede geral."
          />
          <CriterionRow
            name="Atenção Primária"
            target="≥ 80%"
            measure="Cobertura potencial da Atenção Primária. Valores acima de 100% contam como 100%."
            source="e-Gestor, Ministério da Saúde, competência 08/2026."
          />
          <CriterionRow
            name="Ideb"
            target="≥ 7,0"
            measure="Anos iniciais do ensino fundamental, rede pública. Onde ela não tem nota, vale a rede municipal."
            source="Inep, Ideb 2025."
          />
          <CriterionRow
            name="Favelas"
            target="< 5%"
            measure="População em Favelas e Comunidades Urbanas ÷ população do município."
            source={
              <>
                IBGE, Censo 2022 (SIDRA, tabela 9884). {fmt(stats.withFavelas)} municípios têm favela mapeada;{" "}
                {fmt(stats.failFav)} passam de 5%.
              </>
            }
          />
        </Block>
      </div>

      <div className="mt-10 grid gap-8 md:grid-cols-2">
        <Block title="Comparação com outros países">
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <b className="text-ink">Esgoto e água:</b> população com saneamento e com água potável geridos com
              segurança (OMS/Unicef, 2024; o ano aparece quando o dado é mais antigo).
            </li>
            <li>
              <b className="text-ink">Educação:</b> nota harmonizada de testes internacionais, como PISA e TIMSS (Banco
              Mundial, 2020). Para a média, 300 pontos valem 0 e 625 valem 100.
            </li>
            <li>
              <b className="text-ink">Saúde:</b> índice de cobertura de serviços essenciais de saúde, de 0 a 100 (OMS,
              2023).
            </li>
            <li>
              <b className="text-ink">Média:</b> média simples dos indicadores na escala de 0 a 100, só para países com
              pelo menos {MIN_FOR_AVERAGE} dos 4. A posição conta quantos países têm valor maior; empates dividem a
              posição.
            </li>
          </ul>
        </Block>

        <Block title="Fontes">
          <div className="grid gap-4 sm:grid-cols-2">
            {SOURCES.map((s) => (
              <div key={s.group}>
                <div className="mb-1 text-ink">{s.group}</div>
                <ul className="space-y-1">
                  {s.items.map((item) => (
                    <li key={item.href}>
                      <a className="text-muted hover:text-ink" href={item.href} target="_blank" rel="noreferrer">
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Block>
      </div>
    </section>
  );
}
