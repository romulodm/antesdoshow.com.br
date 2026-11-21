"use client";

import { useMemo } from "react";
import { STATE_NAME, stateDe, UFS_BY_NAME } from "@/lib/constants";
import { formatThreshold, type Criteria, type ThresholdKey } from "@/lib/criteria";
import { dec1, fmt, pct } from "@/lib/format";
import type { Municipality } from "@/lib/municipality";
import { useScenario } from "./ScenarioContext";
import { StateFlag } from "./StateFlag";
import { useView } from "./ViewContext";

/* ---------- helpers ---------- */

const byPop = (a: Municipality, b: Municipality) => (b.pop ?? 0) - (a.pop ?? 0);

function habitantes(n: number): string {
  if (n >= 1e6) return `${(n / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} milhões de habitantes`;
  if (n >= 1e4) return `${Math.round(n / 1e3).toLocaleString("pt-BR")} mil habitantes`;
  return `${fmt(n)} habitantes`;
}

/** Population-weighted mean of an indicator, ignoring cities without data. */
function weighted(ms: Municipality[], get: (m: Municipality) => number | null): number | null {
  let num = 0;
  let den = 0;
  for (const m of ms) {
    const v = get(m);
    if (v == null || !m.pop) continue;
    num += v * m.pop;
    den += m.pop;
  }
  return den ? num / den : null;
}

type Row = {
  key: ThresholdKey;
  label: string;
  scale: number;
  value: (m: Municipality) => number | null;
  ok: (m: Municipality) => boolean;
};

const ROWS: Row[] = [
  { key: "esg", label: "Esgoto coletado", scale: 100, value: (m) => m.esg ?? 0, ok: (m) => m.okEsg },
  { key: "agua", label: "Água potável", scale: 100, value: (m) => m.agua, ok: (m) => m.okAgua },
  { key: "aps", label: "Atenção Primária", scale: 100, value: (m) => m.aps, ok: (m) => m.okAps },
  { key: "ideb", label: "Ideb anos iniciais", scale: 10, value: (m) => m.ideb, ok: (m) => m.okIdeb },
];

const show = (k: ThresholdKey, v: number | null) => (v == null ? "—" : k === "ideb" ? dec1(v) : pct(v));

/** Bar with the value filled and a tick at the scenario's minimum. */
function MeterBar({ value, min, scale, ok, on }: { value: number | null; min: number; scale: number; ok: boolean; on: boolean }) {
  return (
    <div className={`meter${on ? "" : " off"}`} aria-hidden="true">
      <i className={ok ? "m-ok" : "m-no"} style={{ width: `${Math.min(100, ((value ?? 0) / scale) * 100)}%` }} />
      <u style={{ left: `${(min / scale) * 100}%` }} />
    </div>
  );
}

function Status({ m }: { m: Municipality }) {
  return (
    <span className={`chip ${m.pass ? "yes" : "no"}`}>{m.pass ? (m.favPending ? "Passa*" : "Passa") : "Barrada"}</span>
  );
}

/* ---------- state ---------- */

