"use client";

import { useEffect, useState } from "react";
import { BASE_PATH } from "./constants";

/**
 * Shows hired by city halls, from PNCP (scripts/build_shows.py).
 *
 * public/data/shows/resumo.json — per state and per municipality, per year: [contracts, value in R$]
 * public/data/shows/<UF>.json   — every contract of the state, loaded when a city is opened
 *
 * Contracts above R$ 3 million are typos (decimal comma in the wrong place): listed, never summed.
 */

/** [number of contracts, value in R$] for one year. */
export type YearTotal = [number, number];

export type ShowsSummary = {
  atualizado_em: string;
  anos: number[];
  /** The year still running (its totals are partial), if any. */
  ano_parcial: number | null;
  limite_suspeito: number;
  suspeitos: number[];
  /** UF -> one [contracts, value] per year, same order as `anos`. */
  estados: Record<string, YearTotal[]>;
  /** IBGE code -> one [contracts, value] per year. Absent = no contract in PNCP in any year. */
  cidades: Record<string, YearTotal[]>;
};

export type ShowContract = {
  ibge: number;
  ano: number;
  valor: number;
  objeto: string;
  fornecedor: string;
  data: string;
  link: string;
  suspeito: boolean;
};

const PNCP = "https://pncp.gov.br/app";

let summaryPromise: Promise<ShowsSummary> | null = null;
const contractsByUf = new Map<string, Promise<ShowContract[]>>();

function getJson<T>(path: string): Promise<T> {
  return fetch(`${BASE_PATH}${path}`).then((r) => {
    if (!r.ok) throw new Error(`${path}: ${r.status}`);
    return r.json() as Promise<T>;
  });
}

/** The summary, or `undefined` while loading and `null` if there is none yet. */
export function useShowsSummary(): ShowsSummary | null | undefined {
  const [data, setData] = useState<ShowsSummary | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    summaryPromise ??= getJson<ShowsSummary>("/data/shows/resumo.json");
    summaryPromise
      .then((s) => alive && setData(s))
      .catch(() => {
        summaryPromise = null;
        if (alive) setData(null);
      });
    return () => {
      alive = false;
    };
  }, []);
  return data;
}

type ContractsFile = { cols: string[]; rows: (string | number)[][] };

function loadContracts(uf: string): Promise<ShowContract[]> {
  let p = contractsByUf.get(uf);
  if (!p) {
    p = getJson<ContractsFile>(`/data/shows/${uf}.json`).then((file) =>
      file.rows.map((r) => ({
        ibge: Number(r[0]),
        ano: Number(r[1]),
        valor: Number(r[2]),
        objeto: String(r[3]),
        fornecedor: String(r[4]),
        data: String(r[5]),
        link: r[6] ? PNCP + String(r[6]) : "",
        suspeito: Number(r[7]) === 1,
      })),
    );
    p.catch(() => contractsByUf.delete(uf));
    contractsByUf.set(uf, p);
  }
  return p;
}

/** Every contract of one state (all years), or null while loading. */
export function useStateContracts(uf: string | null): ShowContract[] | null {
  const [state, setState] = useState<{ uf: string; rows: ShowContract[] } | null>(null);
  useEffect(() => {
    if (!uf) return;
    let alive = true;
    loadContracts(uf)
      .then((rows) => alive && setState({ uf, rows }))
      .catch(() => alive && setState({ uf, rows: [] }));
    return () => {
      alive = false;
    };
  }, [uf]);
  return uf && state?.uf === uf ? state.rows : null;
}

type TopFile = { cols: string[]; anos: Record<string, (string | number)[][]>; suspeitos?: (string | number)[][] };
export type TopContractsData = {
  /** The most expensive non-suspicious contracts, by year ("2025") and over every year ("todos"). */
  anos: Record<string, ShowContract[]>;
  /** Every suspicious contract (above the limit), all years, biggest first. */
  suspeitos: ShowContract[];
};
let topPromise: Promise<TopContractsData> | null = null;

const topRow =
  (suspeito: boolean) =>
  (r: (string | number)[]): ShowContract => ({
    ibge: Number(r[0]),
    ano: Number(r[1]),
    valor: Number(r[2]),
    objeto: String(r[3]),
    fornecedor: String(r[4]),
    data: String(r[5]),
    link: r[6] ? PNCP + String(r[6]) : "",
    suspeito,
  });

/** The most expensive contracts of the country (maiores.json), or null while loading. */
export function useTopContracts(): TopContractsData | null {
  const [data, setData] = useState<TopContractsData | null>(null);
  useEffect(() => {
    let alive = true;
    topPromise ??= getJson<TopFile>("/data/shows/maiores.json").then((file) => ({
      anos: Object.fromEntries(Object.entries(file.anos).map(([k, rows]) => [k, rows.map(topRow(false))])),
      suspeitos: (file.suspeitos ?? []).map(topRow(true)),
    }));
    topPromise
      .then((d) => alive && setData(d))
      .catch(() => {
        topPromise = null;
      });
    return () => {
      alive = false;
    };
  }, []);
  return data;
}

/** Contracts of one municipality (all years, biggest first within a year), or null while loading. */
export function useCityContracts(uf: string, ibge: number): ShowContract[] | null {
  const [state, setState] = useState<{ key: string; rows: ShowContract[] } | null>(null);
  const key = `${uf}:${ibge}`;
  useEffect(() => {
    let alive = true;
    loadContracts(uf)
      .then((all) => alive && setState({ key, rows: all.filter((c) => c.ibge === ibge) }))
      .catch(() => alive && setState({ key, rows: [] }));
    return () => {
      alive = false;
    };
  }, [uf, ibge, key]);
  return state?.key === key ? state.rows : null;
}

/* ---------- opening the shows map from elsewhere on the page ---------- */

const FOCUS_EVENT = "shows:focus";
export type ShowsFocusRequest = { uf: string; cityId: number | null };

/** Opens a state or city on the shows map (all years) and scrolls to it. */
export function focusShowsMap(request: ShowsFocusRequest) {
  window.dispatchEvent(new CustomEvent<ShowsFocusRequest>(FOCUS_EVENT, { detail: request }));
}

export function onShowsFocus(handler: (request: ShowsFocusRequest) => void): () => void {
  const listener = (e: Event) => handler((e as CustomEvent<ShowsFocusRequest>).detail);
  window.addEventListener(FOCUS_EVENT, listener);
  return () => window.removeEventListener(FOCUS_EVENT, listener);
}
