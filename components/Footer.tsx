import { BrandMark } from "./Header";

const SECTIONS = [
  { label: "Mapa", href: "#mapa" },
  { label: "O argumento", href: "#argumento" },
  { label: "Gestão e incentivos", href: "#gestao" },
  { label: "Metodologia", href: "#metodologia" },
];

const DATA = [
  { label: "Saneamento", source: "SINISA 2024 ou último dado", href: "https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa" },
  { label: "Atenção Primária", source: "e-Gestor APS, 08/2026", href: "https://relatorioaps.saude.gov.br/" },
  { label: "Educação", source: "Inep, Ideb 2025", href: "https://www.gov.br/inep/pt-br/areas-de-atuacao/pesquisas-estatisticas-e-indicadores/ideb/resultados" },
  { label: "População e favelas", source: "IBGE, Censo 2022", href: "https://sidra.ibge.gov.br/tabela/9884" },
];

const AUTHOR = [
  { label: "romulodm.dev", href: "https://romulodm.dev" },
  { label: "Instagram @romulo_dmr", href: "https://www.instagram.com/romulo_dmr/" },
];

export function Footer() {
  return (
    <footer className="site-foot">
      <div className="foot-grid">
        <div className="foot-brand">
          <div className="brand">
            <BrandMark size={20} />
            responsabilidade gerencial
          </div>
          <p>
            Os cinco critérios do PL 5870/2026 aplicados aos 5.571 municípios brasileiros, com os dados públicos mais
            recentes de saneamento, saúde, educação e moradia.
          </p>
        </div>

        <nav className="foot-col" aria-label="Seções do site">
          <h2>Seções</h2>
          <ul>
            {SECTIONS.map((s) => (
              <li key={s.href}>
                <a href={s.href}>{s.label}</a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="foot-col">
          <h2>Dados</h2>
          <ul>
            {DATA.map((d) => (
              <li key={d.label}>
                <a href={d.href} target="_blank" rel="noreferrer">
                  <span>{d.label}</span>
                  <small>{d.source}</small>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="foot-col">
          <h2>Autor</h2>
          <p className="foot-author">
            Feito por Romulo, mestrando em Engenharia de Computação na FURG.
          </p>
          <ul>
            {AUTHOR.map((a) => (
              <li key={a.href}>
                <a href={a.href} target="_blank" rel="noreferrer">
                  {a.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="foot-bottom">
        <span>© 2026 Romulo · Projeto independente</span>
        <span>Malha municipal: IBGE · Bandeiras: Pierre Lapalu (CC0)</span>
      </div>
    </footer>
  );
}