function StatePanel({ uf }: { uf: string }) {
  const { municipalities, applied } = useScenario();
  const { selectState, selectCity, clearFocus } = useView();

  const s = useMemo(() => {
    const ms = municipalities.filter((m) => m.uf === uf).sort(byPop);
    const pop = ms.reduce((n, m) => n + (m.pop ?? 0), 0);
    const pass = ms.filter((m) => m.pass);
    const popPass = pass.reduce((n, m) => n + (m.pop ?? 0), 0);
    const closest = pass.length
      ? []
      : [...ms].sort((a, b) => b.met - a.met || byPop(a, b)).slice(0, 3);
    return { ms, pop, pass, popPass, closest };
  }, [municipalities, uf]);

  const i = UFS_BY_NAME.indexOf(uf);
  const prev = UFS_BY_NAME[(i - 1 + UFS_BY_NAME.length) % UFS_BY_NAME.length];
  const next = UFS_BY_NAME[(i + 1) % UFS_BY_NAME.length];
  const share = s.ms.length ? (s.pass.length / s.ms.length) * 100 : 0;

  return (
    <>
      <div className="dp-top">
        <button type="button" className="dp-back" onClick={clearFocus}>
          ‹ Brasil
        </button>
        <div className="dp-nav">
          <button type="button" aria-label={`Estado anterior: ${STATE_NAME[prev]}`} onClick={() => selectState(prev)}>
            ‹
          </button>
          <button type="button" aria-label={`Próximo estado: ${STATE_NAME[next]}`} onClick={() => selectState(next)}>
            ›
          </button>
          <button type="button" aria-label="Fechar e voltar ao Brasil" onClick={clearFocus}>
            ✕
          </button>
        </div>
      </div>
      <div className="dp-head">
        <StateFlag uf={uf} size={52} className="dp-flag" />
        <div className="dp-name">
          <h2>{STATE_NAME[uf]}</h2>
          <small className="num">
            {uf} · {habitantes(s.pop)} · {fmt(s.ms.length)} municípios
          </small>
        </div>
      </div>

      <div className="dp-scroll">
        <div className="dp-progress">
          <div className="dp-progress-top">
            <b className={`num ${s.pass.length ? "g" : "r"}`}>{pct(share)}</b>
            <span>
              das cidades podem pagar show
              <small className="num">
                {fmt(s.pass.length)} de {fmt(s.ms.length)}
                {s.pass.length > 0 && ` · ${pct((s.popPass / s.pop) * 100)} da população`}
              </small>
            </span>
          </div>
          <div className="pbar">
            <i style={{ width: `${share}%` }} />
          </div>
        </div>

        <section className="dp-sec">
          <h3>No estado</h3>
          <p className="hint">Média ponderada pela população · cidades que cumprem cada meta</p>
          {ROWS.map((r) => {
            const avg = weighted(s.ms, r.value);
            const okN = s.ms.filter(r.ok).length;
            const c = applied[r.key];
            return (
              <div className={`dp-row${c.on ? "" : " off"}`} key={r.key}>
                <div className="dp-row-top">
                  <span>{r.label}</span>
                  <b className="num">{show(r.key, avg)}</b>
                </div>
                <MeterBar value={avg} min={c.min} scale={r.scale} ok={avg != null && avg >= c.min} on={c.on} />
                <small className="num">
                  {fmt(okN)} de {fmt(s.ms.length)} cidades chegam a {formatThreshold(r.key, c.min)}
                  {!c.on && " · critério desligado"}
                </small>
              </div>
            );
          })}
        </section>

        <section className="dp-sec">
          <h3>As 3 maiores cidades</h3>
          <div className="big3">
            {s.ms.slice(0, 3).map((m, idx) => (
              <button type="button" key={m.id} className="big3-item" onClick={() => selectCity(m.id, uf)}>
                <span className="big3-rank num">{idx + 1}</span>
                <span className="big3-name">
                  <b>{m.nome}</b>
                  <small className="num">
                    {habitantes(m.pop ?? 0)} · esgoto {pct(m.esg ?? 0, 0)} · Ideb {dec1(m.ideb)}
                  </small>
                </span>
                <Status m={m} />
              </button>
            ))}
          </div>
        </section>

        <section className="dp-sec">
          {s.pass.length > 0 ? (
            <>
              <h3>
                Cidades que passam <span className="num muted">{fmt(s.pass.length)}</span>
              </h3>
              <div className="dp-list">
                {s.pass.slice(0, 40).map((m) => (
                  <button type="button" key={m.id} onClick={() => selectCity(m.id, uf)}>
                    <span>{m.nome}</span>
                    <small className="num">{fmt(m.pop)} hab.</small>
                  </button>
                ))}
                {s.pass.length > 40 && <p className="hint">e mais {fmt(s.pass.length - 40)}</p>}
              </div>
            </>
          ) : (
            <>
              <h3>Nenhuma cidade passa</h3>
              <p className="hint">As que chegam mais perto:</p>
              <div className="dp-list">
                {s.closest.map((m) => (
                  <button type="button" key={m.id} onClick={() => selectCity(m.id, uf)}>
                    <span>{m.nome}</span>
                    <small>falta: {m.missing.join(", ")}</small>
                  </button>
                ))}
              </div>
            </>
          )}
        </section>
      </div>
    </>
  );
}

