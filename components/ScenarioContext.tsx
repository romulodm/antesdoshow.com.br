"use client";

import {
  createContext,
  useCallback,
  useContext,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { fromQuery, isDefault, PL_CRITERIA, toQuery, type Criteria } from "@/lib/criteria";
import { decode, evaluateAll, type CompactData, type Municipality } from "@/lib/municipality";
import { computeStats, type Stats } from "@/lib/stats";

type Ctx = {
  /** Criteria as the controls show them (updates on every slider tick). */
  criteria: Criteria;
  /** Criteria the data below was computed with (may lag a frame behind while dragging). */
  applied: Criteria;
  setCriteria: (update: (c: Criteria) => Criteria) => void;
  reset: () => void;
  isPL: boolean;
  municipalities: Municipality[];
  byId: Map<number, Municipality>;
  stats: Stats;
  /** The "Mudar critérios" dialog. */
  editorOpen: boolean;
  setEditorOpen: (open: boolean) => void;
};

const ScenarioContext = createContext<Ctx | null>(null);

/**
 * Holds the user's scenario (which criteria count and their minimums), re-tests
 * every municipality against it and keeps it in the URL query so it can be shared.
 */
export function ScenarioProvider({ data, children }: { data: CompactData; children: ReactNode }) {
  const base = useMemo(() => decode(data), [data]);
  const [criteria, setState] = useState<Criteria>(PL_CRITERIA);
  const [editorOpen, setEditorOpen] = useState(false);
  const hydrated = useRef(false);

  // Read a shared scenario from the URL once, on the client.
  useEffect(() => {
    setState(fromQuery(window.location.search));
    hydrated.current = true;
  }, []);

  // Mirror the scenario into the URL without adding history entries.
  useEffect(() => {
    if (!hydrated.current) return;
    const url = `${window.location.pathname}${toQuery(criteria)}${window.location.hash}`;
    window.history.replaceState(null, "", url);
  }, [criteria]);

  const applied = useDeferredValue(criteria);
  const municipalities = useMemo(() => evaluateAll(base, applied), [base, applied]);
  const byId = useMemo(() => new Map(municipalities.map((m) => [m.id, m])), [municipalities]);
  const stats = useMemo(() => computeStats(municipalities), [municipalities]);

  const setCriteria = useCallback((update: (c: Criteria) => Criteria) => setState((c) => update(c)), []);
  const reset = useCallback(() => setState(PL_CRITERIA), []);

  const value = useMemo<Ctx>(
    () => ({
      criteria,
      applied,
      setCriteria,
      reset,
      isPL: isDefault(criteria),
      municipalities,
      byId,
      stats,
      editorOpen,
      setEditorOpen,
    }),
    [criteria, applied, setCriteria, reset, municipalities, byId, stats, editorOpen],
  );
  return <ScenarioContext.Provider value={value}>{children}</ScenarioContext.Provider>;
}

export function useScenario(): Ctx {
  const ctx = useContext(ScenarioContext);
  if (!ctx) throw new Error("useScenario must be used inside <ScenarioProvider>");
  return ctx;
}
