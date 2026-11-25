import type { ReactNode } from "react";
import { fmt } from "@/lib/format";
import type { Stats } from "@/lib/stats";
import { Kicker } from "./ui";
import { MIN_FOR_AVERAGE } from "@/lib/world";
import outlook from "@/data/tendencias_resumo.json";
import { BASE_PATH } from "@/lib/constants";

type Source = { label: string; href: string };

export const SOURCES: { group: string; items: Source[] }[] = [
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
      { label: "PNCP, contratos de shows das prefeituras", href: "https://pncp.gov.br/app/contratos" },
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
        label: "Lei 14.026/2020, Marco Legal do Saneamento",
        href: "https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2020/lei/l14026.htm",
      },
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
      className="mx-auto mt-14 max-w-[1180px] px-[18px] pb-10 text-[13.5px] leading-[1.55] text-muted"
    >
      <Kicker tone="world">Metodologia</Kicker>
      <h2
        id="h-method"
        className="mb-4 font-display text-[clamp(26px,3.2vw,40px)] leading-[1.1] font-semibold tracking-[-0.02em] text-balance text-ink"
      >
        Dado oficial, regra fixa, conta aberta.
      </h2>
      <p className="mb-8 max-w-[68ch] text-[17px] leading-[1.6] text-body">
        Cada um dos {fmt(stats.total)} municípios foi testado contra as cinco metas do PL com o dado público mais
        recente: saneamento do SINISA e do Censo, Atenção Primária do Ministério da Saúde, Ideb do Inep e favelas do
        IBGE. Quem não tem o dado não comprova a meta. As tabelas e o código estão{" "}
        <a href={`${BASE_PATH}/dados`}>para baixar</a>, e os limites de cada fonte estão logo abaixo.
      </p>
      <a
        href={`${BASE_PATH}/metodologia`}
        className="-mt-4 mb-8 inline-flex items-center gap-2 rounded-full border border-line-strong px-3.5 py-[7px] text-[13px] font-semibold text-ink no-underline hover:bg-raised"
      >
        Ler a metodologia completa: fontes, dados que faltam e outras regras ›
      </a>

      <div className="grid gap-8 md:grid-cols-2">
        <Block title="Como a conta foi feita">
          <ol className="list-decimal space-y-1.5 pl-5 marker:text-ink">
            <li>Para cada um dos 5.571 municípios, usamos o dado oficial mais recente de cada critério.</li>
            <li>Os valores são arredondados a uma casa decimal e comparados com a meta do PL.</li>
            <li>
              Só passa quem cumpre os cinco critérios ao mesmo tempo. Dado que falta conta como meta não cumprida.
            </li>
            <li>
              Os controles de &quot;Testar outras metas&quot; refazem a mesma conta no navegador, com as metas que você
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
        <Block title="Quando cada cidade chega à meta">
          <p className="mb-3">
            Das {fmt(outlook.esgotoAbaixo)} cidades abaixo de 90% de esgoto,{" "}
            <b className="text-ink">{fmt(outlook.esgotoChegaAte2033)} chegam a 90% até 2033</b>, o prazo do Marco Legal
            do Saneamento (Lei 14.026/2020), mantido o ritmo. Outras {fmt(outlook.esgotoNaoChega)} não chegam até lá ou
            não chegam nunca, e {fmt(outlook.esgotoSemSerie)} não têm série para estimar.
          </p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <b className="text-ink">Esgoto e água:</b> velocidade de melhora no SNIS de 2016 a 2022, aplicada a partir
              do dado atual. O SINISA, que começa em 2023, mudou as definições e não entra na conta. Sem série no SNIS,
              vale a variação entre os Censos de 2010 e 2022.
            </li>
            <li>
              <b className="text-ink">Atenção Primária:</b> cobertura mensal de 2024 a 2026.{" "}
              <b className="text-ink">Ideb:</b> edições de 2015 a 2025, na mesma rede usada no critério.
            </li>
            <li>
              A velocidade é a mediana das variações entre cada par de anos, para um ano fora da curva não distorcer o
              resultado. É uma conta de &quot;se nada mudar&quot;: obra nova ou corte de verba muda tudo.
            </li>
          </ul>
        </Block>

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
      </div>

      <div className="mt-10 border-t border-line pt-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="m-0 text-[11px] font-semibold tracking-[0.08em] text-ink uppercase">Fontes</h3>
          <a
            href={`${BASE_PATH}/dados`}
            className="inline-flex items-center gap-2 rounded-full border border-line-strong px-3.5 py-[7px] text-[13px] font-semibold text-ink no-underline hover:bg-raised"
          >
            Baixar todos os dados usados ›
          </a>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3">
          {SOURCES.map((s) => (
            <div key={s.group}>
              <div className="mb-1.5 text-ink">{s.group}</div>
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
      </div>
    </section>
  );
}
