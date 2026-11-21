"use client";

import { useId } from "react";
import { formatThreshold, PL_CRITERIA, SLIDERS, type SliderSpec } from "@/lib/criteria";
import { fmt } from "@/lib/format";
import { useScenario } from "./ScenarioContext";

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={`${on ? "Desligar" : "Ligar"} critério ${label}`}
      className="switch"
      onClick={() => onChange(!on)}
    >
      <span />
    </button>
  );
}

function SliderRow({ spec, fail }: { spec: SliderSpec; fail: number }) {
  const { criteria, setCriteria, stats } = useScenario();
  const id = useId();
  const c = criteria[spec.key];
  const changed = c.min !== PL_CRITERIA[spec.key].min;

  return (
    <div className={`crit-item${c.on ? "" : " off"}`}>
      <div className="crit-top">
        <Toggle
          on={c.on}
          label={spec.name}
          onChange={(on) => setCriteria((s) => ({ ...s, [spec.key]: { ...s[spec.key], on } }))}
        />
        <label htmlFor={id}>{spec.name}</label>
        <b className="num" title="municípios barrados por este critério">
          {fmt(fail)} barradas
        </b>
      </div>
      <div className="slider-row">
        <input
          id={id}
          type="range"
          min={spec.min}
          max={spec.max}
          step={spec.step}
          value={c.min}
          disabled={!c.on}
          aria-valuetext={`${formatThreshold(spec.key, c.min)} ${spec.note}`}
          onChange={(e) => {
            const v = Number(e.target.value);
            setCriteria((s) => ({ ...s, [spec.key]: { ...s[spec.key], min: Math.round(v * 10) / 10 } }));
          }}
        />
        <output htmlFor={id} className={`num${changed ? " changed" : ""}`}>
          {formatThreshold(spec.key, c.min)}
        </output>
      </div>
      <div className="crit-bar" aria-hidden="true">
        <i style={{ width: `${(fail / stats.total) * 100}%` }} />
      </div>
      <small>
        {spec.note} · PL: {formatThreshold(spec.key, PL_CRITERIA[spec.key].min)}
      </small>
    </div>
  );
}

/** Sliders and switches that edit the scenario. Used inside the "Mudar critérios" dialog. */
export function CriteriaControls() {
  const { criteria, setCriteria, stats } = useScenario();
  const fails: Record<SliderSpec["key"], number> = {
    esg: stats.failEsg,
    agua: stats.failAgua,
    aps: stats.failAps,
    ideb: stats.failIdeb,
  };

  return (
    <div className="crit">
      {SLIDERS.map((s) => (
        <SliderRow key={s.key} spec={s} fail={fails[s.key]} />
      ))}
      <div className={`crit-item${criteria.fav.on ? "" : " off"}`}>
        <div className="crit-top">
          <Toggle on={criteria.fav.on} label="favelas" onChange={(on) => setCriteria((s) => ({ ...s, fav: { on } }))} />
          <span>Favelas</span>
          <b className="num">até {fmt(stats.withFavelas)}</b>
        </div>
        <small>
          máximo de 5% da população, fixo. {fmt(stats.withFavelas)} cidades têm favela mapeada; o % só foi conferido
          onde decide o resultado.
        </small>
      </div>
    </div>
  );
}
