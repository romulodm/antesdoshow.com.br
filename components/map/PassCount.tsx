"use client";

import { cn } from "@/lib/cn";
import { fmt } from "@/lib/format";
import { useScenario } from "../ScenarioContext";

/**
 * How many municipalities pass the current criteria, next to the map's layer tabs: "95/5.571 cidades".
 * Follows every change made in the criteria panel.
 */
export function PassCount({ className }: { className?: string }) {
  const { stats } = useScenario();
  const share = stats.total > 0 ? stats.pass / stats.total : 0;
  const label =
    `${fmt(stats.pass)} de ${fmt(stats.total)} cidades poderiam pagar show com estes critérios ` +
    `(${(share * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%)`;

  return (
    <p
      data-tour="contagem"
      aria-live="polite"
      title={label}
      className={cn("m-0 px-3 text-[13px] whitespace-nowrap text-muted tabular-nums", className)}
    >
      <span className="sr-only">{label}</span>
      <span aria-hidden="true">
        <b className="font-semibold text-yes">{fmt(stats.pass)}</b>/{fmt(stats.total)} cidades
      </span>
    </p>
  );
}
