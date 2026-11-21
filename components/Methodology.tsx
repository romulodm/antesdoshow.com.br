import { fmt } from "@/lib/format";
import type { Stats } from "@/lib/stats";

const SOURCES = [
  {
    label: "Correio da Manhã: PL 5870/2026",
    href: "https://www.correiodamanha.com.br/nacional/sao-paulo/estado-de-sao-paulo/2026/11/335892-projeto-de-lei-na-camara-pode-restringir-shows-pagos-por-prefeituras.html",
  },
  { label: "SINISA, Ministério das Cidades", href: "https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa" },
  { label: "Relatórios públicos da APS (e-Gestor)", href: "https://relatorioaps.saude.gov.br/" },
  { label: "INEP, resultados do Ideb", href: "https://www.gov.br/inep/pt-br/areas-de-atuacao/pesquisas-estatisticas-e-indicadores/ideb/resultados" },
  { label: "IBGE, Favelas e Comunidades Urbanas", href: "https://www.ibge.gov.br/geociencias/organizacao-do-territorio/tipologias-do-territorio/15788" },
  { label: "IBGE, API de malhas territoriais", href: "https://servicodados.ibge.gov.br/api/docs/malhas?versao=4" },
];

export function Methodology({ stats }: { stats: Stats }) {
  return (
    <section className="meth" id="metodologia" aria-label="Metodologia">
      <div>
        <h3>Como a conta foi feita</h3>
        <p>
          Cada município foi testado contra os cinco critérios do PL 5870/2026 com o dado oficial mais recente
          disponível por município. Só passa quem cumpre os cinco ao mesmo tempo.
        </p>
        <ul>
          <li>
            <b>Esgoto:</b> população total atendida com rede de esgotamento sanitário ÷ população total (SINISA, ano-base
            2024; códigos GTE0023 / DFE0001). Municípios sem rede pública declarada contam como 0%.
          </li>
          <li>
            <b>Água:</b> população total atendida com abastecimento de água ÷ população total (SINISA 2024; GTA0019 /
            DFE0001). Lacunas preenchidas com o recorte de prestadores regionais e, depois, com 2023.
          </li>
        </ul>
      </div>
      <div>
        <h3>Demais critérios</h3>
        <ul>
          <li>
            <b>Atenção Primária:</b> cobertura potencial da APS, e-Gestor/Ministério da Saúde, competência 08/2026
            (valores acima de 100% contam como 100%).
          </li>
          <li>
            <b>Ideb:</b> anos iniciais do ensino fundamental, edição 2025 (INEP), rede pública. Onde a rede pública não
            tem nota divulgada, vale a rede municipal.
          </li>
          <li>
            <b>Favelas:</b> Censo 2022, Favelas e Comunidades Urbanas. {fmt(stats.withFavelas)} municípios têm ao menos
            uma favela mapeada. O percentual foi conferido nos que passam nos outros quatro critérios: Foz do Iguaçu tem
            8,0% (barrada) e Cascavel 2,1%. Rio Verde, Apucarana, Cambé e Pato Branco têm de 1 a 3 favelas pequenas e
            foram tratadas como abaixo de 5%.
          </li>
        </ul>
      </div>
      <div>
        <h3>Limites</h3>
        <p>
          O texto do PL ainda pode definir fonte e ano de cada indicador. Com outra edição dos dados, o número muda:
          usando o Ideb 2023 no lugar do 2025, sobram cerca de 60 cidades. O retrato não muda: quase ninguém passa, e o
          esgoto é o que mais derruba.
        </p>
        <p>
          Nos cenários personalizados, cidades com favela mapeada cujo percentual não foi conferido contam como
          aprovadas nesse critério e aparecem marcadas como &quot;a conferir&quot;.
        </p>
        <p>O mapa usa a malha municipal vigente do IBGE (API de malhas, qualidade mínima), com os 5.571 municípios.</p>
        <h3>Fontes</h3>
        <ul>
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
