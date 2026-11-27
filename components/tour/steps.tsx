import type { ReactNode } from "react";
import type { SiteTab } from "../SiteTabs";
import type { TourPlace } from "./bridge";

type Text = ReactNode | ((place: TourPlace) => ReactNode);

export type TourStep = {
  /** CSS selector of the element to highlight; none for a centered card. The first visible match wins. */
  target?: string;
  /** Also highlighted, where it sits beside the target (wide screens): the map, so the opened place shows. */
  with?: string;
  /** Opens the example state or city on the map before highlighting. */
  action?: "estado" | "cidade";
  /** "end": show the bottom of a tall target (scrolling it, or the page) instead of its top. */
  align?: "end";
  title: string | ((place: TourPlace) => string);
  body: Text;
};

const b = (s: string) => <b>{s}</b>;

const PAGES_STEP: TourStep = {
  target: 'nav[aria-label="Mais"]',
  title: "Para ir além",
  body: (
    <>
      {b("Discussão")} junta os números das duas visões e os argumentos de quem defende e de quem critica o projeto.{" "}
      {b("Metodologia")} explica cada conta e o que falta nos dados. Em {b("Dados")}, tudo o que o site usa pode ser
      baixado e conferido.
    </>
  ),
};

/** One tour per view of the home page. Steps whose target is not on screen (layout, open panel) are skipped. */
export const TOUR_STEPS: Record<SiteTab, TourStep[]> = {
  criterios: [
    {
      title: "Como ler este mapa",
      body: (
        <>
          O PL 5870/2026 só deixa a prefeitura pagar show com dinheiro público se a cidade cumprir cinco metas de
          saneamento, saúde, educação e moradia. Este mapa aplica essas metas aos 5.571 municípios, com os dados
          oficiais mais recentes. Em um minuto você vê como ler.
        </>
      ),
    },
    {
      target: 'nav[aria-label="Visões do mapa"]',
      title: "Duas visões",
      body: (
        <>
          {b("Quem pode pagar show")} mostra as metas. {b("Gasto com shows")} mostra quanto cada prefeitura gastou. A
          visão fica no endereço da página: o link que você compartilha abre na mesma visão, com o mesmo estado ou
          cidade aberto.
        </>
      ),
    },
    {
      target: 'canvas[role="img"]',
      title: "As cores do mapa",
      body: (
        <>
          {b("Verde")}: a cidade cumpre as cinco metas. Os tons de cinza mostram quantas ela cumpre, do mais escuro
          (nenhuma) ao mais claro (quatro). Clique num estado para ver as cidades dele e numa cidade para ver os números
          dela. Role para aproximar e arraste para mover.
        </>
      ),
    },
    {
      target: '[aria-label="Camada do mapa"]',
      title: "Uma meta de cada vez",
      body: (
        <>
          {b("Resultado")} junta as cinco metas. {b("Esgoto")}, {b("Água")}, {b("Atenção Primária")} e {b("Ideb")}{" "}
          pintam o mapa por um indicador só, para ver onde cada um falta. {b("Nº de critérios")} mostra quantas metas
          cada cidade cumpre.
        </>
      ),
    },
    {
      target: '[data-tour="contagem"]',
      title: "Quantas passam",
      body: (
        <>
          Quantas cidades cumprem todas as metas ao mesmo tempo, de 5.571. Esse número muda quando você testa outras
          metas.
        </>
      ),
    },
    {
      target: 'aside[aria-labelledby="h-crit"]',
      title: "Cada meta sozinha",
      body: (
        <>
          Quantas cidades cumprem cada meta, contada sozinha. A barra verde é a fatia que cumpre. Cidade sem o dado
          conta como quem não cumpre, porque não tem como comprovar a meta. O gráfico de baixo mostra quantas cidades
          cumprem 0, 1, 2, 3, 4 ou as 5.
        </>
      ),
    },
    {
      target: '[data-tour="testar"]',
      title: "Teste outras metas",
      body: (
        <>
          Mude os números ou desligue uma meta e o mapa refaz a conta na hora. Assim dá para ver, por exemplo, quantas
          cidades passariam com esgoto de 70%. O cenário fica no link, e {b("Voltar às metas do PL")} desfaz tudo.
        </>
      ),
    },
    {
      target: '[data-tour="busca"]',
      title: "Ache a sua cidade",
      body: <>Digite o nome da cidade para abrir os números dela, meta por meta.</>,
    },
    {
      target: 'aside[aria-labelledby="h-list"], aside#detalhes',
      title: "A lista ao lado",
      body: (
        <>
          Sem nada aberto, ela mostra as cidades que cumprem tudo, da maior para a menor, as que ficaram a uma meta e as
          capitais. Com um estado ou uma cidade aberta, mostra os números de lá, inclusive quanto a prefeitura gastou
          com shows.
        </>
      ),
    },
    {
      target: "aside#detalhes",
      with: 'canvas[role="img"]',
      action: "estado",
      title: (p) => `Um estado: ${p.ufName}`,
      body: (p) => (
        <>
          Escolhemos {b(p.ufName)} ao acaso. Ao clicar num estado, o mapa aproxima e o painel mostra quantas cidades de
          lá cumprem cada meta, as três maiores cidades e quanto as prefeituras do estado gastaram com shows.
        </>
      ),
    },
    {
      target: "aside#detalhes",
      with: 'canvas[role="img"]',
      action: "cidade",
      title: (p) => `Uma cidade: ${p.cityName}`,
      body: (p) => (
        <>
          Agora {b(p.cityName)}, também ao acaso. No topo, se ela pode ou não pagar show. Em {b("Critérios")}, o valor
          de cada indicador: {b("verde")} quando atinge a meta, cinza quando não. A barra mostra onde a cidade está e o
          risco marca a meta. Embaixo de cada um, a média do estado para comparar.
        </>
      ),
    },
    {
      target: "aside#detalhes",
      action: "cidade",
      align: "end",
      title: "Previsão e gastos",
      body: (p) => (
        <>
          {b("Previsão no ritmo atual")} estima, com a série histórica oficial, quando {p.cityName} chegaria a cada meta
          se continuasse melhorando no mesmo ritmo. É uma projeção, não uma promessa. Mais abaixo, quanto a prefeitura
          gastou com shows desde 2024, com o link para ver cada contrato.
        </>
      ),
    },
    PAGES_STEP,
  ],
  gastos: [
    {
      title: "O que esta visão mostra",
      body: (
        <>
          Os contratos de shows que as próprias prefeituras publicaram no Portal Nacional de Contratações Públicas
          (PNCP), de 2024 até hoje. É o mínimo que se sabe: o que não foi publicado no portal não aparece aqui.
        </>
      ),
    },
    {
      target: '[aria-label="Ano"]',
      title: "Escolha o período",
      body: (
        <>
          Um ano ou {b("Todos")}. O ano corrente ainda está em andamento, então ele soma menos do que vai somar no fim.
        </>
      ),
    },
    {
      target: '[aria-label="Medida"]',
      title: "Por habitante ou total",
      body: (
        <>
          {b("Por habitante")} divide o gasto pela população e permite comparar cidades de tamanhos diferentes.{" "}
          {b("Total")} mostra o volume de dinheiro. Uma capital pode liderar no total e ficar lá atrás por habitante.
        </>
      ),
    },
    {
      target: 'canvas[role="img"]',
      title: "As cores do mapa",
      body: (
        <>
          Quanto mais claro o dourado, maior o gasto. {b("Cinza")} quer dizer que não há contrato no PNCP, o que não
          garante que não houve show. Clique num estado para ver as cidades dele.
        </>
      ),
    },
    {
      target: "#shows-detalhes",
      title: "Os números do recorte",
      body: (
        <>
          O total, o gasto por habitante e o ranking do Brasil, do estado ou da cidade aberta. Numa cidade, aparece cada
          contrato, com o artista ou a empresa e o link para o registro original no PNCP.
        </>
      ),
    },
    {
      target: 'section[aria-labelledby="h-top-shows"]',
      title: "Os contratos mais caros",
      body: (
        <>
          Os 100 maiores contratos do recorte, cada um com link para o registro original. Contratos acima de R$ 3
          milhões ficam fora das somas, porque quase sempre são erro de digitação. Ligue{" "}
          {b("Mostrar possíveis erros de digitação")} para vê-los.
        </>
      ),
    },
    {
      target: '[data-tour="busca"]',
      title: "Ache a sua cidade",
      body: <>Digite o nome da cidade para ver quanto a prefeitura gastou e cada contrato publicado.</>,
    },
    {
      target: "#shows-detalhes",
      with: 'canvas[role="img"]',
      action: "estado",
      title: (p) => `Um estado: ${p.ufName}`,
      body: (p) => (
        <>
          Escolhemos {b(p.ufName)} ao acaso. O mapa aproxima e o painel mostra o total do estado, o gasto por habitante,
          quantas prefeituras publicaram contrato e o ranking das cidades. Clique numa cidade da lista ou do mapa para
          abrir os contratos dela.
        </>
      ),
    },
    {
      target: "#shows-detalhes",
      with: 'canvas[role="img"]',
      action: "cidade",
      title: (p) => `Uma cidade: ${p.cityName}`,
      body: (p) => (
        <>
          Em {b(p.cityName)}, o total no período, o gasto por habitante e, para comparar, o esgoto, a água e quantas
          metas do PL a cidade cumpre. Logo abaixo, {b("cada contrato")}, do maior para o menor, com o valor, a data, o
          objeto, a empresa contratada e o link para o registro original no PNCP.
        </>
      ),
    },
    PAGES_STEP,
  ],
};
