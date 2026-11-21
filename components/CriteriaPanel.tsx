"use client";

import { shadeForMet } from "@/lib/colors";
import { formatThreshold, SLIDERS, type SliderSpec } from "@/lib/criteria";
import { fmt } from "@/lib/format";
import { useScenario } from "./ScenarioContext";

/** Read-only summary of the scenario: what knocks cities out, and how many criteria each one meets. */
export function CriteriaPanel() {
  const { criteria, stats, isPL, setEditorOpen } = useScenario();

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
        <h2 id="h-crit">O que derruba</h2>
        <button type="button" className="pill small" onClick={() => setEditorOpen(true)}>
          Mudar
        </button>
      </div>
      <p className="hint">
        Cidades barradas por critério{isPL ? ", pelas metas do PL 5870/2026" : ", no seu cenário"}. Uma cidade pode cair
        em vários.
      </p>

      <div className="crit">
        {SLIDERS.map((s) => {
          const c = criteria[s.key];
          const worst = s.key === worstKey;
          return (
            <div key={s.key} className={`crit-item${worst ? " worst" : ""}${c.on ? "" : " off"}`}>
              <div className="crit-top ro">
                <span>
                  {s.name}
                  {worst && <span className="tag">o que mais derruba</span>}
                </span>
                <b className="num">{fmt(fails[s.key])}</b>
              </div>
              <div className="crit-bar" aria-hidden="true">
                <i style={{ width: `${(fails[s.key] / stats.total) * 100}%` }} />
              </div>
              <small>{c.on ? `meta: ${formatThreshold(s.key, c.min)} · ${s.note}` : "critério desligado"}</small>
            </div>
          );
        })}
        <div className={`crit-item${criteria.fav.on ? "" : " off"}`}>
          <div className="crit-top ro">
            <span>Favelas</span>
            <b className="num">até {fmt(stats.withFavelas)}</b>
          </div>
          <div className="crit-bar" aria-hidden="true">
            <i style={{ width: `${(stats.withFavelas / stats.total) * 100}%` }} />
          </div>
          <small>{criteria.fav.on ? "meta: menos de 5% da população" : "critério desligado"}</small>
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
