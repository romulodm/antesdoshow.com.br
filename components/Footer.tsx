import { BASE_PATH } from "@/lib/constants";
import { Brand } from "./Header";

// Absolute links, so they also work from /dados.
const SECTIONS = [
  { label: "Mapa", href: `${BASE_PATH}/#mapa` },
  { label: "O argumento", href: `${BASE_PATH}/#argumento` },
  { label: "O Brasil no mundo", href: `${BASE_PATH}/#mundo` },
  { label: "Manifesto", href: `${BASE_PATH}/#manifesto` },
  { label: "Metodologia", href: `${BASE_PATH}/#metodologia` },
  { label: "Baixar os dados", href: `${BASE_PATH}/dados` },
];

const DATA = [
  {
    label: "Saneamento",
    source: "SINISA 2024 ou último dado",
    href: "https://www.gov.br/cidades/pt-br/acesso-a-informacao/acoes-e-programas/saneamento/sinisa",
  },
  { label: "Atenção Primária", source: "e-Gestor APS, 08/2026", href: "https://relatorioaps.saude.gov.br/" },
  {
    label: "Educação",
    source: "Inep, Ideb 2025",
    href: "https://www.gov.br/inep/pt-br/areas-de-atuacao/pesquisas-estatisticas-e-indicadores/ideb/resultados",
  },
  { label: "População e favelas", source: "IBGE, Censo 2022", href: "https://sidra.ibge.gov.br/tabela/9884" },
  { label: "Outros países", source: "OMS, Unicef e Banco Mundial", href: "https://washdata.org/data" },
];

const AUTHOR = [
  { label: "romulodm.dev", href: "https://romulodm.dev" },
  { label: "Instagram @romulo_dmr", href: "https://www.instagram.com/romulo_dmr/" },
];

function ColumnTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mt-0.5 mb-3 text-[11px] font-semibold tracking-[0.08em] text-ink uppercase">{children}</h2>;
}

const linkList = "grid list-none gap-[9px] p-0";
const footLink = "group text-muted no-underline transition-colors hover:text-ink";

export function Footer() {
  return (
    <footer className="mt-6 border-t border-line bg-[#0e0e10] text-[13px] text-muted">
      <div className="mx-auto grid max-w-[1180px] grid-cols-1 gap-8 px-[18px] pt-9 pb-7 xs:grid-cols-2 md:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]">
        <div className="xs:col-span-full md:col-span-1">
          <Brand className="text-base text-ink" />
          <p className="mt-3 max-w-[38ch] leading-[1.55]">
            Os cinco critérios do PL 5870/2026 aplicados aos 5.571 municípios brasileiros, com os dados públicos mais
            recentes de saneamento, saúde, educação e moradia.
          </p>
        </div>

        <nav aria-label="Seções do site">
          <ColumnTitle>Seções</ColumnTitle>
          <ul className={linkList}>
            {SECTIONS.map((s) => (
              <li key={s.href}>
                <a className={footLink} href={s.href}>
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <ColumnTitle>Dados</ColumnTitle>
          <ul className={linkList}>
            {DATA.map((d) => (
              <li key={d.label}>
                <a className={footLink} href={d.href} target="_blank" rel="noreferrer">
                  <span className="block text-soft group-hover:text-ink">{d.label}</span>
                  <small className="mt-px block text-xs">{d.source}</small>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <ColumnTitle>Autor</ColumnTitle>
          <p className="mb-2.5 leading-normal">Feito por Romulo, mestrando em Engenharia de Computação na FURG.</p>
          <ul className={linkList}>
            {AUTHOR.map((a) => (
              <li key={a.href}>
                <a className={footLink} href={a.href} target="_blank" rel="noreferrer">
                  {a.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mx-[18px] flex flex-col justify-between gap-x-4 gap-y-2 border-t border-line pt-3.5 pb-[22px] text-xs xs:flex-row xs:flex-wrap xl:mx-auto xl:max-w-[1144px]">
        <span>© 2026 Romulo · Projeto independente</span>
        <span>Malha municipal: IBGE · Bandeiras: Pierre Lapalu (CC0) e HatScripts (MIT)</span>
      </div>
    </footer>
  );
}
