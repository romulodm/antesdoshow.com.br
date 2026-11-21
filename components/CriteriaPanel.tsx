"use client";

import { useId } from "react";
import { shadeForMet } from "@/lib/colors";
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

function SliderRow({ spec, fail, worst }: { spec: SliderSpec; fail: number; worst: boolean }) {
  const { criteria, setCriteria, stats } = useScenario();
  const id = useId();
  const c = criteria[spec.key];
  const changed = c.min !== PL_CRITERIA[spec.key].min;
  const share = (fail / stats.total) * 100;

  return (
    <div className={`crit-item${worst ? " worst" : ""}${c.on ? "" : " off"}`}>
      <div className="crit-top">
        <Toggle
          on={c.on}
          label={spec.name}
          onChange={(on) => setCriteria((s) => ({ ...s, [spec.key]: { ...s[spec.key], on } }))}
        />
        <label htmlFor={id}>
          {spec.name}
          {worst && <span className="tag">o que mais derruba</span>}
        </label>
        <b className="num" title="municípios barrados por este critério">
          {fmt(fail)}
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
        <i style={{ width: `${share}%` }} />
      </div>
      <small>
        {spec.note} · PL: {formatThreshold(spec.key, PL_CRITERIA[spec.key].min)}
      </small>
    </div>
  );
}

export function CriteriaPanel() {
  const { criteria, setCriteria, stats, isPL, reset } = useScenario();

  const fails: Record<SliderSpec["key"], number> = {
    esg: stats.failEsg,
    agua: stats.failAgua,
    aps: stats.failAps,
    ideb: stats.failIdeb,
  };
  const worstKey = SLIDERS.filter((s) => criteria[s.key].on).sort((a, b) => fails[b.key] - fails[a.key])[0]?.key;

  const dist = stats.distribution;
  const k = dist.length - 1;
  const dmax = Math.max(...dist, 1);

  return (
    <aside className="card" aria-labelledby="h-crit">
      <div className="card-head">
        <h2 id="h-crit">Critérios</h2>
        <button type="button" className="pill small" onClick={reset} disabled={isPL}>
          Voltar ao PL
        </button>
      </div>
      <p className="hint">
        Arraste para testar outras metas ou desligue um critério. O ponto de partida é o PL 5870/2026.
      </p>

      <div className="crit">
        {SLIDERS.map((s) => (
          <SliderRow key={s.key} spec={s} fail={fails[s.key]} worst={s.key === worstKey} />
        ))}

        <div className={`crit-item${criteria.fav.on ? "" : " off"}`}>
          <div className="crit-top">
            <Toggle
              on={criteria.fav.on}
              label="favelas"
              onChange={(on) => setCriteria((s) => ({ ...s, fav: { on } }))}
            />
            <span>Favelas</span>
            <b className="num" title="municípios com favela mapeada pelo IBGE">
              até {fmt(stats.withFavelas)}
            </b>
          </div>
          <small>
            máximo de 5% da população, fixo. {fmt(stats.withFavelas)} cidades têm favela mapeada; o % só foi
            conferido onde decide o resultado.
          </small>
        </div>
      </div>

      <hr className="sep" />
      <h2>Quantos critérios cada cidade cumpre</h2>
      <p className="hint">
        De 0 a {k}. Só quem cumpre {k === 1 ? "o critério" : `os ${k}`} pode pagar show.
      </p>
      <div className="dist" style={{ gridTemplateColumns: `repeat(${dist.length}, 1fr)` }}>
        {dist.map((v, i) => (
          <div key={i}>
            <span className="num">{fmt(v)}</span>
            <i style={{ height: `${Math.max(2, (v / dmax) * 70)}px`, background: shadeForMet(i, k) }} />
          </div>
        ))}
      </div>
      <div className="dist-x" style={{ gridTemplateColumns: `repeat(${dist.length}, 1fr)` }}>
        {dist.map((_, i) => (
          <span key={i}>{i}</span>
        ))}
      </div>
      {criteria.esg.on && stats.onlySewage > 0 && (
        <p className="callout">
          <b className="num">{fmt(stats.onlySewage)}</b> cidades cumprem tudo, menos o esgoto.
        </p>
      )}
    </aside>
  );
}
