"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { searchKey } from "@/lib/format";
import type { Municipality } from "@/lib/municipality";

const MAX_RESULTS = 8;

export function CitySearch({
  municipalities,
  onPick,
}: {
  municipalities: Municipality[];
  onPick: (m: Municipality) => void;
}) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputId = useId();

  const hits = useMemo(() => {
    const k = searchKey(q.trim());
    if (k.length < 2) return [];
    const starts = municipalities.filter((m) => m.key.startsWith(k));
    const contains = municipalities.filter((m) => !m.key.startsWith(k) && m.key.includes(k));
    const byPop = (a: Municipality, b: Municipality) => (b.pop ?? 0) - (a.pop ?? 0);
    return [...starts.sort(byPop), ...contains.sort(byPop)].slice(0, MAX_RESULTS);
  }, [q, municipalities]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);

  function pick(m: Municipality) {
    setQ(`${m.nome} (${m.uf})`);
    setOpen(false);
    onPick(m);
  }

  return (
    <div className="searchbar" ref={boxRef}>
      <label htmlFor={inputId}>Buscar cidade</label>
      <input
        id={inputId}
        type="search"
        autoComplete="off"
        placeholder="ex.: Maringá, Rio Grande, Manaus"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && hits[0]) pick(hits[0]);
          if (e.key === "Escape") setOpen(false);
        }}
      />
      {open && q.trim().length >= 2 && (
        <ul className="sugg" role="listbox" aria-label="Sugestões">
          {hits.length === 0 ? (
            <li>
              <button type="button" disabled>
                Nenhuma cidade com esse nome
              </button>
            </li>
          ) : (
            hits.map((m) => (
              <li key={m.id}>
                <button type="button" onClick={() => pick(m)}>
                  <span>
                    {m.nome} <small>{m.uf}</small>
                  </span>
                  <small style={{ color: m.pass ? "var(--yes)" : "var(--no)" }}>{m.pass ? "passa" : "barrada"}</small>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
