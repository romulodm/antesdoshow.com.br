import type { ReactNode } from "react";
import { dec1, fmt } from "@/lib/format";
import type { Municipality } from "@/lib/municipality";
import type { Stats } from "@/lib/stats";

type Tool = {
  area: string;
  name: string;
  body: ReactNode;
  figure: string;
  figureLabel: string;
  source: { label: string; href: string };
};

/** One existing incentive: area, name, headline figure, explanation and source. */
function ToolCard({ tool: t }: { tool: Tool }) {
  return (
    <div className="flex flex-col gap-2 rounded-[14px] border border-line bg-panel p-4">
      <div className="text-[11px] font-semibold tracking-[0.06em] text-muted uppercase">{t.area}</div>
      <h3 className="text-base font-semibold">{t.name}</h3>
      <div className="flex items-baseline gap-2 border-y border-line py-2">
        <b className="text-[28px] font-bold tracking-[-0.02em] whitespace-nowrap text-manifest tabular-nums">
          {t.figure}
        </b>
        <span className="text-[12.5px] leading-[1.3] text-muted">{t.figureLabel}</span>
      </div>
      <p className="flex-1 text-sm leading-[1.55] text-[#d0d0cd]">{t.body}</p>
      <a className="text-xs text-muted" href={t.source.href} target="_blank" rel="noreferrer">
        Fonte: {t.source.label}
      </a>
    </div>
  );
}

const SOBRAL = 2312908;

/**
 * Evidence for the manifesto: mechanisms that already reward good municipal management in
 * Brazil (education, health, sanitation, audit courts), with a headline figure and a source.
 */
export function Incentives({ stats, municipalities }: { stats: Stats; municipalities: Municipality[] }) {
  const ce = municipalities.filter((m) => m.uf === "CE");
  const ceIdeb = ce.filter((m) => m.okIdeb).length;
  const sobral = municipalities.find((m) => m.id === SOBRAL);

  const tools: Tool[] = [
    {
      area: "Educação",
      name: "ICMS Educacional do Ceará (2007)",
      body: (
        <>
          Desde a Lei estadual 14.023/2007, 18% da cota-parte do ICMS dos municípios cearenses é dividida pelo Índice de
          Qualidade Educacional, que mede aprovação do 1º ao 5º ano e as notas dos alunos do 2º e do 5º ano. Prefeito
          que melhora a alfabetização recebe mais dinheiro. Hoje {ceIdeb} dos {ce.length} municípios do Ceará passam de
          Ideb 7,0{sobral ? `, e Sobral chega a ${dec1(sobral.ideb)}` : ""}.
        </>
      ),
      figure: "18%",
      figureLabel: "da cota-parte do ICMS segue a nota da educação",
      source: {
        label: "Lei CE 14.023/2007 (IPECE)",
        href: "https://www.ipece.ce.gov.br/wp-content/uploads/sites/45/2016/06/LeiN14023_17_12_2007.pdf",
      },
    },
    {
      area: "Educação",
      name: "ICMS Educacional nacional (EC 108/2020)",
      body: (
        <>
          A emenda do novo Fundeb levou a ideia do Ceará para todos os estados: no mínimo 10 pontos percentuais da
          cota-parte municipal do ICMS precisam ser distribuídos por indicadores de melhoria da aprendizagem e de
          equidade.
        </>
      ),
      figure: "10 p.p.",
      figureLabel: "do ICMS municipal atrelados a aprendizagem em todo o país",
      source: {
        label: "Emenda Constitucional 108/2020",
        href: "https://www.planalto.gov.br/ccivil_03/constituicao/Emendas/Emc/emc108.htm",
      },
    },
    {
      area: "Educação",
      name: "Fundeb VAAR",
      body: (
        <>
          2,5 pontos da complementação da União ao Fundeb vão só para redes que cumprem condições de gestão, como
          escolher diretor por critério técnico, e que melhoram indicadores reduzindo desigualdade. Em 2026, 1.914
          municípios ficaram de fora por não cumprir a condição de reduzir desigualdades.
        </>
      ),
      figure: "R$ 7,5 bi",
      figureLabel: "distribuídos por resultado em 2026",
      source: {
        label: "Diário do Nordeste, com dados do MEC",
        href: "https://diariodonordeste.verdesmares.com.br/ceara/cidades-do-ce-tem-3-maior-repasse-do-brasil-por-reduzirem-desigualdades-nas-escolas-1.3765149",
      },
    },
    {
      area: "Saúde",
      name: "Cofinanciamento da Atenção Primária (2024)",
      body: (
        <>
          A Portaria GM/MS 3.493/2024 dividiu o repasse federal da Atenção Primária em três partes: um valor fixo por
          equipe, um componente de vínculo e acompanhamento do território e um componente de qualidade, que paga mais a
          quem tem melhores indicadores. Atenção Primária é o critério do PL em que menos cidades falham:{" "}
          {fmt(stats.failAps)}.
        </>
      ),
      figure: "3",
      figureLabel: "componentes, um deles pago por desempenho",
      source: { label: "Conass Informa 60/2024", href: "https://www.conass.org.br/?p=42592" },
    },
    {
      area: "Saneamento",
      name: "Marco Legal do Saneamento (2020)",
      body: (
        <>
          Fixou metas de 99% de água e 90% de coleta e tratamento de esgoto até 2033, e obrigou as empresas a provar que
          têm dinheiro para cumpri-las. Os municípios com contrato irregular caíram de 1.106 para 363. O que falta é um
          incentivo forte à prefeitura: Minas conta estação de tratamento no ICMS Ecológico, mas o critério ambiental
          inteiro vale 1,1 dos 25 pontos do ICMS municipal, contra no mínimo 10 da educação.
        </>
      ),
      figure: "2033",
      figureLabel: "prazo para 90% de esgoto coletado e tratado",
      source: { label: "Agência iNFRA, com dados da ANA", href: "https://agenciainfra.com/blog/?p=26405" },
    },
    {
      area: "Controle",
      name: "Painéis dos Tribunais de Contas",
      body: (
        <>
          Os TCEs já medem o gasto com festas. No Paraná, as prefeituras pagaram quase R$ 1,2 bilhão em shows entre 2021
          e o primeiro semestre de 2026. Na Paraíba, festas levaram em média 2,4% do orçamento municipal em 2024. Em
          Pernambuco, o TCE emite alerta quando contratações artísticas passam de 3% da receita corrente líquida.
        </>
      ),
      figure: "3%",
      figureLabel: "da receita: o limite de alerta do TCE-PE",
      source: {
        label: "TCE-PE",
        href: "https://tcepe.tc.br/internet/docs/colunas/8199/colunatcediario170526.pdf",
      },
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {tools.map((t) => (
        <ToolCard key={t.name} tool={t} />
      ))}
    </div>
  );
}
