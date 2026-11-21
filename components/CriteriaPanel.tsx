"use client";

import { cn } from "@/lib/cn";
import { shadeForMet } from "@/lib/colors";
import { formatThreshold, SLIDERS, type ThresholdKey } from "@/lib/criteria";
import { fmt } from "@/lib/format";
import { useScenario } from "./ScenarioContext";
import { cardClass, CardTitle, Hint, Pill, ShareBar } from "./ui";

/** One criterion: name, how many cities it knocks out, a bar and the target. */
function CriterionRow({
  name,
  failing,
  total,
  note,
  on,
  worst,
}: {
  name: string;
  failing: number;
  total: number;
  note: string;
  on: boolean;
  worst?: boolean;
}) {
  return (
    <div className={cn("grid gap-[5px]", worst && "-mx-2 rounded-lg bg-no/10 p-2", !on && "opacity-50")}>
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium">
          {name}
          {worst && (
            <span className="ml-1.5 inline-block rounded bg-no px-[5px] py-px align-[1px] text-[10.5px] font-semibold tracking-[0.04em] text-page uppercase">
              o que mais derruba
            </span>
          )}
        </span>
        <b className="font-semibold text-no tabular-nums">{fmt(failing)}</b>
      </div>
      <ShareBar share={(failing / total) * 100} color={on ? "bg-no" : "bg-[#555]"} />
      <small className="text-[11.5px] text-muted">{on ? note : "critério desligado"}</small>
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

/** Read-only summary of the scenario: what knocks cities out, and how many criteria each one meets. */
export function CriteriaPanel() {
  const { criteria, stats, isPL, setEditorOpen } = useScenario();

  const failing: Record<ThresholdKey, number> = {
    esg: stats.failEsg,
    agua: stats.failAgua,
    aps: stats.failAps,
    ideb: stats.failIdeb,
  };
  const worstKey = SLIDERS.filter((s) => criteria[s.key].on).sort((a, b) => failing[b.key] - failing[a.key])[0]?.key;
  const maxCriteria = stats.distribution.length - 1;

  return (
    <aside className={cardClass} aria-labelledby="h-crit">
      <div className="flex items-center justify-between gap-2">
        <CardTitle id="h-crit">O que derruba</CardTitle>
        <Pill size="sm" onClick={() => setEditorOpen(true)}>
          Mudar
        </Pill>
      </div>
      <Hint>
        Cidades barradas por critério{isPL ? ", pelas metas do PL 5870/2026" : ", no seu cenário"}. Uma cidade pode cair
        em vários.
      </Hint>

      <div className="grid gap-3">
        {SLIDERS.map((s) => (
          <CriterionRow
            key={s.key}
            name={s.name}
            failing={failing[s.key]}
            total={stats.total}
            note={`meta: ${formatThreshold(s.key, criteria[s.key].min)} · ${s.note}`}
            on={criteria[s.key].on}
            worst={s.key === worstKey}
          />
        ))}
        <CriterionRow
          name="Favelas"
          failing={stats.failFav}
          total={stats.total}
          note="meta: menos de 5% da população"
          on={criteria.fav.on}
        />
      </div>

      <hr className="my-4 border-line" />

      <CardTitle>Quantos critérios cada cidade cumpre</CardTitle>
      <Hint>
        De 0 a {maxCriteria}. Só quem cumpre {maxCriteria === 1 ? "o critério" : `os ${maxCriteria}`} pode pagar show.
      </Hint>
      <Distribution counts={stats.distribution} />

      {criteria.esg.on && stats.onlySewage > 0 && (
        <p className="mt-3 rounded-lg bg-no/10 px-[11px] py-[9px] text-[12.5px] text-[#e6e6e3]">
          <b className="text-no tabular-nums">{fmt(stats.onlySewage)}</b> cidades cumprem tudo, menos o esgoto.
        </p>
      )}
    </aside>
  );
}
