import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Footer } from "@/components/Footer";
import { Brand } from "@/components/Header";
import { SOURCES } from "@/components/Methodology";
import { Kicker, pillClass } from "@/components/ui";
import outlook from "@/data/tendencias_resumo.json";
import { BASE_PATH } from "@/lib/constants";
import { fmt } from "@/lib/format";
import { methodologyStats, showsCoverage, suspiciousShows } from "@/lib/methodologyStats";
import { brlShort } from "@/lib/showsFormat";
import { readShowsManifest } from "@/lib/showsManifest";
import { SITE_NAME } from "@/lib/site";

const description =
  "De onde vem cada número do site, como a conta é feita, o que falta nos dados e quanto o resultado muda com outras regras.";

export const metadata: Metadata = {
  title: `Metodologia · ${SITE_NAME}`,
  description,
  openGraph: { title: `Metodologia · ${SITE_NAME}`, description, type: "article", locale: "pt_BR" },
};

/* ---------- small building blocks ---------- */

const SECTIONS = [
  { id: "criterios", label: "Os cinco critérios" },
  { id: "conta", label: "Como a conta é feita" },
  { id: "saneamento", label: "De onde vem o saneamento" },
  { id: "lacunas", label: "Dados que faltam" },
  { id: "sensibilidade", label: "E se a regra fosse outra?" },
  { id: "previsoes", label: "Previsões" },
  { id: "shows", label: "Gastos com shows" },
  { id: "paises", label: "Comparação com outros países" },
  { id: "limites", label: "O que os dados não dizem" },
  { id: "fontes", label: "Fontes e arquivos" },
];

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`h-${id}`} className="scroll-mt-6 border-t border-line pt-8 pb-2">
      <h2 id={`h-${id}`} className="mt-0 mb-4 font-display text-[26px] leading-[1.2] font-semibold text-ink">
        {title}
      </h2>
      <div className="grid gap-4 text-[15.5px] leading-[1.65] text-body">{children}</div>
    </section>
  );
}

