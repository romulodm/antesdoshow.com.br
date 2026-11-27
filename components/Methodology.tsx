/** Sources cited on /metodologia, grouped. (The methodology itself lives on that page only.) */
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
