import { cn } from "@/lib/cn";
import type { ReactNode } from "react";
import { dec1, fmt, pct } from "@/lib/format";
import type { Municipality } from "@/lib/municipality";
import type { Stats } from "@/lib/stats";
import outlook from "@/data/tendencias_resumo.json";
import { Kicker } from "./ui";

const SOBRAL = 2312908;

const paragraph = "mb-4 max-w-[62ch] text-[17px] leading-[1.6] text-body [&_strong]:text-ink";

function Punch({ children }: { children: ReactNode }) {
  return (
    <p className="my-[26px] border-l-[3px] border-alert pl-[18px] font-display text-[clamp(22px,2.6vw,30px)] leading-[1.25] text-ink">
      {children}
    </p>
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

function CapitalsTable({ capitals }: { capitals: Municipality[] }) {
  const cell = "border-b border-line px-1.5 py-[5px] text-right first:text-left";
  return (
    <div className="thin-scrollbar mt-2 max-h-[380px] overflow-y-auto pr-1">
      <table className="w-full border-collapse text-[12.5px] tabular-nums">
        <thead className="sticky top-0 z-[1] bg-panel">
          <tr className="text-muted">
            <th className={cn(cell, "font-medium")}>Capital</th>
            <th className={cn(cell, "font-medium")}>Esgoto</th>
            <th className={cn(cell, "font-medium")}>Ideb</th>
          </tr>
        </thead>
        <tbody>
          {capitals.map((m) => (
            <tr key={m.id}>
              <td className={cell}>{m.nome}</td>
              <td className={cn(cell, m.okEsg ? "text-yes" : "text-no")}>{pct(m.esg ?? 0, 0)}</td>
              <td className={cn(cell, m.okIdeb ? "text-yes" : "text-no")}>{dec1(m.ideb)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * The argument, under the bill's own criteria. All numbers are computed from the data at build
 * time (Ceará and Sobral included), so they follow any data update.
 */
export function Editorial({ stats, municipalities }: { stats: Stats; municipalities: Municipality[] }) {
  const popShare = (stats.popPass / stats.popTotal) * 100;
  const passingInSP = stats.byUf.find((u) => u.key === "SP")?.pass ?? 0;
  const passingNorth = stats.byRegion.find((r) => r.key === "Norte")?.pass ?? 0;
  const passingNortheast = stats.byRegion.find((r) => r.key === "Nordeste")?.pass ?? 0;
  const capitalsPassing = stats.capitals.filter((m) => m.pass).length;
  const capitalsBySewage = [...stats.capitals].sort((a, b) => (b.esg ?? 0) - (a.esg ?? 0));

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
        <Kicker tone="alert">O buraco é embaixo</Kicker>
        <h2 className="mb-[18px] font-display text-[clamp(28px,3.6vw,44px)] leading-[1.08] font-semibold tracking-[-0.02em] text-balance">
          O problema do Brasil não é o show. É o esgoto.
        </h2>
        <p className={paragraph}>
          O PL 5870/2026 quer proibir prefeitura de pagar show com dinheiro público enquanto faltar o básico. Rodando os
          cinco critérios contra os dados oficiais, sobram <strong>{fmt(stats.pass)} cidades</strong>, onde moram{" "}
          {pct(popShare)} dos brasileiros.
          {passingNorth === 0 && " Nenhuma no Norte."}
          {passingNortheast === 0 && " Nenhuma no Nordeste."}
          {capitalsPassing === 0 && " Nenhuma capital."} {passingInSP} das {stats.pass} ficam no interior de São Paulo.
        </p>
        <p className={paragraph}>
          O que mais derruba é o esgoto: <strong>{fmt(stats.failEsg)} municípios</strong> não coletam o esgoto de 90% da
          população. Em {fmt(stats.esgBelow50)} deles, menos da metade tem coleta. E {fmt(stats.esgNoData)} não informam
          nenhuma população atendida por rede de esgoto nas três últimas edições do sistema nacional de saneamento.
          Outras <strong>{fmt(stats.onlySewage)} cidades</strong> cumprem todo o resto e só caem no esgoto.
        </p>
        <p className={paragraph}>
          Sem coleta, o esgoto vai para fossa, vala ou direto para o rio. É dali que muita cidade capta a água que vai
          para a torneira.
        </p>
        <Punch>Difícil falar em civilidade quando a água da torneira sai do mesmo rio que recebe o esgoto.</Punch>
        <p className={paragraph}>
          Enquanto isso, o debate político gasta mais energia com o que rende engajamento do que com obra de saneamento,
          que leva anos e não aparece na foto. O básico quase nunca entra na pauta.
        </p>
        <Punch>Água tratada não é de direita nem de esquerda. Devia vir antes de qualquer outra briga.</Punch>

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
          Quem defende o projeto vê nele um jeito de inverter prioridades: dinheiro de festa só depois do básico. Quem
          critica lembra que esgoto e escola dependem de anos de investimento, muitas vezes estadual ou federal, e que
          proibir o show não põe um real a mais no cano. O manifesto, mais abaixo, parte desse ponto.
        </p>
        <p className={paragraph}>
          O PL 5870/2026 foi apresentado em 17 de novembro e ainda não começou a tramitar. Não é lei. Use os controles
          lá em cima para testar outras metas e ver quantas cidades passariam.
        </p>
      </div>

      <div className="grid content-start gap-3 xl:sticky xl:top-4">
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
          dos brasileiros moram numa cidade que passaria no filtro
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
        <Fact>
          Capitais: esgoto e Ideb
          <CapitalsTable capitals={capitalsBySewage} />
        </Fact>
      </div>
    </article>
  );
}