/** A plain table that scrolls sideways on phones instead of squeezing. */
function Table({
  head,
  rows,
  numeric = [],
  nowrap = [],
  minWidth = 560,
}: {
  head: string[];
  rows: ReactNode[][];
  /** Right-aligned, tabular columns. */
  numeric?: number[];
  /** Columns that must not wrap (short values such as "≥ 90%"). */
  nowrap?: number[];
  /** Below this width the table scrolls sideways instead of squeezing. */
  minWidth?: number;
}) {
  return (
    <div className="overflow-x-auto rounded-[10px] border border-line">
      <table className="w-full border-collapse text-left text-[13.5px] leading-[1.5]" style={{ minWidth }}>
        <thead>
          <tr className="bg-panel text-[11.5px] tracking-[0.04em] text-muted uppercase">
            {head.map((h, i) => (
              <th key={h} className={`px-3.5 py-2.5 font-semibold ${numeric.includes(i) ? "text-right" : ""}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={ri} className="border-t border-line align-top">
              {r.map((cell, ci) => (
                <td
                  key={ci}
                  className={`px-3.5 py-2.5 ${ci === 0 ? "font-semibold text-ink" : "text-body"} ${
                    numeric.includes(ci) ? "text-right whitespace-nowrap tabular-nums" : ""
                  } ${nowrap.includes(ci) ? "whitespace-nowrap" : ""}`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Note({ children }: { children: ReactNode }) {
  return <p className="m-0 text-[13.5px] leading-[1.6] text-muted">{children}</p>;
}

const pctOf = (part: number, whole: number) =>
  whole ? `${((part / whole) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}%` : "—";

const ext = { target: "_blank", rel: "noreferrer" } as const;

/* ---------- the page ---------- */

export default function MethodologyPage() {
  const s = methodologyStats();
  const shows = readShowsManifest();
  const suspicious = suspiciousShows();
  const showYears = shows ? Object.keys(shows.anos).map(Number).sort() : [];
  const updatedYear = shows ? new Date(`${shows.atualizado_em}T12:00:00`).getFullYear() : 0;
  const lastComplete = showYears.filter((y) => y < updatedYear).at(-1);
  const coverage = lastComplete ? showsCoverage(lastComplete) : null;
  const totalShows = shows ? Object.values(shows.anos).reduce((sum, y) => sum + y.valor, 0) : 0;
  const esgCenso = s.esgSources.find((x) => x.label.startsWith("Censo"))?.n ?? 0;

  return (
    <>
      <header className="flex items-center gap-3.5 border-b border-line px-[18px] py-2.5">
        <a href={`${BASE_PATH}/`} aria-label="Início" className="text-ink no-underline">
          <Brand />
        </a>
        <a href={`${BASE_PATH}/`} className={pillClass("md", "ml-auto no-underline")}>
          ‹ Voltar ao mapa
        </a>
      </header>

      <main className="mx-auto grid max-w-[1180px] gap-10 px-[18px] pt-10 pb-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="Nesta página" className="hidden lg:block">
          <div className="sticky top-6">
            <div className="mb-2.5 text-[11px] font-semibold tracking-[0.08em] text-ink uppercase">Nesta página</div>
            <ol className="m-0 grid list-none gap-1.5 p-0 text-[13px]">
              {SECTIONS.map((x) => (
                <li key={x.id}>
                  <a href={`#${x.id}`} className="text-muted no-underline hover:text-ink">
                    {x.label}
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </nav>

        <article className="max-w-[76ch] min-w-0">
          <Kicker tone="world">Metodologia</Kicker>
          <h1 className="mt-2 mb-4 font-display text-[clamp(30px,4vw,44px)] leading-[1.1] font-semibold tracking-[-0.01em] text-ink">
            Como os números deste site foram feitos
          </h1>
          <p className="mt-0 mb-6 text-[17px] leading-[1.6] text-body">
            O site testa os {fmt(s.total)} municípios brasileiros contra as cinco metas do PL 5870/2026 e mostra quanto
            cada prefeitura publicou em contratos de shows. Esta página diz de onde vem cada número, o que falta nos
            dados e quanto o resultado muda se a regra for outra. Tudo pode ser conferido nos{" "}
            <a href={`${BASE_PATH}/dados`}>arquivos para baixar</a>.
          </p>

          <div className="mb-10 rounded-[12px] border border-line bg-panel px-5 py-4">
            <div className="mb-2 text-[11px] font-semibold tracking-[0.08em] text-ink uppercase">Em resumo</div>
            <ul className="m-0 grid list-disc gap-1.5 pl-5 text-[15px] leading-[1.55] text-body">
              <li>Só entra dado oficial, sempre a edição mais recente publicada. Nenhum valor é corrigido à mão.</li>
              <li>
                Para passar, a cidade precisa cumprir as cinco metas ao mesmo tempo. Hoje são{" "}
                <b className="text-ink">{fmt(s.pass)}</b>.
              </li>
              <li>
                Dado que falta conta como meta não cumprida. Se contasse como cumprida, seriam{" "}
                {fmt(s.passIfMissingMeets)}.
              </li>
              <li>
                O ponto mais frágil é o esgoto: em {fmt(esgCenso)} cidades ele vem do Censo 2022, porque elas não
                informaram o sistema nacional de saneamento. Usando o Censo para todas, seriam {fmt(s.censoForAll.pass)}
                .
              </li>
              {shows && (
                <li>
                  Os gastos com shows são o mínimo publicado no PNCP. Nos estados em que o tribunal de contas publica o
                  total, o portal mostra de 40% a 55% do que o tribunal registra.
                </li>
              )}
            </ul>
          </div>

          <Section id="criterios" title="Os cinco critérios">
            <p className="m-0">
              São as metas do texto do PL. Cada uma é medida com o indicador oficial que mais se aproxima do que o texto
              pede.
            </p>
            <Table
              head={["Critério", "Meta", "Como medimos", "Fonte", "Cobertura"]}
              nowrap={[1]}
              minWidth={760}
              rows={[
                [
                  "Esgoto",
                  "≥ 90%",
                  "População atendida com rede de esgoto ÷ população total.",
                  "SINISA 2024 (Ministério das Cidades), com recuo para edições anteriores e para o Censo 2022. Veja abaixo.",
                  `${fmt(s.total - s.esgNone)} com dado; ${fmt(s.esgNone)} sem dado em nenhuma fonte contam como 0%.`,
                ],
                [
                  "Água",
                  "≥ 90%",
                  "População atendida com abastecimento de água ÷ população total.",
                  "SINISA 2024, com a mesma regra de recuo do esgoto.",
                  `${fmt(s.total - s.aguaNone)} com dado; ${fmt(s.aguaNone)} sem dado não cumprem.`,
                ],
                [
                  "Atenção Primária",
                  "≥ 80%",
                  "Cobertura potencial da Atenção Primária à Saúde. Acima de 100% conta como 100%.",
                  "e-Gestor APS, Ministério da Saúde, competência 08/2026.",
                  s.apsMissing.length
                    ? `${fmt(s.total - s.apsMissing.length)} com dado; sem dado: ${s.apsMissing.join(", ")}.`
                    : "Todos.",
                ],
                [
                  "Ideb",
                  "≥ 7,0",
                  "Anos iniciais do ensino fundamental, rede pública. Onde ela não tem nota, vale a rede municipal.",
                  "Inep, Ideb 2025.",
                  `${fmt(s.total - s.idebMissing)} com nota; ${fmt(s.idebMissing)} sem nota não cumprem.`,
                ],
                [
                  "Favelas",
                  "< 5%",
                  "População em Favelas e Comunidades Urbanas ÷ população do município.",
                  "IBGE, Censo 2022 (SIDRA, tabela 9884).",
                  `Todos. ${fmt(s.favelasMapped)} têm favela mapeada; nos demais, 0%.`,
                ],
              ]}
            />
            <Note>
              A população de cada município, usada nas contas por habitante e nas médias, é a do Censo 2022.{" "}
              {s.popMissing.length > 0 &&
                `${s.popMissing.join(", ")} foi criado depois do Censo e aparece sem população.`}
            </Note>
          </Section>

          <Section id="conta" title="Como a conta é feita">
            <ol className="m-0 grid list-decimal gap-2 pl-5">
              <li>
                As tabelas de cada fonte são ligadas pelo código IBGE do município. O e-Gestor usa o código de 6
                dígitos, sem o dígito verificador, e é convertido.
              </li>
              <li>
                Cada valor é arredondado a uma casa decimal antes de ser comparado com a meta. É o mesmo valor que
                aparece no mapa, então o que você vê é o que foi testado.
              </li>
              <li>
                A cidade passa se cumprir as cinco metas ao mesmo tempo. Basta uma não cumprida, ou sem dado, para ficar
                de fora.
              </li>
              <li>
                Em &quot;Mudar critérios&quot;, o navegador refaz a mesma conta com as metas escolhidas. Nada é
                recalculado em servidor.
              </li>
              <li>As médias de cada estado são ponderadas pela população de cada município.</li>
            </ol>
          </Section>

          <Section id="saneamento" title="De onde vem o esgoto e a água de cada cidade">
            <p className="m-0">
              O sistema nacional de saneamento depende do que prefeituras e empresas de saneamento informam, e nem todas
              informam todo ano. Para cada município, usamos a primeira fonte da lista que tem o dado:
            </p>
            <Table
              head={["Fonte", "Esgoto", "Água"]}
              numeric={[1, 2]}
              rows={[
                ...["SINISA 2024", "SINISA 2023", "SNIS 2022", "Censo 2022 (IBGE)"].map((label) => [
                  label,
                  fmt(s.esgSources.find((x) => x.label === label)?.n ?? 0),
                  fmt(s.aguaSources.find((x) => x.label === label)?.n ?? 0),
                ]),
                ["Sem dado em nenhuma", fmt(s.esgNone), fmt(s.aguaNone)],
              ]}
            />
            <p className="m-0">
              As fontes não medem exatamente a mesma coisa. O SINISA e o SNIS contam a população que o prestador diz
              atender. O Censo conta domicílios: no esgoto, os ligados à rede geral, à rede pluvial ou a fossa ligada à
              rede; na água, os que usam a rede geral como forma principal. O site não audita o que os prestadores
              informam.
            </p>
            <p className="m-0">
              As {fmt(s.censoBased.n)} cidades com esgoto vindo do Censo reúnem{" "}
              {(s.censoBased.popShare * 100).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}% da população. Quase
              todas estão longe da meta: só {fmt(s.censoBased.at90)} chegam a 90%. Das {fmt(s.pass)} cidades que passam,{" "}
              {s.passBySource.map((x, i) => (
                <span key={x.label}>
                  {i > 0 && (i === s.passBySource.length - 1 ? " e " : ", ")}
                  {fmt(x.n)} {x.n === 1 ? "usa" : "usam"} {x.label}
                </span>
              ))}
              .
            </p>
          </Section>

          <Section id="lacunas" title="Dados que faltam, e o que fazemos com eles">
            <p className="m-0">
              A regra é a mesma para todos: quem não tem o dado não comprova a meta. É uma escolha conservadora, e o
              efeito dela é pequeno, como mostra a última coluna.
            </p>
            <Table
              head={["O que falta", "Municípios", "Como tratamos", "Efeito no resultado"]}
              numeric={[1]}
              rows={[
                [
                  "Esgoto, em todas as fontes",
                  fmt(s.esgNone),
                  "Conta como 0%.",
                  s.gainIfMissingMeets.esg
                    ? `${fmt(s.gainIfMissingMeets.esg)} passariam contando como cumprido.`
                    : "Nenhum passaria contando como cumprido: falham em outros critérios.",
                ],
                [
                  "Água, em todas as fontes",
                  fmt(s.aguaNone),
                  "Não cumpre.",
                  s.gainIfMissingMeets.agua
                    ? `${fmt(s.gainIfMissingMeets.agua)} passariam contando como cumprido.`
                    : "Nenhum passaria contando como cumprido: falham em outros critérios.",
                ],
                [
                  "Nota do Ideb 2025",
                  fmt(s.idebMissing),
                  "Não cumpre. O Inep só divulga a nota quando a participação na prova do Saeb atinge um mínimo.",
                  s.idebMissingOtherwisePass.length
                    ? `${fmt(s.idebMissingOtherwisePass.length)} cumprem os outros quatro critérios: ${s.idebMissingOtherwisePass.join(", ")}.`
                    : "Nenhum cumpre os outros quatro.",
                ],
                [
                  "Atenção Primária",
                  fmt(s.apsMissing.length),
                  "Não cumpre.",
                  s.gainIfMissingMeets.aps
                    ? `${fmt(s.gainIfMissingMeets.aps)} passariam contando como cumprido.`
                    : "Nenhum passaria contando como cumprido: falham em outros critérios.",
                ],
                [
                  "População (Censo 2022)",
                  fmt(s.popMissing.length),
                  "Fica fora das contas por habitante e das médias.",
                  "Não muda quem passa.",
                ],
                [
                  "Favelas",
                  "0",
                  "Onde o IBGE não mapeou favela, conta como 0%.",
                  "Pode subestimar favelas onde o mapeamento do IBGE foi incompleto.",
                ],
              ]}
            />
          </Section>

          <Section id="sensibilidade" title="E se a regra fosse outra?">
            <p className="m-0">
              O PL ainda não diz qual fonte nem qual ano usar em cada critério. Por isso, refizemos a conta com outras
              escolhas razoáveis:
            </p>
            <Table
              head={["Regra", "Cidades que passam"]}
              numeric={[1]}
              rows={[
                [
                  "A do site (dado mais recente; sem dado não cumpre)",
                  <b key="a" className="text-ink">
                    {fmt(s.pass)}
                  </b>,
                ],
                ["Dado que falta conta como cumprido", fmt(s.passIfMissingMeets)],
                [
                  "Esgoto do Censo 2022 para todas as cidades",
                  `${fmt(s.censoForAll.pass)} (${fmt(s.censoForAll.common)} em comum com as ${fmt(s.pass)})`,
                ],
                ["Ideb 2023 no lugar do 2025", "65"],
              ]}
            />
            <p className="m-0">
              O retrato geral não muda: em qualquer regra, menos de 2% das cidades passam. Mas a situação de uma cidade
              específica perto da linha dos 90% pode depender da fonte. Nas {fmt(s.both.n)} cidades que têm esgoto no
              SINISA ou SNIS e também no Censo, a diferença típica entre as duas fontes é de{" "}
              {s.both.medianAbsDiff.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} pontos percentuais, e{" "}
              {fmt(s.both.flips)} mudariam de lado na linha dos 90% ({fmt(s.both.passSinisa)} chegam lá pelo SINISA,{" "}
              {fmt(s.both.passCenso)} pelo Censo). Parte da diferença é de período: o SINISA 2024 é dois anos mais novo
              que o Censo.
            </p>
            <Note>A linha do Ideb 2023 foi calculada em novembro de 2026 e não é refeita a cada atualização.</Note>
          </Section>

          <Section id="previsoes" title="Previsões: quando cada cidade chega à meta">
            <p className="m-0">
              O painel de cada cidade estima o ano em que ela chegaria a cada meta, se mantiver o ritmo dos últimos
              anos. Das {fmt(outlook.esgotoAbaixo)} cidades abaixo de 90% de esgoto, {fmt(outlook.esgotoChegaAte2033)}{" "}
              chegam até 2033, o prazo do Marco Legal do Saneamento; {fmt(outlook.esgotoNaoChega)} não chegam até lá ou
              não chegam nunca; {fmt(outlook.esgotoSemSerie)} não têm série para estimar.
            </p>
            <Table
              head={["Indicador", "Série usada para o ritmo", "Mínimo de pontos"]}
              rows={[
                [
                  "Esgoto e água",
                  "SNIS de 2016 a 2022. O SINISA, a partir de 2023, mudou as definições e não entra. Sem série no SNIS, vale a variação entre os Censos de 2010 e 2022, dividida por 12 anos.",
                  "4 anos",
                ],
                ["Atenção Primária", "Cobertura mensal do e-Gestor, de 2024 a 2026.", "12 meses"],
                ["Ideb", "Edições de 2015 a 2025, na mesma rede usada no critério.", "4 edições"],
              ]}
            />
            <ul className="m-0 grid list-disc gap-1.5 pl-5">
              <li>
                O ritmo é a mediana das variações entre cada par de anos (estimador de Theil-Sen), para que um ano fora
                da curva não distorça o resultado.
              </li>
              <li>
                Se a melhora for menor que 0,05 ponto percentual por ano (0,005 ponto no Ideb), ou se a data passar de
                2100, a previsão é &quot;não chega&quot;.
              </li>
              <li>
                É uma conta de &quot;se nada mudar&quot;. Uma obra grande, uma concessão ou um corte de verba mudam o
                ritmo de um ano para o outro.
              </li>
            </ul>
          </Section>

          {shows && (
            <Section id="shows" title="Gastos com shows">
              <p className="m-0">
                São os contratos de artistas sem licitação que as prefeituras publicaram no Portal Nacional de
                Contratações Públicas (PNCP) de {showYears[0]} a {showYears.at(-1)}: {brlShort(totalShows)} no total.
              </p>
              <Table
                head={["Ano", "Contratos", "Valor", "Prefeituras com contrato"]}
                numeric={[1, 2, 3]}
                rows={showYears.map((y) => {
                  const a = shows.anos[String(y)];
                  return [
                    y === updatedYear ? `${y} (até agora)` : String(y),
                    fmt(a.contratos),
                    brlShort(a.valor),
                    fmt(a.municipios),
                  ];
                })}
              />

              <h3 className="mt-2 mb-0 text-[17px] font-semibold text-ink">Como coletamos</h3>
              <ol className="m-0 grid list-decimal gap-2 pl-5">
                <li>
                  Usamos a busca do próprio site do PNCP, filtrando contratos de órgãos municipais, por estado e por
                  ano.
                </li>
                <li>
                  O que decide se um contrato entra é o amparo legal: só contam os assinados com base na Lei
                  14.133/2021, Art. 74, II, a contratação de artista sem licitação. Contratos cancelados ou sem
                  município identificado ficam de fora.
                </li>
                <li>
                  A busca exige um termo e devolve no máximo 10.000 resultados por consulta, por isso pesquisamos 10
                  termos em cada estado: show, artístico, banda, cantor, musical, apresentação, música, grupo,
                  espetáculo e carnaval. Num teste com Pernambuco e Rio Grande do Sul em 2024, eles acharam cerca de 99%
                  do que 23 termos candidatos achavam juntos. &quot;Evento&quot; ficou de fora porque trazia sobretudo
                  feiras, palestras e aluguel de salas.
                </li>
                <li>
                  Contratos repetidos entre termos contam uma vez só. Textos com acentuação corrompida na origem, como
                  &quot;ContrataÃ§Ã£o&quot;, são corrigidos.
                </li>
                <li>Toda semana, os dois anos mais recentes são coletados de novo.</li>
              </ol>

              <h3 className="mt-2 mb-0 text-[17px] font-semibold text-ink">Quanto do gasto real o PNCP mostra</h3>
              <p className="m-0">
                Pouco mais da metade, no melhor caso. A Lei 14.133 obriga a publicação no PNCP, mas muitas prefeituras,
                sobretudo as pequenas, ainda publicam só no próprio site ou no diário oficial. Comparando com tribunais
                de contas e o Ministério Público, que levantam os gastos direto nas prefeituras:
              </p>
              <Table
                head={["Comparação", "No PNCP (este site)", "No levantamento oficial"]}
                numeric={[1, 2]}
                rows={[
                  [
                    <>
                      Paraná, 2025 ·{" "}
                      <a
                        href="https://www.bandab.com.br/politica/tribunal-de-contas-faz-ranking-com-os-artistas-que-mais-faturaram-com-shows-de-prefeituras-no-parana-veja-os-lideres/"
                        {...ext}
                      >
                        TCE-PR
                      </a>
                    </>,
                    "R$ 157 mi",
                    "R$ 403,5 mi",
                  ],
                  [
                    <>
                      Minas Gerais, 2024 ·{" "}
                      <a
                        href="https://portaldeprefeitura.com.br/bastidores-da-politica/prefeituras-gastam-milhoes-com-shows-gospel-sem-licitacao-mp/595042/"
                        {...ext}
                      >
                        TCE-MG
                      </a>
                    </>,
                    "R$ 229 mi",
                    "cerca de R$ 424 mi",
                  ],
                  [
                    <>
                      Pernambuco, São João de 2025 ·{" "}
                      <a
                        href="https://www.diariodepernambuco.com.br/vida-urbana/2026/05/11714167-tce-pe-cria-regras-para-fiscalizar-caches-milionarios-de-artistas-e-gastos-publicos-com-festas.html"
                        {...ext}
                      >
                        MPPE
                      </a>
                    </>,
                    "cerca de R$ 89 mi, 55 cidades",
                    "R$ 309 mi, 179 cidades",
                  ],
                ]}
              />
              <Note>
                Os levantamentos oficiais podem incluir despesas que não são cachê, e cada um tem seu recorte. Os
                números do PNCP nesta tabela foram calculados em novembro de 2026.
              </Note>
              {coverage && (
                <p className="m-0">
                  O buraco é maior nas cidades pequenas. Em {lastComplete}, tinham ao menos um contrato de show no PNCP{" "}
                  {coverage.map((c, i) => (
                    <span key={c.label}>
                      {i > 0 && (i === coverage.length - 1 ? " e " : ", ")}
                      {pctOf(c.withContract, c.total)} das cidades {c.label}
                    </span>
                  ))}
                  . Por isso uma cidade em cinza no mapa não quer dizer que não houve show, e a comparação entre anos
                  mistura gasto com adesão ao portal: em 2024, menos prefeituras publicavam.
                </p>
              )}

              <h3 className="mt-2 mb-0 text-[17px] font-semibold text-ink">Valores que parecem errados</h3>
              <p className="m-0">
                O PNCP aceita qualquer valor, e alguns são impossíveis: um contrato de R$ 6 bilhões em Guanambi (BA), um
                show de R$ 250 milhões em Senador La Rocque (MA). Em Salgueiro (PE), o valor publicado é R$ 9.570.000, e
                a própria descrição do contrato diz R$ 9.570,00.
                {suspicious &&
                  ` Os ${fmt(suspicious.n)} contratos acima de R$ 3 milhões somam ${brlShort(suspicious.valor)}, mais que todo o resto junto.`}{" "}
                Por isso eles ficam fora das somas. A maioria é erro de digitação evidente, mas alguns podem ser o custo
                de um festival inteiro, como a Oktoberfest de Blumenau ou o desfile do Carnaval de Porto Alegre. Dá para
                vê-los ligando &quot;Mostrar possíveis erros de digitação&quot; na lista dos contratos mais caros.
              </p>
              <ul className="m-0 grid list-disc gap-1.5 pl-5">
                <li>
                  Erros abaixo de R$ 3 milhões continuam nas somas. Em Sirinhaém (PE), por exemplo, bandas regionais
                  aparecem com contratos de R$ 2 e 3 milhões.
                </li>
                <li>
                  Cerca de 1% do valor não é show: murais, esculturas e ingressos de rodeio também são contratados pelo
                  mesmo artigo da lei. Ficaram nas somas.
                </li>
                <li>
                  O contrato não diz de onde veio o dinheiro (emenda parlamentar ou caixa da prefeitura), nem se o
                  evento trouxe retorno para a cidade.
                </li>
              </ul>
            </Section>
          )}

          <Section id="paises" title="Comparação com outros países">
            <ul className="m-0 grid list-disc gap-1.5 pl-5">
              <li>
                <b className="text-ink">Esgoto e água:</b> população com saneamento e com água potável geridos com
                segurança (OMS/Unicef, 2024; o ano aparece quando o dado é mais antigo).
              </li>
              <li>
                <b className="text-ink">Educação:</b> nota harmonizada de testes internacionais, como PISA e TIMSS
                (Banco Mundial, 2020).
              </li>
              <li>
                <b className="text-ink">Saúde:</b> índice de cobertura de serviços essenciais de saúde, de 0 a 100 (OMS,
                2023).
              </li>
            </ul>
            <p className="m-0">
              Os indicadores internacionais têm definições e anos próprios. Servem para situar o Brasil, não para
              comparar com os números municipais.
            </p>
          </Section>

          <Section id="limites" title="O que os dados não dizem">
            <ul className="m-0 grid list-disc gap-1.5 pl-5">
              <li>
                O mapa mostra quem cumpre as metas, não por que uma cidade não cumpre. Tamanho, geografia, renda e
                gestões anteriores pesam, e nada disso está na conta.
              </li>
              <li>
                Os números de saneamento são declarados por prefeituras e prestadores. O site usa o que foi publicado e
                não audita esses valores.
              </li>
              <li>
                O texto final do PL pode fixar fonte, ano e forma de medir cada critério. A seção &quot;E se a regra
                fosse outra?&quot; mostra o tamanho dessa incerteza.
              </li>
              <li>
                O editorial e o manifesto são a opinião deste site, apoiada nos dados e nas fontes citadas. Esta página
                é só sobre os números.
              </li>
            </ul>
          </Section>

          <Section id="fontes" title="Fontes e arquivos">
            <p className="m-0">
              Todas as tabelas usadas pelo site, com dicionário de colunas, estão em{" "}
              <a href={`${BASE_PATH}/dados`}>Baixar os dados</a>.
            </p>
            <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3">
              {SOURCES.map((g) => (
                <div key={g.group}>
                  <div className="mb-1.5 text-[14px] font-semibold text-ink">{g.group}</div>
                  <ul className="m-0 grid list-none gap-1 p-0 text-[13.5px]">
                    {g.items.map((item) => (
                      <li key={item.href}>
                        <a className="text-muted hover:text-ink" href={item.href} {...ext}>
                          {item.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className="m-0">
              Achou um número que não bate? Fale com{" "}
              <a href="https://romulodm.dev" {...ext}>
                @romulodm
              </a>
              .
            </p>
          </Section>
        </article>
      </main>

      <Footer />
    </>
  );
}
