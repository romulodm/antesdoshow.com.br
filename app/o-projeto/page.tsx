import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Footer } from "@/components/Footer";
import { Brand } from "@/components/Header";
import { PLStatusCard } from "@/components/projeto/PLStatusCard";
import { Kicker, pillClass } from "@/components/ui";
import { BASE_PATH } from "@/lib/constants";
import { PL_EMENTA, PL_PAGE, PL_TEXT } from "@/lib/plInfo";
import { SITE_NAME } from "@/lib/site";

const description =
  "O que o PL 5870/2026 exige para contratar artistas com dinheiro público, o que fica em aberto no texto e o que este site mede.";

export const metadata: Metadata = {
  title: `O projeto de lei · ${SITE_NAME}`,
  description,
  openGraph: { title: `O projeto de lei · ${SITE_NAME}`, description, type: "article", locale: "pt_BR" },
};

const ext = { target: "_blank", rel: "noreferrer" } as const;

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

/** One requirement of the bill: number, title, explanation. */
function Requirement({
  n,
  title,
  children,
  mapped = false,
}: {
  n: number;
  title: string;
  children: ReactNode;
  mapped?: boolean;
}) {
  return (
    <li
      className={`grid grid-cols-[28px_minmax(0,1fr)] gap-x-3 rounded-[10px] border px-4 py-3 ${
        mapped ? "border-yes/60 bg-yes/5" : "border-line"
      }`}
    >
      <span className="font-display text-[18px] leading-[1.4] font-semibold text-muted tabular-nums">{n}</span>
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
          <b className="text-[15.5px] text-ink">{title}</b>
          {mapped && (
            <a href={`${BASE_PATH}/#mapa`} className="text-[12px] font-semibold text-yes no-underline hover:underline">
              É o que o mapa do site mede ›
            </a>
          )}
        </div>
        <div className="mt-1 text-[14.5px] leading-[1.6] text-body">{children}</div>
      </div>
    </li>
  );
}