/* ---------- city ---------- */

function CityPanel({ id, uf }: { id: number; uf: string }) {
  const { municipalities, byId, applied } = useScenario();
  const { selectState, clearFocus } = useView();
  const m = byId.get(id);

  const ctx = useMemo(() => {
    const ms = municipalities.filter((x) => x.uf === uf).sort(byPop);
    return {
      rank: ms.findIndex((x) => x.id === id) + 1,
      n: ms.length,
      avg: Object.fromEntries(ROWS.map((r) => [r.key, weighted(ms, r.value)])) as Record<ThresholdKey, number | null>,
    };
  }, [municipalities, uf, id]);

  if (!m) return null;
  const c: Criteria = applied;

  return (
    <>
      <div className="dp-top">
        <button type="button" className="dp-back" onClick={() => selectState(uf)}>
          ‹ {STATE_NAME[uf]}
        </button>
        <button type="button" className="dp-x" aria-label="Fechar e voltar ao Brasil" onClick={clearFocus}>
          ✕
        </button>
      </div>
      <div className="dp-head">
        <StateFlag uf={uf} size={52} className="dp-flag" />
        <div className="dp-name">
          <h2>{m.nome}</h2>
          <small className="num">
            {uf} · {habitantes(m.pop ?? 0)} · {ctx.rank}ª maior de {fmt(ctx.n)}
          </small>
        </div>
      </div>

      <div className="dp-scroll">
        <div className={`dp-verdict ${m.pass ? "yes" : "no"}`}>
          <b>{m.pass ? "Pode pagar show" : "Barrada"}</b>
          <span>
            {m.pass
              ? m.favPending
                ? "se as favelas forem menos de 5% da população (não conferido)"
                : `cumpre ${m.total === 1 ? "o critério" : `os ${m.total} critérios`} do cenário`
              : `por ${m.missing.join(", ")}`}
          </span>
        </div>

        <section className="dp-sec">
          <h3>Critérios</h3>
          {ROWS.map((r) => {
            const v = r.value(m);
            const on = c[r.key].on;
            const ok = r.ok(m);
            return (
              <div className={`dp-row${on ? "" : " off"}`} key={r.key}>
                <div className="dp-row-top">
                  <span>
                    {r.label} <em>meta {formatThreshold(r.key, c[r.key].min)}</em>
                  </span>
                  <b className={`num ${on ? (ok ? "g" : "r") : ""}`}>
                    {r.key === "esg" && m.esg == null ? "sem rede" : show(r.key, v)}
                  </b>
                </div>
                <MeterBar value={v} min={c[r.key].min} scale={r.scale} ok={ok} on={on} />
                <small className="num">
                  média {stateDe(uf)}: {show(r.key, ctx.avg[r.key])}
                  {!on && " · critério desligado"}
                </small>
              </div>
            );
          })}
          <div className={`dp-row${c.fav.on ? "" : " off"}`}>
            <div className="dp-row-top">
              <span>
                Favelas <em>máx. 5%</em>
              </span>
              <b className="num">
                {m.fav === 0
                  ? "0%"
                  : m.fav === -2
                    ? "< 5%"
                    : m.fav === -1
                      ? "a conferir"
                      : pct(m.fav)}
              </b>
            </div>
            <small>
              {m.nfcu === 0
                ? "nenhuma favela mapeada pelo IBGE"
                : `${fmt(m.nfcu)} favela${m.nfcu > 1 ? "s" : ""} mapeada${m.nfcu > 1 ? "s" : ""} pelo IBGE (Censo 2022)`}
            </small>
          </div>
        </section>

        <button type="button" className="pill wide" onClick={() => selectState(uf)}>
          Ver o estado {stateDe(uf)}
        </button>
      </div>
    </>
  );
}

export function DetailPanel() {
  const { focus } = useView();
  if (!focus.uf) return null;
  return (
    <aside className="card listcard detail" aria-label="Detalhes" aria-live="polite">
      {focus.cityId != null ? <CityPanel id={focus.cityId} uf={focus.uf} /> : <StatePanel uf={focus.uf} />}
    </aside>
  );
}
