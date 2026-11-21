import { dec1, fmt } from "@/lib/format";
import type { Municipality } from "@/lib/municipality";
import type { Stats } from "@/lib/stats";

type Tool = {
  area: string;
  name: string;
  body: React.ReactNode;
  figure: string;
  figureLabel: string;
  source: { label: string; href: string };
};

/**
 * Policy section: what already rewards good municipal management in Brazil,
 * and what a "responsabilidade gerencial" law could borrow from it.
 */
export function Incentives({ stats, municipalities }: { stats: Stats; municipalities: Municipality[] }) {
  const ce = municipalities.filter((m) => m.uf === "CE");
  const ceIdeb = ce.filter((m) => m.okIdeb).length;
  const sobral = municipalities.find((m) => m.id === 2312908);

  const tools: Tool[] = [
    {
      area: "Educação",
      name: "ICMS Educacional do Ceará (2007)",
      body: (
        <>
          Desde a Lei estadual 14.023/2007, 18% da cota-parte do ICMS dos municípios cearenses é dividida pelo Índice
          de Qualidade Educacional, que mede aprovação do 1º ao 5º ano e as notas dos alunos do 2º e do 5º ano. Prefeito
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
      source: { label: "Emenda Constitucional 108/2020", href: "https://www.planalto.gov.br/ccivil_03/constituicao/Emendas/Emc/emc108.htm" },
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
          quem tem melhores indicadores. Atenção Primária é o critério do PL em que menos cidades falham: {fmt(stats.failAps)}.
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
          têm dinheiro para cumpri-las. Os municípios com contrato irregular caíram de 1.106 para 363. O que falta é o
          incentivo direto à prefeitura: não existe um ICMS do Saneamento como existe o da educação.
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

  const proposals: { title: string; body: React.ReactNode }[] = [
    {
      title: "Premiar quem melhora, não só quem já chegou",
      body: (
        <>
          Com metas fixas, uma cidade que saiu de 30% para 70% de esgoto coletado é tratada igual a uma que não fez nada.
          A regra deveria olhar também a evolução ano a ano, como o VAAR faz na educação.
        </>
      ),
    },
    {
      title: "Teto proporcional em vez de proibição",
      body: (
        <>
          Limitar festas a uma fração da receita corrente líquida, mais apertada quanto pior o saneamento. O alerta de 3%
          do TCE-PE é um ponto de partida que já existe.
        </>
      ),
    },
    {
      title: "Um ICMS do Saneamento",
      body: (
        <>
          Repetir no esgoto a fórmula que funcionou no Ceará com a educação: parte da cota-parte do ICMS distribuída pela
          evolução da coleta e do tratamento. {fmt(stats.onlySewage)} cidades já cumprem todos os outros critérios e só
          precisam desse empurrão.
        </>
      ),
    },
    {
      title: "Transparência obrigatória, lado a lado",
      body: (
        <>
          Toda prefeitura publicando, na mesma página, quanto gastou com shows e quanto investiu por habitante em
          saneamento, saúde e educação. O painel do TCE-PR mostra que isso é viável.
        </>
      ),
    },
    {
      title: "Escala para a cidade pequena",
      body: (
        <>
          Município de 5 mil habitantes não constrói estação de tratamento sozinho. Consórcios e blocos regionais, já
          previstos no Marco Legal, precisam vir antes da cobrança.
        </>
      ),
    },
  ];

  return (
    <section className="policy" id="gestao" aria-labelledby="h-policy">
      <div className="policy-intro">
        <div className="kicker">Responsabilidade gerencial</div>
        <h2 id="h-policy">Proibir show não conserta cano. Incentivo conserta.</h2>
        <p>
          O PL 5870/2026 funciona como castigo: quem não chegou lá fica sem festa. Só que o Brasil já tem ferramentas
          que premiam resultado, e elas funcionaram. O Ceará amarrou dinheiro à alfabetização em 2007 e virou referência
          nacional em Ideb. Ninguém fez o mesmo com o esgoto.
        </p>
      </div>

      <div className="tools">
        {tools.map((t) => (
          <div className="tool" key={t.name}>
            <div className="tool-area">{t.area}</div>
            <h3>{t.name}</h3>
            <div className="tool-fig">
              <b className="num">{t.figure}</b>
              <span>{t.figureLabel}</span>
            </div>
            <p>{t.body}</p>
            <a className="tool-src" href={t.source.href} target="_blank" rel="noreferrer">
              Fonte: {t.source.label}
            </a>
          </div>
        ))}
      </div>

      <div className="proposals">
        <h2>O que uma lei de responsabilidade gerencial poderia ter</h2>
        <p className="hint">Propostas deste site, a partir dos dados acima.</p>
        <ol>
          {proposals.map((p) => (
            <li key={p.title}>
              <h3>{p.title}</h3>
              <p>{p.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
