import type { ReactNode } from "react";
import { BASE_PATH } from "@/lib/constants";
import { fmt } from "@/lib/format";
import type { Municipality } from "@/lib/municipality";
import type { Stats } from "@/lib/stats";
import type { Ranking } from "@/lib/world";
import { Incentives } from "./Incentives";
import { ShareButton } from "./ShareButton";
import { Kicker, pillClass } from "./ui";

type Principle = { title: string; body: ReactNode };

/** One numbered commitment of the manifesto. */
function PrincipleItem({ n, p }: { n: number; p: Principle }) {
  return (
    <li className="grid grid-cols-[44px_1fr] gap-x-3 border-t border-line pt-4">
      <span className="font-display text-[30px] leading-none text-manifest tabular-nums">
        {String(n).padStart(2, "0")}
      </span>
      <div>
        <h3 className="mb-1.5 text-[17px] leading-snug font-semibold">{p.title}</h3>
        <p className="text-[14.5px] leading-[1.6] text-[#d0d0cd]">{p.body}</p>
      </div>
    </li>
  );
}

/**
 * "Manifesto": the site's proposal for a policy of goals and infrastructure investment,
 * followed by the mechanisms that already work in Brazil as evidence. Figures come from the data.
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
  const principles: Principle[] = [
    {
      title: "Meta pública para todo município",
      body: (
        <>
          Esgoto, água, Atenção Primária e alfabetização com metas anuais, publicadas e medidas do mesmo jeito em todo o
          país. Sem número público, não há o que cobrar.
        </>
      ),
    },
    {
      title: "Dinheiro segue resultado",
      body: (
        <>
          Parte do ICMS e das transferências federais distribuída pela melhora dos indicadores, como o Ceará faz desde
          2007 na educação. O próximo passo é um ICMS do Saneamento com peso parecido: hoje ele só existe em versão
          pequena, dentro do ICMS Ecológico de alguns estados.
        </>
      ),
    },
    {
      title: "Premiar quem melhora, não só quem já chegou",
      body: (
        <>
          A cidade que saiu de 30% para 70% de esgoto coletado merece mais do que a que ficou parada. A régua olha a
          evolução, como o VAAR já faz no Fundeb.
        </>
      ),
    },
    {
      title: "Infraestrutura com orçamento de Estado, não de mandato",
      body: (
        <>
          Rede de esgoto leva mais de um mandato para ficar pronta. Investimento plurianual, com carteira de projetos e
          protegido de cortes, até cumprir as metas do Marco Legal em 2033.
        </>
      ),
    },
    {
      title: "Sem dado, sem dinheiro",
      body: (
        <>
          A lei já condiciona o dinheiro federal de saneamento ao envio de dados ao SINISA (art. 50 da Lei 11.445), mas{" "}
          {fmt(stats.esgNoData)} municípios não informam quanto da população tem esgoto. A regra precisa valer na
          prática e se estender a toda transferência voluntária.
        </>
      ),
    },
    {
      title: "Festa com teto, não com proibição",
      body: (
        <>
          Gasto com shows limitado a uma fração da receita, mais apertada quanto mais longe a cidade estiver das metas.
          Pernambuco já dá o parâmetro: o TCE emite alerta quando as contratações artísticas passam de 3% da receita
          corrente líquida em 12 meses.
        </>
      ),
    },
    {
      title: "Escala para a cidade pequena",
      body: (
        <>
          Consórcios e blocos regionais, já previstos no Marco Legal, para que um município de 5 mil habitantes não
          precise construir sozinho uma estação de tratamento.
        </>
      ),
    },
    {
      title: "Transparência lado a lado",
      body: (
        <>
          Na mesma página da prefeitura: quanto foi para festa e quanto foi, por habitante, para esgoto, água, saúde e
          escola.
        </>
      ),
    },
  ];

  return (
    <section id="manifesto" aria-labelledby="h-manifesto" className="mx-auto mt-14 max-w-[1180px] px-[18px]">
      <Kicker tone="manifest">Uma proposta</Kicker>
      <h2
        id="h-manifesto"
        className="mb-5 font-display text-[clamp(28px,3.6vw,44px)] leading-[1.08] font-semibold tracking-[-0.02em] text-balance"
      >
        Primeiro o básico. Com meta, prazo e dinheiro.
      </h2>
      <div className="grid max-w-[68ch] gap-4 text-[17px] leading-[1.6] text-body [&_strong]:text-ink">
        <p>
          O Brasil discute se a prefeitura pode pagar show. A pergunta que importa é outra: por que{" "}
          <strong>{fmt(stats.failEsg)} municípios</strong> ainda não coletam o esgoto de 90% da população, e{" "}
          {fmt(stats.esgNoData)} nem informam ao sistema nacional quanto coletam? Entre {sewageRank.total} países, o
          Brasil é o {sewageRank.position}º em saneamento.
        </p>
        <p>
          Proibir festa não põe um metro de cano no chão. O que muda uma cidade é meta pública, dinheiro amarrado a
          resultado e investimento que dura mais do que um mandato. Uma política de responsabilidade gerencial, como a
          fiscal que já existe, para infraestrutura, saneamento, saúde e educação.
        </p>
      </div>

      <ol className="mt-9 grid list-none grid-cols-1 gap-x-10 gap-y-6 p-0 md:grid-cols-2">
        {principles.map((p, i) => (
          <PrincipleItem key={p.title} n={i + 1} p={p} />
        ))}
      </ol>

      <h3 className="mt-14 mb-1.5 font-display text-[clamp(22px,2.6vw,30px)] leading-[1.15] font-semibold tracking-[-0.01em]">
        Não é utopia: já funciona aqui
      </h3>
      <p className="mb-6 max-w-[68ch] text-[15px] text-muted">
        O Brasil já premia resultado em algumas áreas, e funcionou. Falta levar a mesma lógica para o esgoto.
      </p>
      <Incentives stats={stats} municipalities={municipalities} />

      <div className="mt-8 flex flex-col gap-4 rounded-[14px] border border-manifest/40 bg-manifest/10 p-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-[60ch] text-[16px] leading-normal text-ink">
          Concorda? Mande para o seu prefeito, vereador e deputado. Cada cidade tem o seu número no mapa.
        </p>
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
