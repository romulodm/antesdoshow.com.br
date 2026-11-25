"use client";

import { cn } from "@/lib/cn";
import { useId, type ReactNode } from "react";
import { formatThreshold, PL_CRITERIA, SLIDERS, type SliderSpec, type ThresholdKey } from "@/lib/criteria";
import { fmt } from "@/lib/format";
import { useScenario } from "./ScenarioContext";
import { ShareBar } from "./ui";

/** On/off switch for one criterion. */
function Switch({ on, onChange, label }: { on: boolean; onChange: (on: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={`${on ? "Desligar" : "Ligar"} critério ${label}`}
      onClick={() => onChange(!on)}
      className={cn(
        "relative h-[18px] w-[30px] shrink-0 rounded-full border p-0",
        on ? "border-yes/50 bg-yes/30" : "border-line bg-[#2a2a2e]",
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 left-0.5 size-3 rounded-full transition-[transform,background-color] duration-150",
          on ? "translate-x-3 bg-yes" : "bg-muted",
        )}
      />
    </button>
  );
}

/** Switch + name + how many cities meet this criterion on its own. */
function ControlHeader({
  toggle,
  name,
  meeting,
  on,
}: {
  toggle: ReactNode;
  name: ReactNode;
  meeting: number;
  on: boolean;
}) {
  return (
    <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2">
      {toggle}
      <span className="font-medium">{name}</span>
      <span
        className="text-[12.5px] whitespace-nowrap text-muted"
        title="municípios que cumprem esta meta, contada sozinha"
      >
        <b className={cn("text-[14px] font-semibold tabular-nums", on ? "text-yes" : "text-muted")}>{fmt(meeting)}</b>{" "}
        cumprem
      </span>
    </div>
  );
}

/** How many cities meet the criterion, as a share of all of them. */
function MeetingBar({ meeting, total, on }: { meeting: number; total: number; on: boolean }) {
  return <ShareBar share={(meeting / total) * 100} color={on ? "bg-yes" : "bg-[#555]"} />;
}

function SliderControl({ spec, failing }: { spec: SliderSpec; failing: number }) {
  const { criteria, setCriteria, stats } = useScenario();
  const id = useId();
  const current = criteria[spec.key];
  const changedFromBill = current.min !== PL_CRITERIA[spec.key].min;

  const update = (patch: Partial<typeof current>) =>
    setCriteria((c) => ({ ...c, [spec.key]: { ...c[spec.key], ...patch } }));

  return (
    <div className={cn("grid gap-[5px]", !current.on && "opacity-50")}>
      <ControlHeader
        toggle={<Switch on={current.on} label={spec.name} onChange={(on) => update({ on })} />}
        name={<label htmlFor={id}>{spec.name}</label>}
        meeting={stats.total - failing}
        on={current.on}
      />
      <div className="grid grid-cols-[1fr_46px] items-center gap-2.5">
        <input
          id={id}
          type="range"
          className="range"
          min={spec.min}
          max={spec.max}
          step={spec.step}
          value={current.min}
          disabled={!current.on}
          aria-valuetext={`${formatThreshold(spec.key, current.min)} ${spec.note}`}
          onChange={(e) => update({ min: Math.round(Number(e.target.value) * 10) / 10 })}
        />
        <output htmlFor={id} className={cn("text-right font-semibold tabular-nums", changedFromBill && "text-custom")}>
          {formatThreshold(spec.key, current.min)}
        </output>
      </div>
      <MeetingBar meeting={stats.total - failing} total={stats.total} on={current.on} />
      <small className="text-[11.5px] text-muted">
        {spec.note} · meta do PL: {formatThreshold(spec.key, PL_CRITERIA[spec.key].min)}
        {changedFromBill && current.on && <span className="text-custom"> (alterada)</span>}
      </small>
    </div>
  );
}

/** Sliders and switches that edit the scenario. Used inside the "Testar outras metas" dialog. */
export function CriteriaControls() {
  const { criteria, setCriteria, stats } = useScenario();
  const failing: Record<ThresholdKey, number> = {
    esg: stats.failEsg,
    agua: stats.failAgua,
    aps: stats.failAps,
    ideb: stats.failIdeb,
  };

  return (
    <div className="grid gap-3">
      {SLIDERS.map((s) => (
        <SliderControl key={s.key} spec={s} failing={failing[s.key]} />
      ))}

      {/* Favelas: the bill fixes the limit, so only on/off. */}
      <div className={cn("grid gap-[5px]", !criteria.fav.on && "opacity-50")}>
        <ControlHeader
          toggle={
            <Switch
              on={criteria.fav.on}
              label="favelas"
              onChange={(on) => setCriteria((c) => ({ ...c, fav: { on } }))}
            />
          }
          name="Favelas"
          meeting={stats.total - stats.failFav}
          on={criteria.fav.on}
        />
        <MeetingBar meeting={stats.total - stats.failFav} total={stats.total} on={criteria.fav.on} />
        <small className="text-[11.5px] text-muted">
          menos de 5% da população em favela, fixo no PL · {fmt(stats.withFavelas)} cidades têm favela mapeada pelo IBGE
          (Censo 2022)
        </small>
      </div>
    </div>
  );
}
