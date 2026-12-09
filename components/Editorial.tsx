import { cn } from "@/lib/cn";
import type { ReactNode } from "react";
import { BASE_PATH } from "@/lib/constants";
import { dec1, fmt, pct } from "@/lib/format";
import type { Municipality } from "@/lib/municipality";
import type { Stats } from "@/lib/stats";
import outlook from "@/data/tendencias_resumo.json";
import { Kicker } from "./ui";

const SOBRAL = 2312908;

const paragraph = "mb-4 max-w-[62ch] text-[17px] leading-[1.6] text-body [&_strong]:text-ink";

/** One side of the debate: a short list of the arguments, each in a sentence or two. */
function Side({ title, items }: { title: string; items: ReactNode[] }) {
  return (
    <div className="rounded-xl border border-line bg-panel px-4 py-4">
      <h4 className="mb-2.5 text-[13px] font-semibold tracking-[0.06em] text-muted uppercase">{title}</h4>
      <ul className="grid list-disc gap-2.5 pl-4 text-[15px] leading-[1.55] text-body marker:text-muted">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

/** Big number with a caption, in the right-hand column. */
function Fact({ value, tone, children }: { value?: ReactNode; tone?: "yes" | "alert"; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-line bg-panel px-4 py-3.5">
      {value != null && (
        <b
          className={cn(
            "block text-[34px] leading-[1.05] font-bold tracking-[-0.02em] tabular-nums",
            tone === "yes" && "text-yes",
            tone === "alert" && "text-alert",
          )}
        >
          {value}
        </b>
      )}
      <div className="text-[13px] text-muted">{children}</div>
    </div>
  );
}

/**
 * What the data shows under the bill's criteria, and the arguments for and against it, side by side.
 * The site takes no position. All numbers are computed from the data at build time (Ceará and Sobral
 * included), so they follow any data update.
 */
export function Editorial({ stats, municipalities }: { stats: Stats; municipalities: Municipality[] }) {
  const popShare = (stats.popPass / stats.popTotal) * 100;
  const passingInSP = stats.byUf.find((u) => u.key === "SP")?.pass ?? 0;
  const passingNorth = stats.byRegion.find((r) => r.key === "Norte")?.pass ?? 0;
  const passingNortheast = stats.byRegion.find((r) => r.key === "Nordeste")?.pass ?? 0;
  const capitalsPassing = stats.capitals.filter((m) => m.pass).length;

  const ceara = municipalities.filter((m) => m.uf === "CE");
  const cearaIdeb7 = ceara.filter((m) => m.okIdeb).length;
  const cearaSewage90 = ceara.filter((m) => m.okEsg).length;
  const sobral = municipalities.find((m) => m.id === SOBRAL);

  return (
    <article
      id="argumento"
      className="mx-auto mt-11 grid max-w-[1180px] grid-cols-1 items-start gap-10 px-[18px] xl:grid-cols-[minmax(0,1fr)_380px]"
    >
      <div>
        <Kicker tone="alert">O que os dados mostram</Kicker>
        <h2 className="mb-[18px] font-display text-[clamp(28px,3.6vw,44px)] leading-[1.08] font-semibold tracking-[-0.02em] text-balance">
          O esgoto é a meta que mais exclui cidades
        </h2>
        <p className={paragraph}>
          O PL 5870/2026 só permite que a prefeitura pague show com dinheiro público se a cidade cumprir cinco metas de
          saneamento, saúde, educação e moradia. Aplicando as cinco aos dados oficiais, cumprem todas{" "}
          <strong>{fmt(stats.pass)} cidades</strong>, onde moram {pct(popShare)} dos brasileiros.
          {passingNorth === 0 && " Nenhuma no Norte."}
          {passingNortheast === 0 && " Nenhuma no Nordeste."}
          {capitalsPassing === 0 && " Nenhuma capital."} {passingInSP} das {stats.pass} ficam no interior de São Paulo.
        </p>
        <p className={paragraph}>
          A meta que mais exclui é a do esgoto: <strong>{fmt(stats.failEsg)} municípios</strong> não coletam o esgoto de
          90% da população. Em {fmt(stats.esgBelow50)} deles, menos da metade tem coleta. E {fmt(stats.esgNoData)} não
          informam nenhuma população atendida por rede de esgoto nas três últimas edições do sistema nacional de
          saneamento. Outras <strong>{fmt(stats.onlySewage)} cidades</strong> cumprem todas as outras metas e ficam de
          fora só pelo esgoto.
        </p>
        <p className={paragraph}>
          Sem coleta, o esgoto vai para fossa, vala ou direto para rios, que em muitas cidades também são a fonte da
          água tratada.
        </p>

        <h3 className="mt-[34px] mb-3 font-display text-[22px] leading-[1.2] font-semibold tracking-[-0.01em]">
          A discussão
        </h3>
        <p className={paragraph}>
          O projeto chegou às redes logo depois de apresentado, com contas parecidas com esta. Os números variam
          conforme a edição dos dados: com o Ideb 2023 no lugar do 2025, por exemplo, sobram 65 cidades em vez de{" "}
          {fmt(stats.pass)}. Em qualquer versão, menos de 2% das cidades passam, e São Paulo, Rio e Brasília ficam de
          fora.
        </p>
        <p className={paragraph}>
          Os argumentos mais comuns dos dois lados, sem ordem de importância. Este site não toma posição: os números
          desta página servem a quem defende e a quem critica o projeto.
        </p>
        <div className="mb-5 grid max-w-[62ch] gap-3">
          <Side
            title="A favor"
            items={[
              <>Inverte prioridades: dinheiro de festa só depois de garantir o básico.</>,
              <>
                O gasto não é pequeno: as prefeituras publicaram bilhões de reais em contratos de shows desde 2024,
                inclusive cidades que não coletam o esgoto de metade da população.
              </>,
              <>Exige divulgar o cachê e a origem do dinheiro antes do show, o que facilita a fiscalização.</>,
              <>
                O controle já preocupa os tribunais de contas: o de Pernambuco, por exemplo, alerta quando a contratação
                de artistas passa de 3% da receita da cidade.
              </>,
            ]}
          />
          <Side
            title="Contra"
            items={[
              <>
                Esgoto e escola dependem de anos de investimento, muitas vezes estadual, federal ou de concessionária. O
                prefeito de hoje não controla o indicador, e proibir o show não financia a obra.
              </>,
              <>
                Na prática, a regra proíbe quase todo o país: ficam de fora{" "}
                {pct(100 - (stats.pass / stats.total) * 100)} das cidades
                {capitalsPassing === 0 ? ", incluindo todas as capitais" : ""}.
              </>,
              <>Festas como o São João movimentam turismo e comércio, e muitas cidades pequenas dependem delas.</>,
              <>
                A exigência de que o artista não tenha tido posicionamento político nos últimos cinco anos é difícil de
                verificar e pode esbarrar na liberdade de expressão.
              </>,
            ]}
          />
        </div>
        <p className={paragraph}>
          O PL 5870/2026 foi apresentado em 17 de novembro e ainda não começou a tramitar. Não é lei. No{" "}
          <a href={`${BASE_PATH}/`} className="text-ink underline underline-offset-[3px]">
            mapa de critérios
          </a>
          , dá para testar outras metas e ver quantas cidades passariam.
        </p>
      </div>

      <div className="grid content-start gap-3 xl:sticky xl:top-[calc(var(--header-offset,0px)+16px)]">
        <Fact value={fmt(stats.esgNoData)} tone="alert">
          municípios não informam população atendida por rede de esgoto no SINISA 2024, no SINISA 2023 nem no SNIS 2022
        </Fact>
        <Fact value={fmt(stats.esgBelow50)} tone="alert">
          municípios coletam esgoto de menos da metade da população
        </Fact>
        <Fact
          value={
            <>
              {fmt(outlook.esgotoChegaAte2033)}
              <small className="text-base font-medium text-muted"> / {fmt(outlook.esgotoAbaixo)}</small>
            </>
          }
          tone="alert"
        >
          das cidades abaixo de 90% de esgoto chegam lá até 2033, prazo do Marco Legal do Saneamento, se mantiverem o
          ritmo dos últimos anos
        </Fact>
        <Fact value={pct(popShare)} tone="yes">
          dos brasileiros moram numa cidade que cumpre as cinco metas
        </Fact>
        <Fact
          value={
            <>
              {cearaIdeb7}
              <small className="text-base font-medium text-muted"> / {ceara.length}</small>
            </>
          }
        >
          municípios do Ceará chegam a Ideb 7,0. No esgoto, {cearaSewage90 === 0 ? "nenhum" : cearaSewage90} chega a
          90%.
          {sobral &&
            ` Sobral tem Ideb ${dec1(sobral.ideb)} e coleta o esgoto de ${pct(sobral.esg ?? 0, 0)} da população.`}
        </Fact>
      </div>
    </article>
  );
}
