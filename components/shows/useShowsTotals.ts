"use client";

import { useMemo } from "react";
import type { ShowsSummary, YearTotal } from "@/lib/shows";
import { colorSteps, rampFor } from "@/lib/showsFormat";
import type { Municipality } from "@/lib/municipality";

/** A year of the summary, or every year added up. */
export type YearPick = number | "todos";
/** Colour and rank by R$ per inhabitant or by the total in R$. */
export type Measure = "hab" | "total";

export type Place = {
  /** Contracts and value in the picked period (suspicious contracts already left out). */
  n: number;
  valor: number;
  pop: number;
  perCapita: number;
  /** What the map colours and the lists rank: per capita or total, depending on the measure. */
  value: number;
};

export type StatePlace = Place & { uf: string; cities: number; citiesWithRecord: number };

function sumYears(series: YearTotal[], idx: number[]): [number, number] {
  let n = 0;
  let v = 0;
  for (const i of idx) {
    n += series[i]?.[0] ?? 0;
    v += series[i]?.[1] ?? 0;
  }
  return [n, v];
}

export function useShowsTotals(
  summary: ShowsSummary | null | undefined,
  municipalities: Municipality[],
  year: YearPick,
  measure: Measure,
) {
  return useMemo(() => {
    if (!summary) return null;
    const idx = year === "todos" ? summary.anos.map((_, i) => i) : [summary.anos.indexOf(year)].filter((i) => i >= 0);
    const pick = (valor: number, pop: number) => (measure === "hab" ? (pop > 0 ? valor / pop : 0) : valor);

    const cities = new Map<number, Place>();
    const states = new Map<string, StatePlace>();
    for (const m of municipalities) {
      const pop = m.pop ?? 0;
      const st =
        states.get(m.uf) ??
        states
          .set(m.uf, { uf: m.uf, n: 0, valor: 0, pop: 0, perCapita: 0, value: 0, cities: 0, citiesWithRecord: 0 })
          .get(m.uf)!;
      st.pop += pop;
      st.cities += 1;

      const series = summary.cidades[String(m.id)];
      if (!series) continue;
      const [n, valor] = sumYears(series, idx);
      if (n === 0) continue;
      cities.set(m.id, { n, valor, pop, perCapita: pop > 0 ? valor / pop : 0, value: pick(valor, pop) });
      st.citiesWithRecord += 1;
    }
    for (const st of states.values()) {
      const series = summary.estados[st.uf];
      [st.n, st.valor] = series ? sumYears(series, idx) : [0, 0];
      st.perCapita = st.pop > 0 ? st.valor / st.pop : 0;
      st.value = pick(st.valor, st.pop);
    }

    const stateList = [...states.values()].sort((a, b) => b.value - a.value);
    const stateSteps = colorSteps(stateList.map((s) => s.value));
    const citySteps = colorSteps([...cities.values()].map((c) => c.value));

    const brazil = stateList.reduce(
      (acc, s) => ({
        n: acc.n + s.n,
        valor: acc.valor + s.valor,
        pop: acc.pop + s.pop,
        withRecord: acc.withRecord + s.citiesWithRecord,
      }),
      { n: 0, valor: 0, pop: 0, withRecord: 0 },
    );
    const suspicious = idx.reduce((sum, i) => sum + (summary.suspeitos[i] ?? 0), 0);

    return {
      cities,
      states,
      stateList,
      stateScale: { steps: stateSteps, ramp: rampFor(stateSteps) },
      cityScale: { steps: citySteps, ramp: rampFor(citySteps) },
      brazil: { ...brazil, perCapita: brazil.pop > 0 ? brazil.valor / brazil.pop : 0 },
      suspicious,
    };
  }, [summary, municipalities, year, measure]);
}

export type ShowsTotals = NonNullable<ReturnType<typeof useShowsTotals>>;
