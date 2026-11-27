"use client";

import { cn } from "@/lib/cn";
import { useMemo, useState } from "react";
import { dec1, fmt, pct } from "@/lib/format";
import { byPopulation, type Municipality } from "@/lib/municipality";
import type { Stats } from "@/lib/stats";
import { useScenario } from "./ScenarioContext";
import { StateFlag } from "./StateFlag";
import { cardClass, CardTitle, Hint, StatusDot, ToggleGroup } from "./ui";
import { useView } from "./ViewContext";
import { ViewToggle } from "./ViewToggle";

type Tab = "pass" | "almost" | "capitals";

const TABS: { id: Tab; label: string }[] = [
  { id: "pass", label: "Passam" },
  { id: "almost", label: "Por 1 critério" },
  { id: "capitals", label: "Capitais" },
];

// Lenient scenarios can pass thousands of cities; the list is cut to keep the panel responsive.
const MAX_ITEMS = 300;

function capitalsHint(passing: number, total: number): string {
  if (passing === 0) return `Nenhuma das ${total} capitais passa`;
  if (passing === 1) return `1 das ${total} capitais passa`;
  return `${passing} das ${total} capitais passam`;
}

function CityRow({ m, rank, onClick }: { m: Municipality; rank: number; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="grid w-full grid-cols-[44px_1fr_auto] items-center gap-2.5 border-b border-line px-1 py-[9px] text-left hover:bg-hover"
    >
      <span className="text-xs text-muted tabular-nums">{m.pass ? `#${rank}` : m.uf}</span>
      <span>
        <b className="block font-semibold">
          {m.nome} {m.pass && <small className="text-xs font-normal text-muted">{m.uf}</small>}
        </b>
        <small className="text-xs text-muted">
          {m.pass
            ? `${fmt(m.pop)} hab. · esgoto ${pct(m.esg ?? 0, 0)} · Ideb ${dec1(m.ideb)}`
            : `falta: ${m.missing.join(", ")}`}
        </small>
      </span>
      <StatusDot size="md" tone={m.pass ? "yes" : "no"} label={m.pass ? "passa" : "barrada"}>
        {m.pass ? "✓" : "✕"}
      </StatusDot>
    </button>
  );
}

/** One row per state: share of municipalities that pass, plus those that at least reach the sewage target. */
function StateRows({ stats, onPick }: { stats: Stats; onPick: (uf: string) => void }) {
  const rows = [...stats.byUf].sort(
    (a, b) => b.pass / b.total - a.pass / a.total || b.esgOk / b.total - a.esgOk / a.total,
  );

  return (
    <>
      <div className="mb-1.5 flex gap-3 text-[11.5px] text-muted">
        <span className="flex items-center gap-1">
          <i className="inline-block size-[9px] rounded-sm bg-yes" />
          passam
        </span>
        <span className="flex items-center gap-1">
          <i className="inline-block size-[9px] rounded-sm bg-yes/35" />
          esgoto ≥ 90%
        </span>
      </div>
      {rows.map((u) => (
        <button
          type="button"
          key={u.key}
          onClick={() => onPick(u.key)}
          title={`Abrir ${u.key} no mapa`}
          className="grid w-full grid-cols-[52px_1fr_52px] items-center gap-2 rounded-md px-0.5 py-1.5 text-left text-[13px] hover:bg-hover"
        >
          <span className="flex items-center gap-1.5">
            <StateFlag uf={u.key} size={18} />
            <b>{u.key}</b>
          </span>
          <span className="flex h-2 overflow-hidden rounded-[3px] bg-[#1f1f23]">
            <i className="bg-yes" style={{ width: `${(u.pass / u.total) * 100}%` }} />
            <i className="bg-yes/35" style={{ width: `${((u.esgOk - u.pass) / u.total) * 100}%` }} />
          </span>
          <span className="text-right text-muted tabular-nums">
            <b className="font-semibold text-ink">{u.pass}</b>/{u.total}
          </span>
        </button>
      ))}
    </>
  );
}

/** Right-hand panel when nothing is selected on the map. */
export function CityList() {
  const { municipalities, stats } = useScenario();
  const { view, setView, selectCity, selectState } = useView();
  const [tab, setTab] = useState<Tab>("pass");

  const lists = useMemo(
    () => ({
      pass: municipalities.filter((m) => m.pass).sort(byPopulation),
      almost: municipalities.filter((m) => !m.pass && m.missing.length === 1).sort(byPopulation),
      capitals: [...stats.capitals].sort((a, b) => b.met - a.met || byPopulation(a, b)),
    }),
    [municipalities, stats.capitals],
  );

  const showStates = view === "uf";
  const items = lists[tab];

  let hint: string;
  if (showStates) hint = "Municípios que passam no filtro, por estado";
  else if (tab === "pass")
    hint = items.length ? `${fmt(items.length)} cidades, da maior para a menor` : "Nenhuma cidade passa neste cenário";
  else if (tab === "almost") hint = `${fmt(items.length)} cidades barradas por um critério só`;
  else hint = capitalsHint(stats.capitals.filter((m) => m.pass).length, stats.capitals.length);

  return (
    <aside className={cn(cardClass, "flex max-h-[806px] flex-col xl:max-h-none")} aria-labelledby="h-list">
      <div className="flex items-center justify-between gap-2">
        <CardTitle id="h-list">{showStates ? "Por estado" : "As cidades que passam"}</CardTitle>
        <ViewToggle />
      </div>
      <Hint>{hint}</Hint>

      <div className="mb-2.5">
        <ToggleGroup
          label="Lista"
          options={TABS}
          value={showStates ? null : tab}
          onChange={(t) => {
            setTab(t);
            setView("mun");
          }}
        />
      </div>

      <div className="-mx-1.5 flex-1 overflow-auto px-1.5">
        {showStates ? (
          <StateRows stats={stats} onPick={selectState} />
        ) : (
          <>
            {items.slice(0, MAX_ITEMS).map((m, i) => (
              <CityRow key={m.id} m={m} rank={i + 1} onClick={() => selectCity(m.id, m.uf)} />
            ))}
            {items.length > MAX_ITEMS && (
              <Hint className="px-1 pt-2.5">
                e mais {fmt(items.length - MAX_ITEMS)} cidades menores. Use a busca para achar uma específica.
              </Hint>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
