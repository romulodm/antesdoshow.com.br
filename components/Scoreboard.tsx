"use client";

import { cn } from "@/lib/cn";
import type { ReactNode } from "react";
import { formatThreshold, SLIDERS } from "@/lib/criteria";
import { fmt, pct } from "@/lib/format";
import { useScenario } from "./ScenarioContext";

function MusicIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 18V6l10-2v12" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="6.5" cy="18" r="2.5" fill="currentColor" />
      <circle cx="16.5" cy="16" r="2.5" fill="currentColor" />
    </svg>
  );
}

function BlockedIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M6 6l12 12" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

/** Icon tile + label + count, on either side of the bar. */
function Side({
  tone,
  icon,
  label,
  sub,
  className,
}: {
  tone: "yes" | "no";
  icon: ReactNode;
  label: string;
  sub: string;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-3", tone === "no" && "flex-row-reverse text-right", className)}>
      <div
        className={cn(
          "grid size-[58px] shrink-0 place-items-center rounded-[10px]",
          tone === "yes" ? "bg-yes/20 text-yes" : "bg-no/20 text-no",
        )}
      >
        {icon}
      </div>
      <div>
        <div className="text-xl font-semibold tracking-[-0.01em]">{label}</div>
        <div className="text-[12.5px] text-muted tabular-nums">{sub}</div>
      </div>
    </div>
  );
}

/** Headline and pass/fail bar for the current scenario. */
export function Scoreboard() {
  const { stats, isPL, criteria } = useScenario();
  const { total, pass, popPass } = stats;
  const fail = total - pass;
  const passShare = (pass / total) * 100;

  const activeCriteria = [
    ...SLIDERS.filter((s) => criteria[s.key].on).map(
      (s) => `${s.name.toLowerCase()} ≥ ${formatThreshold(s.key, criteria[s.key].min)}`,
    ),
    ...(criteria.fav.on ? ["favelas < 5%"] : []),
  ];

  return (
    <section
      aria-label="Placar"
      aria-live="polite"
      className={cn(
        "relative m-3 overflow-hidden rounded-[14px] border border-line bg-panel px-[18px] pt-2 pb-3 sm:mx-[18px]",
        // colored stripe along the bottom edge; yellow when the scenario is not the bill's
        "after:absolute after:inset-x-0 after:bottom-0 after:h-[3px]",
        isPL ? "after:bg-yes" : "after:bg-custom",
      )}
    >
      {/* Mobile: title / both sides / bar. From 720px: title over the bar, sides left and right. */}
      <div className="grid grid-cols-2 items-center gap-x-[18px] gap-y-1 sm:grid-cols-[auto_1fr_auto]">
        <h1
          className={cn(
            "col-span-2 m-0 text-center font-display font-medium tracking-[-0.01em] text-balance sm:col-span-1 sm:col-start-2",
            isPL ? "text-[clamp(19px,2.2vw,26px)]" : "text-[clamp(17px,1.9vw,23px)]",
          )}
        >
          {isPL ? (
            <>
              Só <em className="text-yes not-italic">{fmt(pass)}</em> de {fmt(total)} cidades poderiam pagar show
            </>
          ) : (
            <>
              Com os seus critérios, <em className="text-yes not-italic">{fmt(pass)}</em> de {fmt(total)} cidades
              passariam
            </>
          )}
        </h1>

        <Side
          tone="yes"
          icon={<MusicIcon />}
          label="Pode ter show"
          sub={`${fmt(pass)} cidades · ${fmt(popPass)} hab.`}
          className="sm:col-start-1 sm:row-start-2"
        />
        <Side
          tone="no"
          icon={<BlockedIcon />}
          label="Barrada"
          sub={`${fmt(fail)} cidades`}
          className="justify-self-end sm:col-start-3 sm:row-start-2"
        />

        <div
          role="img"
          aria-label={`${pass} cidades passam, ${fail} são barradas`}
          className="relative col-span-2 flex h-[34px] overflow-hidden rounded-[7px] font-bold tabular-nums sm:col-span-1 sm:col-start-2 sm:row-start-2"
        >
          <div
            className="flex min-w-[84px] items-center bg-yes pl-2.5 text-base whitespace-nowrap text-[#04150b] sm:min-w-[118px] sm:text-xl"
            style={{ width: `${passShare}%` }}
          >
            {pct(passShare)}
          </div>
          <div className="flex flex-1 items-center justify-end gap-3 bg-no pr-3 text-base text-white sm:text-xl">
            <small className="hidden text-xs font-medium opacity-85 sm:inline">{fmt(fail)} cidades</small>
            {pct(100 - passShare)}
          </div>
          {/* 50% marker */}
          <div className="absolute -inset-y-1 left-1/2 w-0.5 bg-white">
            <span className="absolute top-1/2 left-1/2 -translate-1/2 rounded bg-black px-[5px] py-0.5 text-[11px] font-semibold text-white">
              50%
            </span>
          </div>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1.5 text-center text-xs text-muted">
        <span>
          {isPL ? "Critérios do PL 5870/2026: " : "Cenário personalizado: "}
          {activeCriteria.length ? activeCriteria.join(" · ") : "nenhum critério ligado"}
        </span>
        <span aria-hidden="true" className="text-line">
          ·
        </span>
        <span>
          <b className="font-semibold text-yes">{fmt(total)}</b> municípios apurados
        </span>
      </div>
    </section>
  );
}
