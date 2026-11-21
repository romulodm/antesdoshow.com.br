"use client";

import { useMemo, useState } from "react";
import { dec1, fmt, pct } from "@/lib/format";
import type { Municipality } from "@/lib/municipality";
import type { Stats } from "@/lib/stats";
import { useScenario } from "./ScenarioContext";
import { StateFlag } from "./StateFlag";
import { useView } from "./ViewContext";
import { ViewToggle } from "./ViewToggle";

type Tab = "pass" | "almost" | "capitals";

// Long lists (lenient scenarios can pass thousands of cities) are cut to keep the panel responsive.
const MAX_ITEMS = 300;

const TABS: { id: Tab; label: string }[] = [
  { id: "pass", label: "Passam" },
  { id: "almost", label: "Por 1 critério" },
  { id: "capitals", label: "Capitais" },
];

const byPop = (a: Municipality, b: Municipality) => (b.pop ?? 0) - (a.pop ?? 0);

function capitalsHint(passing: number, total: number): string {
  if (passing === 0) return `Nenhuma das ${total} capitais passa`;
  if (passing === 1) return `1 das ${total} capitais passa`;
  return `${passing} das ${total} capitais passam`;
}

function Item({ m, rank, onClick }: { m: Municipality; rank: number; onClick: () => void }) {
  return (
    <button type="button" className="li" onClick={onClick}>
      <span className="t num">{m.pass ? `#${rank}` : m.uf}</span>
      <span>
        <b>
          {m.nome} {m.pass && <small>{m.uf}</small>}
        </b>
        <small>
          {m.pass
            ? `${fmt(m.pop)} hab. · esgoto ${pct(m.esg ?? 0, 0)} · Ideb ${dec1(m.ideb)}${m.favPending ? " · favelas a conferir" : ""}`
            : `falta: ${m.missing.join(", ")}`}
        </small>
      </span>
      <span className={`ic ${m.pass ? "y" : "n"}`} aria-hidden="true">
        {m.pass ? "✓" : "✕"}
      </span>
    </button>
  );
}

function ByState({ stats, onPick }: { stats: Stats; onPick: (uf: string) => void }) {
  const rows = [...stats.byUf].sort(
    (a, b) => b.pass / b.total - a.pass / a.total || b.esgOk / b.total - a.esgOk / a.total,
  );
  return (
    <>
      <div className="uflegend">
        <span>
          <i style={{ background: "var(--yes)" }} />
          passam
        </span>
        <span>
          <i style={{ background: "color-mix(in srgb, var(--yes) 35%, transparent)" }} />
          esgoto ≥ 90%
        </span>
      </div>
      {rows.map((u) => (
        <button type="button" className="ufrow" key={u.key} onClick={() => onPick(u.key)} title={`Abrir ${u.key} no mapa`}>
          <span className="ufcell">
            <StateFlag uf={u.key} size={18} />
            <b>{u.key}</b>
          </span>
          <span className="b">
            <i style={{ width: `${(u.pass / u.total) * 100}%` }} />
            <u style={{ width: `${((u.esgOk - u.pass) / u.total) * 100}%` }} />
          </span>
          <span className="v num">
            <b>{u.pass}</b>/{u.total}
          </span>
        </button>
      ))}
    </>
  );
}

export function CityList() {
  const { municipalities, stats } = useScenario();
  const { view, setView, selectCity, selectState } = useView();
  const [tab, setTab] = useState<Tab>("pass");

  const lists = useMemo(
    () => ({
      pass: municipalities.filter((m) => m.pass).sort(byPop),
      almost: municipalities.filter((m) => !m.pass && m.missing.length === 1).sort(byPop),
      capitals: [...stats.capitals].sort((a, b) => b.met - a.met || byPop(a, b)),
    }),
    [municipalities, stats.capitals],
  );

  const showStates = view === "uf";
  const items = lists[tab];
  const hint = showStates
    ? "Municípios que passam no filtro, por estado"
    : tab === "pass"
      ? items.length
        ? `${fmt(items.length)} cidades, da maior para a menor`
        : "Nenhuma cidade passa neste cenário"
      : tab === "almost"
        ? `${fmt(items.length)} cidades barradas por um critério só`
        : capitalsHint(stats.capitals.filter((m) => m.pass).length, stats.capitals.length);

  return (
    <aside className="card listcard" aria-labelledby="h-list">
      <div className="card-head">
        <h2 id="h-list">{showStates ? "Por estado" : "As cidades que passam"}</h2>
        <ViewToggle />
      </div>
      <p className="hint">{hint}</p>
      <div className="tabs" role="group" aria-label="Lista">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={!showStates && tab === t.id}
            onClick={() => {
              setTab(t.id);
              setView("mun");
            }}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="list">
        {showStates ? (
          <ByState stats={stats} onPick={selectState} />
        ) : (
          <>
            {items.slice(0, MAX_ITEMS).map((m, i) => (
              <Item key={m.id} m={m} rank={i + 1} onClick={() => selectCity(m.id, m.uf)} />
            ))}
            {items.length > MAX_ITEMS && (
              <p className="hint more">
                e mais {fmt(items.length - MAX_ITEMS)} cidades menores. Use a busca para achar uma específica.
              </p>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
