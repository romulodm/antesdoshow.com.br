import type { ReactNode } from "react";
import { BASE_PATH } from "@/lib/constants";
import { fmt } from "@/lib/format";
import type { Municipality } from "@/lib/municipality";
import type { Stats } from "@/lib/stats";
import type { Ranking } from "@/lib/world";
import { Incentives } from "./Incentives";
import { ShareButton } from "./ShareButton";
import { Kicker, pillClass } from "./ui";

type Path = { title: string; body: ReactNode; against: ReactNode };

/** One path in the debate: what it is, where it already exists, and the usual objection. */
function PathItem({ n, p }: { n: number; p: Path }) {
  return (
    <li className="grid grid-cols-[44px_1fr] gap-x-3 border-t border-line pt-4">
      <span className="font-display text-[30px] leading-none text-manifest tabular-nums">
        {String(n).padStart(2, "0")}
      </span>
      <div>
        <h3 className="mb-1.5 text-[17px] leading-snug font-semibold">{p.title}</h3>
        <p className="text-[14.5px] leading-[1.6] text-[#d0d0cd]">{p.body}</p>
        <p className="mt-1.5 text-[14px] leading-[1.55] text-muted">
          <b className="font-semibold text-soft">Ponto contra:</b> {p.against}
        </p>
      </div>
    </li>
  );
}

/**
 * "Caminhos em debate": the bill and other ways to tie public money to results, each with where it
 * already exists and the usual objection, followed by the mechanisms already working in Brazil. The site
 * recommends none of them. Figures come from the data.
 */
export function Manifesto({
  stats,
  municipalities,
  sewageRank,
}: {
  stats: Stats;
  municipalities: Municipality[];
  /** Brazil's position in safely managed sanitation among countries. */
  sewageRank: Ranking;
}) {
  const paths: Path[] = [
    {
      title: "Condicionar shows a metas (PL 5870/2026)",
      body: (
        <>
          A prefeitura só paga show com dinheiro público se a cidade cumprir as cinco metas. Hoje, cumprem{" "}
          {fmt(stats.pass)} de {fmt(stats.total)} cidades.
        </>
      ),
      against: (
        <>na prática, proíbe quase todo o país, e a cidade fica sem show por um indicador que leva anos para mudar.</>
      ),
    },
    {
      title: "Teto de gasto com festas",
      body: (
        <>
          Em vez de proibir, limitar o gasto com shows a uma fração da receita, que pode ser mais apertada para quem
          está longe das metas. O TCE de Pernambuco já emite alerta quando as contratações artísticas passam de 3% da
          receita corrente líquida em 12 meses.
        </>
      ),
      against: <>qualquer percentual é arbitrário, e cidades turísticas arrecadam com as próprias festas.</>,
    },
    {
      title: "Meta pública para todo município",
      body: (
        <>
          Esgoto, água, Atenção Primária e alfabetização com metas anuais, publicadas e medidas do mesmo jeito em todo o
          país. O Marco Legal do Saneamento já fixa metas para 2033.
        </>
      ),
      against: <>uma meta única ignora o ponto de partida de cada cidade e o tamanho do orçamento dela.</>,
    },
    {
      title: "Repasse que segue o resultado",
      body: (
        <>
          Parte do ICMS e das transferências distribuída pela melhora dos indicadores. O Ceará faz isso na educação
          desde 2007, e o Fundeb VAAR premia quem melhora, não só quem já chegou.
        </>
      ),
      against: (
        <>pode tirar dinheiro de quem mais precisa e incentivar a maquiar indicadores em vez de melhorar o serviço.</>
      ),
    },
    {
      title: "Sem dado, sem repasse",
      body: (
        <>
          A lei já condiciona o dinheiro federal de saneamento ao envio de dados ao SINISA (art. 50 da Lei 11.445), mas{" "}
          {fmt(stats.esgNoData)} municípios não informam quanto da população tem esgoto. A proposta é aplicar a regra de
          fato e estendê-la a outras transferências.
        </>
      ),
      against: <>pune a população por uma falha da administração e pode travar obras já em andamento.</>,
    },
    {
      title: "Orçamento plurianual para infraestrutura",
      body: (
        <>
          Rede de esgoto leva mais de um mandato para ficar pronta. Investimento com carteira de projetos e protegido de
          cortes até as metas de 2033.
        </>
      ),
      against: <>engessa o orçamento e reduz a margem de cada novo governo para mudar prioridades.</>,
    },
    {
      title: "Consórcios regionais",
      body: (
        <>
          Blocos de municípios, já previstos no Marco Legal, para que uma cidade de 5 mil habitantes não precise
          construir sozinha uma estação de tratamento.
        </>
      ),
      against: <>tira autonomia do município e depende de acordo entre prefeituras com interesses diferentes.</>,
    },
    {
      title: "Transparência lado a lado",
      body: (
        <>
          Na mesma página da prefeitura, quanto foi para festas e quanto foi, por habitante, para esgoto, água, saúde e
          escola.
        </>
      ),
      against: <>a comparação engana: obra é investimento de anos, e festa é despesa do ano.</>,
    },
  ];

  return (
    <section id="manifesto" aria-labelledby="h-manifesto" className="mx-auto mt-14 max-w-[1180px] px-[18px]">
      <Kicker tone="manifest">Caminhos em debate</Kicker>
      <h2
        id="h-manifesto"
        className="mb-5 font-display text-[clamp(28px,3.6vw,44px)] leading-[1.08] font-semibold tracking-[-0.02em] text-balance"
      >
        Outras formas de ligar dinheiro público a resultado
      </h2>
      <div className="grid max-w-[68ch] gap-4 text-[17px] leading-[1.6] text-body [&_strong]:text-ink">
        <p>
          O projeto de lei é uma resposta a uma pergunta maior: como fazer as prefeituras melhorarem os serviços
          básicos? Hoje, <strong>{fmt(stats.failEsg)} municípios</strong> não coletam o esgoto de 90% da população, e,
          entre {sewageRank.total} países, o Brasil é o {sewageRank.position}º em saneamento.
        </p>
        <p>
          Abaixo estão o próprio projeto e outras propostas que aparecem nesse debate, cada uma com o principal ponto
          contra. Algumas já existem em parte do país. A lista não segue ordem de preferência, e o site não recomenda
          nenhuma.
        </p>
      </div>

      <ol className="mt-9 grid list-none grid-cols-1 gap-x-10 gap-y-6 p-0 md:grid-cols-2">
        {paths.map((p, i) => (
          <PathItem key={p.title} n={i + 1} p={p} />
        ))}
      </ol>

      <h3 className="mt-14 mb-1.5 font-display text-[clamp(22px,2.6vw,30px)] leading-[1.15] font-semibold tracking-[-0.01em]">
        O que já existe no Brasil
      </h3>
      <p className="mb-6 max-w-[68ch] text-[15px] text-muted">
        Mecanismos que já ligam dinheiro a resultado em algumas áreas, com os números de cada um.
      </p>
      <Incentives stats={stats} municipalities={municipalities} />

      <div className="mt-8 flex flex-col gap-4 rounded-[14px] border border-line bg-panel p-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-[60ch] text-[16px] leading-normal text-ink">Cada cidade tem os seus números no mapa.</p>
        <div className="flex shrink-0 gap-2">
          <a className={pillClass("md")} href={`${BASE_PATH}/`}>
            Ver a minha cidade
          </a>
          <ShareButton />
        </div>
      </div>
    </section>
  );
}