export default function ProjectPage() {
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

      <main className="mx-auto max-w-[76ch] px-[18px] pt-10 pb-6">
        <Kicker tone="world">O projeto de lei</Kicker>
        <h1 className="mt-2 mb-4 font-display text-[clamp(30px,4vw,44px)] leading-[1.1] font-semibold tracking-[-0.01em] text-ink">
          O que diz o PL 5870/2026
        </h1>
        <p className="mt-0 mb-5 text-[17px] leading-[1.6] text-body">
          Apresentado pelo deputado Kim Kataguiri (Missão-SP), o projeto muda a Lei de Licitações (Lei 14.133/2021) para
          pôr condições à contratação de artistas com dinheiro público. A ementa oficial:
        </p>
        <blockquote className="m-0 mb-6 border-l-2 border-line-strong pl-4 font-display text-[18px] leading-[1.5] text-ink">
          {PL_EMENTA}
        </blockquote>

        <div className="mb-10 grid gap-4 rounded-[12px] border border-line bg-panel px-5 py-4">
          <PLStatusCard />
          <div className="flex flex-wrap gap-2">
            <a
              href={PL_TEXT}
              {...ext}
              className={pillClass(
                "md",
                "border-transparent bg-[#fafaf9] text-[#0b0b0c] hover:border-transparent hover:bg-white",
              )}
            >
              Ler o texto completo na Câmara ↗
            </a>
            <a href={PL_PAGE} {...ext} className={pillClass()}>
              Acompanhar a tramitação ↗
            </a>
          </div>
        </div>

        <Section id="exigencias" title="O que o projeto exige">
          <p className="m-0">
            Para contratar um artista sem licitação, o órgão público teria de cumprir todas as condições abaixo ao mesmo
            tempo. Falhar em uma basta para impedir a contratação.
          </p>
          <ol className="m-0 grid list-none gap-2.5 p-0">
            <Requirement n={1} title="Precatórios em dia">
              Estar em dia com o pagamento de precatórios, as dívidas reconhecidas pela Justiça, no regime previsto na
              Constituição.
            </Requirement>
            <Requirement n={2} title="Dinheiro para o custo total">
              Ter orçamento e caixa para o custo inteiro do evento, sem comprometer despesas obrigatórias nem serviços
              públicos essenciais.
            </Requirement>
            <Requirement n={3} title="Justificativa de interesse público">
              Explicar, de forma fundamentada, o objetivo cultural, turístico, social ou econômico da contratação.
            </Requirement>
            <Requirement n={4} title="Transparência antes do show">
              Publicar antes, em site oficial, o valor total do evento, o cachê do artista, as despesas acessórias e de
              onde vem o dinheiro.
            </Requirement>
            <Requirement n={5} title="Metas na cidade do show" mapped>
              A cidade onde o show acontece precisa cumprir cinco metas, não importa quem contrate (prefeitura, estado
              ou União):
              <ul className="mt-1.5 mb-0 grid list-disc gap-0.5 pl-5">
                <li>rede de esgoto para pelo menos 90% da população;</li>
                <li>água potável para pelo menos 90% da população;</li>
                <li>
                  equipes de Atenção Primária à Saúde cobrindo pelo menos 80% da população, pelo indicador oficial do
                  Ministério da Saúde;
                </li>
                <li>
                  Ideb de pelo menos 7,0 nos anos iniciais da rede pública municipal, no último resultado do Inep;
                </li>
                <li>menos de 5% dos moradores em favelas e comunidades urbanas, pela classificação do IBGE.</li>
              </ul>
            </Requirement>
            <Requirement n={6} title="Artista sem atuação político-partidária">
              Nos cinco anos anteriores, o artista não pode ter sido filiado a partido nem ter manifestado publicamente
              apoio ou oposição a partido, político eleito, candidato ou política pública.
            </Requirement>
          </ol>
        </Section>

        <Section id="alcance" title="Até onde as regras vão">
          <ul className="m-0 grid list-disc gap-1.5 pl-5">
            <li>As mesmas exigências valem também quando o artista é contratado com licitação.</li>
            <li>
              Valem para contratos de produção, promoção ou organização de eventos com shows pagos, no todo ou em parte,
              com dinheiro público, mesmo quando é uma produtora que contrata o artista.
            </li>
            <li>A comprovação precisa estar no processo antes de a despesa ser autorizada.</li>
            <li>Fica proibido dividir a despesa ou usar intermediários para escapar das exigências.</li>
            <li>A lei passa a valer na data em que for publicada.</li>
          </ul>
        </Section>

        <Section id="em-aberto" title="O que o texto deixa em aberto">
          <ul className="m-0 grid list-disc gap-1.5 pl-5">
            <li>Não prevê punição específica para quem descumprir, nem exceções, como festas tradicionais.</li>
            <li>
              Para esgoto e água, não diz qual fonte nem qual ano usar. A escolha muda a lista de cidades: veja{" "}
              <a href={`${BASE_PATH}/metodologia#sensibilidade`}>&quot;E se a regra fosse outra?&quot;</a> na
              metodologia.
            </li>
            <li>
              No texto apresentado, dois incisos aparecem com o número IV; o requisito sobre o artista é o segundo
              deles.
            </li>
          </ul>
        </Section>

        <Section id="justificativa" title="Os argumentos do autor">
          <p className="m-0">Em resumo, a justificativa que acompanha o projeto diz que:</p>
          <ul className="m-0 grid list-disc gap-1.5 pl-5">
            <li>
              ser legal contratar sem licitação não basta: o gasto também precisa ser legítimo, econômico e de interesse
              público, como pede o Art. 37 da Constituição;
            </li>
            <li>
              dinheiro público não deveria pagar show enquanto o ente deve precatórios ou falha em serviços essenciais;
            </li>
            <li>
              os dados do Censo 2022 sobre favelas e as falhas em saneamento, saúde e educação justificam exigir um
              mínimo de infraestrutura;
            </li>
            <li>
              shows podem ser bancados pela iniciativa privada; quando o dinheiro é público, o gasto deve seguir as
              necessidades mais urgentes da cidade;
            </li>
            <li>
              a restrição à atuação política do artista protege a impessoalidade e evita que o dinheiro público favoreça
              artistas alinhados a governos;
            </li>
            <li>estender as regras à licitação e às produtoras fecha brechas.</li>
          </ul>
          <p className="m-0 text-[14px] text-muted">
            Este é um resumo. Os argumentos completos estão no{" "}
            <a href={PL_TEXT} {...ext}>
              texto do projeto
            </a>
            .
          </p>
        </Section>

        <Section id="o-site" title="O que este site mede">
          <p className="m-0">
            O mapa testa só a exigência 5, as metas da cidade onde o show acontece, para os 5.571 municípios. Ele não
            verifica precatórios, orçamento, transparência nem a atuação política dos artistas, porque não há base
            nacional pública com esses dados para todas as cidades. A seção de shows mostra quanto cada prefeitura
            publicou em contratos de artistas no PNCP.
          </p>
          <p className="m-0">
            Uma diferença a registrar: o texto pede o Ideb da rede pública municipal; o site usa a rede pública como um
            todo, e a municipal onde a pública não tem nota. Os detalhes de cada escolha estão na{" "}
            <a href={`${BASE_PATH}/metodologia`}>metodologia</a>.
          </p>
        </Section>
      </main>

      <Footer />
    </>
  );
}
