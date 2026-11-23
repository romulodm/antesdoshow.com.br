import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/site";
import { Footer } from "@/components/Footer";
import { Brand } from "@/components/Header";
import { Kicker, pillClass } from "@/components/ui";
import manifest from "@/data/dados_manifest.json";
import { BASE_PATH } from "@/lib/constants";
import { fmt } from "@/lib/format";
import { readShowsManifest } from "@/lib/showsManifest";

const description =
  "Todos os dados usados no site, em CSV e numa planilha: resultado por município, histórico, previsões, Censo e comparação entre países.";

export const metadata: Metadata = {
  title: `Dados · ${SITE_NAME}`,
  description,
  openGraph: { title: `Dados · ${SITE_NAME}`, description, type: "website", locale: "pt_BR" },
};

const FILES = `${BASE_PATH}/arquivos`;

/** "715 KB", "3,2 MB". */
function size(bytes: number): string {
  if (bytes >= 1e6) return `${(bytes / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`;
  return `${Math.max(1, Math.round(bytes / 1e3)).toLocaleString("pt-BR")} KB`;
}

function DownloadIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path
        d="M12 4v11m0 0 4.5-4.5M12 15l-4.5-4.5M5 19h14"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Bundle({ href, title, detail, primary }: { href: string; title: string; detail: string; primary?: boolean }) {
  return (
    <a
      href={href}
      download
      className={`group flex items-start gap-3 rounded-[14px] border p-4 no-underline transition-colors ${
        primary ? "border-yes/40 bg-yes/10 hover:border-yes" : "border-line bg-panel hover:border-line-strong"
      }`}
    >
      <span className={`mt-0.5 ${primary ? "text-yes" : "text-soft"}`}>
        <DownloadIcon />
      </span>
      <span>
        <b className="block text-[15px] font-semibold text-ink">{title}</b>
        <small className="mt-0.5 block text-[12.5px] leading-[1.45] text-muted">{detail}</small>
      </span>
    </a>
  );
}

export default function DataPage() {
  const shows = readShowsManifest();
  const files = shows ? [...manifest.arquivos, { ...shows.arquivo, semanal: shows.atualizado_em }] : manifest.arquivos;
  const generated = new Date(`${manifest.gerado_em}T12:00:00`).toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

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

      <main className="mx-auto max-w-[1180px] px-[18px] pt-10 pb-6">
        <Kicker tone="world">Para conferir</Kicker>
        <h1 className="mt-2 mb-3 font-display text-[clamp(30px,4vw,44px)] leading-[1.1] font-semibold tracking-[-0.01em] text-ink">
          Os dados do site
        </h1>
        <p className="max-w-[64ch] text-[16px] leading-[1.6] text-body">
          Tudo o que o mapa, os gráficos e as previsões usam, tabela por tabela, com o dicionário de colunas e a fonte
          de cada uma. Gerado em {generated} pelo mesmo script que gera o site.
        </p>

        <div className="mt-7 grid gap-3 md:grid-cols-3">
          <Bundle
            primary
            href={`${FILES}/dados-completos.zip`}
            title={`Baixar tudo (.zip, ${size(manifest.zip_bytes)})`}
            detail="Todos os CSVs, a planilha e o LEIA-ME com o dicionário de colunas."
          />
          <Bundle
            href={`${FILES}/dados-completos.xlsx`}
            title={`Planilha (.xlsx, ${size(manifest.xlsx_bytes)})`}
            detail="Uma aba por tabela. A forma mais fácil de abrir no Excel em português."
          />
          <Bundle
            href={`${FILES}/LEIA-ME.txt`}
            title="LEIA-ME (.txt)"
            detail="Formato dos arquivos, colunas e fontes, em texto simples."
          />
        </div>

        <p className="mt-4 max-w-[80ch] text-[12.5px] leading-[1.55] text-muted">
          CSV em UTF-8, separador vírgula e decimal com ponto. Célula vazia é dado que a fonte não tem. Todas as tabelas
          de municípios usam o código IBGE de 7 dígitos (<code className="text-soft">cod_ibge</code>) para cruzar umas
          com as outras.
        </p>

        <h2 className="mt-10 mb-4 text-[11px] font-semibold tracking-[0.08em] text-ink uppercase">
          Um arquivo por vez
        </h2>
        <ul className="grid list-none gap-3 p-0">
          {files.map((f) => (
            <li key={f.arquivo} className="rounded-[14px] border border-line bg-panel p-4">
              <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
                <div className="min-w-0 flex-1 basis-[420px]">
                  <h3 className="m-0 text-[15px] font-semibold text-ink">{f.titulo}</h3>
                  <p className="mt-1 mb-0 max-w-[72ch] text-[13.5px] leading-[1.55] text-muted">{f.descricao}</p>
                  <p className="mt-1.5 mb-0 text-[12px] text-muted tabular-nums">
                    <code className="text-soft">{f.arquivo}</code> · {fmt(f.linhas)} linhas · {fmt(f.colunas)} colunas ·{" "}
                    {size(f.bytes)}
                    {"semanal" in f && (
                      <>
                        {" "}
                        · atualizado toda semana (última vez em{" "}
                        {new Date(`${f.semanal}T12:00:00`).toLocaleDateString("pt-BR")}), fora do .zip e da planilha
                      </>
                    )}
                  </p>
                </div>
                <a href={`${FILES}/${f.arquivo}`} download className={pillClass("md", "no-underline")}>
                  <DownloadIcon /> Baixar CSV
                </a>
              </div>

              <details className="group mt-3 border-t border-line pt-2.5">
                <summary className="cursor-pointer text-[12.5px] text-soft select-none hover:text-ink">
                  Colunas e fontes
                </summary>
                <div className="mt-2.5 grid gap-5 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
                  <dl className="m-0 grid grid-cols-[minmax(110px,max-content)_1fr] gap-x-4 gap-y-1.5 text-[12.5px] leading-[1.45]">
                    {f.dicionario.map((c) => (
                      <div key={c.coluna} className="contents">
                        <dt>
                          <code className="text-soft">{c.coluna}</code>
                        </dt>
                        <dd className="m-0 text-muted">{c.descricao}</dd>
                      </div>
                    ))}
                  </dl>
                  <div>
                    <div className="mb-1 text-[12px] text-ink">Fontes</div>
                    <ul className="m-0 grid list-none gap-1 p-0 text-[12.5px]">
                      {f.fontes.map((s) => (
                        <li key={s.url}>
                          <a className="text-muted hover:text-ink" href={s.url} target="_blank" rel="noreferrer">
                            {s.nome}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </details>
            </li>
          ))}
        </ul>

        <p className="mt-8 max-w-[80ch] text-[12.5px] leading-[1.55] text-muted">
          As bases originais (SINISA e SNIS, e-Gestor, Ideb, malhas do IBGE) são grandes demais para hospedar aqui e
          estão nos links de cada tabela. O código que transforma essas bases nos arquivos desta página é o{" "}
          <code className="text-soft">scripts/build_data.py</code>; a metodologia está na{" "}
          <a href={`${BASE_PATH}/#metodologia`}>página principal</a>.
        </p>
      </main>
      <Footer />
    </>
  );
}
