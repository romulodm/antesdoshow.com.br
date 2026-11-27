"use client";

import { cn } from "@/lib/cn";
import { shadeForMet } from "@/lib/colors";
import { enabledCount, formatThreshold, SLIDERS, type ThresholdKey } from "@/lib/criteria";
import { fmt, pct } from "@/lib/format";
import { EditCriteriaButton, ResetToPL } from "./HeaderActions";
import { useScenario } from "./ScenarioContext";
import { cardClass, CardTitle, Hint, ShareBar } from "./ui";

/** One criterion, read on its own: how many cities meet it (green bar) and how many don't. */
function CriterionRow({
  name,
  target,
  note,
  failing,
  total,
  on,
}: {
  name: string;
  target: string;
  note: string;
  failing: number;
  total: number;
  on: boolean;
}) {
  const meeting = total - failing;
  return (
    <div className={cn("grid gap-[5px]", !on && "opacity-50")} title={note}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-medium">{name}</span>
        <span className="text-[12.5px] whitespace-nowrap text-muted">
          <b className={cn("text-[14px] font-semibold tabular-nums", on ? "text-yes" : "text-muted")}>{fmt(meeting)}</b>{" "}
          cumprem
        </span>
      </div>
      <ShareBar share={(meeting / total) * 100} color={on ? "bg-yes" : "bg-[#555]"} />
      <small className="text-[11.5px] text-muted tabular-nums">
        {on ? `meta ${target} · ${fmt(failing)} não cumprem (${pct((failing / total) * 100)})` : "meta desligada"}
      </small>
    </div>
  );
}

/** Bar chart: number of municipalities by how many criteria they meet. */
function Distribution({ counts }: { counts: number[] }) {
  const maxCriteria = counts.length - 1;
  const tallest = Math.max(...counts, 1);
  const columns = { gridTemplateColumns: `repeat(${counts.length}, 1fr)` };

  return (
    <>
      <div className="grid h-[92px] items-end gap-1" style={columns}>
        {counts.map((n, met) => (
          <div key={met} className="flex h-full flex-col items-center justify-end gap-[3px]">
            <span className="text-[10.5px] text-muted tabular-nums">{fmt(n)}</span>
            <i
              className="block w-full rounded-t-[3px]"
              style={{ height: `${Math.max(2, (n / tallest) * 70)}px`, background: shadeForMet(met, maxCriteria) }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 grid gap-1 text-center text-[11px] text-muted" style={columns}>
        {counts.map((_, met) => (
          <span key={met}>{met}</span>
        ))}
      </div>
    </>
  );
}

/** Summary of the scenario: how many cities meet each criterion, and how many criteria each one meets. */
export function CriteriaPanel() {
  const { criteria, stats, isPL } = useScenario();

  const failing: Record<ThresholdKey, number> = {
    esg: stats.failEsg,
    agua: stats.failAgua,
    aps: stats.failAps,
    ideb: stats.failIdeb,
  };
  const maxCriteria = stats.distribution.length - 1;
  const active = enabledCount(criteria);

  return (
    // After the state/city panel on phones and tablets, so what was picked on the map comes first.
    <aside
      className={cn(cardClass, "thin-scrollbar order-1 xl:order-none xl:min-h-0 xl:overflow-y-auto")}
      aria-labelledby="h-crit"
    >
      <CardTitle id="h-crit">Quantas cidades cumprem cada meta</CardTitle>
      <Hint>
        Cada meta {isPL ? "do PL 5870/2026" : "do seu cenário"} contada sozinha. Para poder pagar show, a cidade precisa
        cumprir {active === 1 ? "a meta" : `as ${active}`} ao mesmo tempo.
      </Hint>

      <div className="grid gap-3">
        {SLIDERS.map((s) => (
          <CriterionRow
            key={s.key}
            name={s.name}
            target={`≥ ${formatThreshold(s.key, criteria[s.key].min)}`}
            note={s.note}
            failing={failing[s.key]}
            total={stats.total}
            on={criteria[s.key].on}
          />
        ))}
        <CriterionRow
          name="Favelas"
          target="< 5%"
          note="máximo da população morando em favela"
          failing={stats.failFav}
          total={stats.total}
          on={criteria.fav.on}
        />
      </div>

      <hr className="my-4 border-line" />

      <CardTitle>Quantas metas cada cidade cumpre</CardTitle>
      <Hint>
        De 0 a {maxCriteria}. Só quem cumpre {maxCriteria === 1 ? "a meta" : `as ${maxCriteria}`} pode pagar show.
      </Hint>
      <Distribution counts={stats.distribution} />

      {criteria.esg.on && stats.onlySewage > 0 && (
        <p className="mt-3 rounded-lg bg-no/10 px-[11px] py-[9px] text-[12.5px] text-[#e6e6e3]">
          <b className="tabular-nums">{fmt(stats.onlySewage)}</b> cidades cumprem todas as outras metas, menos a do
          esgoto.
        </p>
      )}

      <hr className="my-4 border-line" />

      <EditCriteriaButton className="w-full justify-center" />
      {!isPL && <ResetToPL className="mt-2.5 block text-center" />}
    </aside>
  );
}
