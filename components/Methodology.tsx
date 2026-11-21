import { fmt } from "@/lib/format";
import type { Stats } from "@/lib/stats";

const SOURCES = [
  {
    label: "Correio da Manhã: PL 5870/2026",
    href: "https://www.correiodamanha.com.br/nacional/sao-paulo/estado-de-sao-paulo/2026/11/335892-projeto-de-lei-na-camara-pode-restringir-shows-pagos-por-prefeituras.html",
  },
  {
    label: "SINISA, Ministério das Cidades",
    href: "https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa",
  },
  { label: "Relatórios públicos da APS (e-Gestor)", href: "https://relatorioaps.saude.gov.br/" },
  {
    label: "INEP, resultados do Ideb",
    href: "https://www.gov.br/inep/pt-br/areas-de-atuacao/pesquisas-estatisticas-e-indicadores/ideb/resultados",
  },
  { label: "IBGE/SIDRA, tabela 9884 (favelas por município)", href: "https://sidra.ibge.gov.br/tabela/9884" },
  {
    label: "IBGE, Favelas e Comunidades Urbanas",
    href: "https://www.ibge.gov.br/geociencias/organizacao-do-territorio/tipologias-do-territorio/15788",
  },
  { label: "IBGE, API de malhas territoriais", href: "https://servicodados.ibge.gov.br/api/docs/malhas?versao=4" },
];

const heading = "mb-2 text-sm font-bold text-ink";
const list = "mb-2.5 list-disc space-y-[5px] pl-[18px]";

/** How each criterion was computed, the limits of the analysis and the sources. */
export function Methodology({ stats }: { stats: Stats }) {
  return (
    <section
      id="metodologia"
      aria-label="Metodologia"
      className="mx-auto mt-10 grid max-w-[1180px] grid-cols-1 gap-7 border-t border-line px-[18px] pt-6 pb-10 text-[13px] text-muted sm:grid-cols-3 [&_p]:mb-2.5"
    >
      <div>
        <h3 className={heading}>Como a conta foi feita</h3>
        <p>
          Cada município foi testado contra os cinco critérios do PL 5870/2026 com o dado oficial mais recente
          disponível por município. Só passa quem cumpre os cinco ao mesmo tempo.
        </p>
        <ul className={list}>
          <li>
            <b>Esgoto:</b> população total atendida com rede de esgotamento sanitário ÷ população total (SINISA,
            ano-base 2024; GTE0023 / DFE0001). Quem não informou em 2024 usa o SINISA 2023 e, depois, o SNIS 2022. Os{" "}
            {fmt(stats.esgNoData)} municípios sem dado em nenhuma dessas edições contam como 0%.
          </li>
          <li>
            <b>Água:</b> população total atendida com abastecimento de água ÷ população total (SINISA 2024; GTA0019 /
            DFE0001), com a mesma regra de lacunas: SINISA 2023 e SNIS 2022.
          </li>
        </ul>
      </div>
      <div>
        <h3 className={heading}>Demais critérios</h3>
        <ul className={list}>
          <li>
            <b>Atenção Primária:</b> cobertura potencial da APS, e-Gestor/Ministério da Saúde, competência 08/2026
            (valores acima de 100% contam como 100%).
          </li>
          <li>
            <b>Ideb:</b> anos iniciais do ensino fundamental, edição 2025 (INEP), rede pública. Onde a rede pública não
            tem nota divulgada, vale a rede municipal.
          </li>
          <li>
            <b>Favelas:</b> população residente em Favelas e Comunidades Urbanas (IBGE, Censo 2022, SIDRA tabela 9884) ÷
            população do Censo 2022. {fmt(stats.withFavelas)} municípios têm favela mapeada; {fmt(stats.failFav)} passam
            de 5% da população.
          </li>
        </ul>
      </div>
      <div>
        <h3 className={heading}>Limites</h3>
        <p>
          O texto do PL ainda pode definir fonte e ano de cada indicador. Com outra edição dos dados, o número muda:
          usando o Ideb 2023 no lugar do 2025, sobram 64 cidades. O retrato não muda: quase ninguém passa, e o esgoto é
          o que mais derruba.
        </p>
        <p>
          Sem resposta ao sistema nacional de saneamento não quer dizer, necessariamente, que não exista rede: o
          município pode não ter informado. Mas sem o dado ele também não comprova a meta.
        </p>
        <p>O mapa usa a malha municipal vigente do IBGE (API de malhas, qualidade mínima), com os 5.571 municípios.</p>
        <h3 className={heading}>Fontes</h3>
        <ul className={list}>
          {SOURCES.map((s) => (
            <li key={s.href}>
              <a href={s.href} target="_blank" rel="noreferrer">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
