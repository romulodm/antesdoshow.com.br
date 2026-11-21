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

/** Switch + name + how many cities this criterion knocks out. */
function ControlHeader({ toggle, name, failing }: { toggle: ReactNode; name: ReactNode; failing: number }) {
  return (
    <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2">
      {toggle}
      <span className="font-medium">{name}</span>
      <b className="font-semibold text-no tabular-nums" title="municípios barrados por este critério">
        {fmt(failing)} barradas
      </b>
    </div>
  );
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
        failing={failing}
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
      <ShareBar share={(failing / stats.total) * 100} color={current.on ? "bg-no" : "bg-[#555]"} />
      <small className="text-[11.5px] text-muted">
        {spec.note} · PL: {formatThreshold(spec.key, PL_CRITERIA[spec.key].min)}
      </small>
    </div>
  );
}

/** Sliders and switches that edit the scenario. Used inside the "Mudar critérios" dialog. */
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
          failing={stats.failFav}
        />
        <small className="text-[11.5px] text-muted">
          máximo de 5% da população, fixo · {fmt(stats.withFavelas)} cidades têm favela mapeada pelo IBGE (Censo 2022)
        </small>
      </div>
    </div>
  );
}
