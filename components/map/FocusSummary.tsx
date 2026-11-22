"use client";

import { useMemo } from "react";
import { cn } from "@/lib/cn";
import { STATE_NAME } from "@/lib/constants";
import { fmt } from "@/lib/format";
import { useScenario } from "../ScenarioContext";
import { StateFlag } from "../StateFlag";
import { useView } from "../ViewContext";

/**
 * Phones and tablets: the state or city panel sits below the map, so right under the map this strip
 * says what was picked and how it does, with a button down to the full panel.
 */
export function FocusSummary() {
  const { focus } = useView();
  const { municipalities, byId } = useScenario();
  const city = focus.cityId != null ? byId.get(focus.cityId) : undefined;
  const state = useMemo(() => {
    if (!focus.uf || city) return null;
    const cities = municipalities.filter((m) => m.uf === focus.uf);
    return { total: cities.length, pass: cities.filter((m) => m.pass).length };
  }, [focus.uf, city, municipalities]);

  if (!focus.uf) return null;

  const title = city ? city.nome : STATE_NAME[focus.uf];
  const pass = city ? city.pass : (state?.pass ?? 0) > 0;
  const detail = city
    ? city.pass
      ? "pode pagar show"
      : `barrada · cumpre ${city.met} de ${city.total}`
    : `${fmt(state?.pass ?? 0)} de ${fmt(state?.total ?? 0)} cidades podem pagar show`;

  return (
    <div className="mt-2.5 flex items-center gap-2.5 rounded-[10px] border border-line bg-raised px-3 py-2 xl:hidden">
      <StateFlag uf={focus.uf} size={26} />
      <div className="min-w-0 flex-1">
        <b className="block truncate text-[14px] leading-tight">
          {title}
          {city && <span className="font-normal text-muted"> · {city.uf}</span>}
        </b>
        <small className={cn("block text-[12px]", pass ? "text-yes" : "text-muted")}>{detail}</small>
      </div>
      <button
        type="button"
        onClick={() => document.getElementById("detalhes")?.scrollIntoView({ behavior: "smooth", block: "start" })}
        className="shrink-0 rounded-full border border-line-strong px-3 py-[6px] text-[12.5px] font-semibold whitespace-nowrap"
      >
        Ver detalhes ↓
      </button>
    </div>
  );
}
